import asyncio
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.database import get_db, AsyncSessionLocal
from app.models.video import Video
from app.models.topic import Topic
from app.models.document import Document
from app.schemas.video import (
    VideoImportRequest,
    VideoStatusResponse,
    VideoDetailResponse,
    TopicSchema,
    DocumentSchema,
    KeyConceptSchema
)
from app.services.youtube_service import extract_youtube_id
from app.services.video_processor import process_video_pipeline, reprocess_video_pipeline

router = APIRouter(prefix="/videos", tags=["Videos"])

async def run_async_processing(video_id: str):
    """Background task wrapper for video processing."""
    async with AsyncSessionLocal() as session:
        try:
            await process_video_pipeline(session, video_id)
        except Exception as e:
            print(f"Background video processing error for {video_id}: {e}")

async def run_async_reprocessing(video_id: str):
    """Background task wrapper for video re-processing."""
    async with AsyncSessionLocal() as session:
        try:
            await reprocess_video_pipeline(session, video_id)
        except Exception as e:
            print(f"Background video re-processing error for {video_id}: {e}")

@router.post("/import", response_model=VideoStatusResponse, status_code=status.HTTP_202_ACCEPTED)
async def import_video(payload: VideoImportRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Ingests a YouTube URL and starts background processing."""
    try:
        yt_id = extract_youtube_id(payload.url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Check if already imported
    result = await db.execute(select(Video).where(Video.youtube_id == yt_id))
    existing = result.scalars().first()

    if existing:
        if existing.processing_status == "FAILED":
            existing.processing_status = "PENDING"
            await db.commit()
            background_tasks.add_task(run_async_processing, existing.id)
        return existing

    # Create new video entry
    new_video = Video(
        youtube_url=payload.url,
        youtube_id=yt_id,
        title=f"Video ({yt_id})",
        thumbnail_url=f"https://img.youtube.com/vi/{yt_id}/hqdefault.jpg",
        processing_status="PENDING"
    )
    db.add(new_video)
    await db.commit()
    await db.refresh(new_video)

    # Immediately trigger processing pipeline in background
    background_tasks.add_task(run_async_processing, new_video.id)

    return new_video

@router.get("", response_model=List[VideoStatusResponse])
async def list_videos(db: AsyncSession = Depends(get_db)):
    """Lists all imported videos."""
    result = await db.execute(select(Video).order_by(Video.created_at.desc()))
    videos = result.scalars().all()
    return videos

@router.get("/{video_id}/status", response_model=VideoStatusResponse)
async def get_video_status(video_id: str, db: AsyncSession = Depends(get_db)):
    """Checks the processing status of a video."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    return video

@router.get("/{video_id}", response_model=VideoDetailResponse)
async def get_video_detail(video_id: str, db: AsyncSession = Depends(get_db)):
    """Returns complete documentation, topics, and metadata for a video."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    # Fetch topics (Strictly Chronological)
    topics_res = await db.execute(select(Topic).where(Topic.video_id == video_id).order_by(Topic.start_time.asc()))
    topics_list = sorted(topics_res.scalars().all(), key=lambda t: t.start_time)

    # Fetch document
    doc_res = await db.execute(select(Document).where(Document.video_id == video_id))
    doc = doc_res.scalars().first()

    doc_schema = None
    if doc:
        kc_list = []
        if isinstance(doc.key_concepts_json, dict):
            raw_kc = doc.key_concepts_json.get("key_concepts", [])
            sorted_raw_kc = sorted(raw_kc, key=lambda x: float(x.get("timestamp_seconds", 0.0)))
            for idx, item in enumerate(sorted_raw_kc):
                kc_list.append(KeyConceptSchema(
                    id=idx + 1,
                    title=item.get("title", ""),
                    description=item.get("description", ""),
                    timestamp_seconds=float(item.get("timestamp_seconds", 0.0))
                ))
        json_meta = doc.key_concepts_json if isinstance(doc.key_concepts_json, dict) else {}
        doc_schema = DocumentSchema(
            id=doc.id,
            content_type=getattr(doc, "content_type", video.content_type or "Technical Tutorial"),
            secondary_type=json_meta.get("secondary_type", "Educational"),
            audience_level=json_meta.get("audience_level", "Beginner to Intermediate"),
            executive_summary=doc.executive_summary,
            main_takeaway=doc.main_takeaway,
            viewer_outcomes=json_meta.get("viewer_outcomes", []),
            roadmap=json_meta.get("roadmap", []),
            key_entities=json_meta.get("key_entities", []),
            facts_and_figures=json_meta.get("facts_and_figures", []),
            has_step_by_step=json_meta.get("has_step_by_step", False),
            markdown_content=doc.markdown_content,
            key_concepts=kc_list
        )

    topic_schemas = [TopicSchema.model_validate(t) for t in topics_list]

    return VideoDetailResponse(
        id=video.id,
        youtube_url=video.youtube_url,
        youtube_id=video.youtube_id,
        title=video.title,
        channel_name=video.channel_name,
        duration_seconds=video.duration_seconds,
        thumbnail_url=video.thumbnail_url,
        content_type=getattr(video, "content_type", "Technical Tutorial"),
        processing_status=video.processing_status,
        processing_stage=getattr(video, "processing_stage", "COMPLETED"),
        processing_progress=getattr(video, "processing_progress", 100),
        created_at=video.created_at,
        topics=topic_schemas,
        document=doc_schema
    )

@router.post("/{video_id}/reanalyze", response_model=VideoStatusResponse, status_code=status.HTTP_202_ACCEPTED)
async def reanalyze_video(video_id: str, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Triggers deep re-analysis of a video: purges old data, re-extracts transcript, re-indexes vector search, and re-generates AI docs."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    video.processing_status = "PROCESSING"
    video.processing_stage = "METADATA_FETCH"
    video.processing_progress = 15
    video.error_message = None
    await db.commit()

    background_tasks.add_task(run_async_reprocessing, video.id)
    return video

@router.delete("/{video_id}")
async def delete_video(video_id: str, db: AsyncSession = Depends(get_db)):
    """Deletes a video and associated documentation."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    await db.delete(video)
    await db.commit()
    return {"message": "Video deleted successfully."}
