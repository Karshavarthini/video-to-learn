import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.models.video import Video
from app.models.transcript import TranscriptSegment
from app.models.topic import Topic
from app.models.document import Document
from app.models.embedding import Embedding
from app.services.youtube_service import extract_youtube_id, fetch_video_metadata, fetch_video_transcript
from app.services.ai_service import generate_ai_documentation
from app.services.vector_service import chunk_and_index_transcript

logger = logging.getLogger(__name__)

async def process_video_pipeline(db: AsyncSession, video_id: str) -> Video:
    """Orchestrates video ingestion, transcript extraction, AI generation, vector indexing, and database persistence."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()

    if not video:
        raise ValueError(f"Video {video_id} not found.")

    try:
        video.processing_status = "PROCESSING"
        video.processing_stage = "METADATA_FETCH"
        video.processing_progress = 15
        await db.commit()

        # Step 1: Extract YouTube ID & Fetch Metadata
        yt_id = extract_youtube_id(video.youtube_url)
        video.youtube_id = yt_id
        meta = await fetch_video_metadata(yt_id)
        video.title = meta["title"]
        video.channel_name = meta["channel_name"]
        video.thumbnail_url = meta["thumbnail_url"]
        video.duration_seconds = meta["duration_seconds"]

        # Step 2: Download Audio & Transcribe
        video.processing_stage = "AUDIO_DOWNLOAD"
        video.processing_progress = 35
        await db.commit()

        segments = await fetch_video_transcript(yt_id)
        if segments:
            video.duration_seconds = int(segments[-1]["end_time"])

        video.processing_stage = "WHISPER_TRANSCRIBE"
        video.processing_progress = 60
        await db.commit()

        # Clear previous transcript segments and embeddings to prevent duplicates on re-runs
        await db.execute(delete(TranscriptSegment).where(TranscriptSegment.video_id == video.id))
        await db.execute(delete(Embedding).where(Embedding.video_id == video.id))
        await db.commit()

        # Save transcript segments
        for seg in segments:
            transcript_item = TranscriptSegment(
                video_id=video.id,
                start_time=seg["start_time"],
                end_time=seg["end_time"],
                content=seg["content"],
                source_type=seg.get("source_type", "whisper"),
                confidence=seg.get("confidence", 0.98)
            )
            db.add(transcript_item)

        # Step 3: Vector Embedding & Chunk Indexing
        video.processing_stage = "VECTOR_INDEXING"
        video.processing_progress = 80
        await db.commit()

        await chunk_and_index_transcript(db, video.id, segments)

        # Step 4: Generate AI Documentation (Groq AI)
        video.processing_stage = "AI_DOC_SYNTHESIS"
        video.processing_progress = 95
        await db.commit()

        ai_data = await generate_ai_documentation(video.title, video.channel_name, segments)
        detected_content_type = ai_data.get("content_type", "Technical Tutorial")
        video.content_type = detected_content_type

        # Clear existing topics and document before inserting new generated entries
        await db.execute(delete(Topic).where(Topic.video_id == video.id))
        await db.execute(delete(Document).where(Document.video_id == video.id))
        await db.commit()

        # Save Topics (Strictly Chronological)
        raw_topics = ai_data.get("topics", [])
        sorted_topics = sorted(raw_topics, key=lambda x: float(x.get("start_time", 0.0)))
        for i, t in enumerate(sorted_topics):
            topic_item = Topic(
                video_id=video.id,
                title=t["title"],
                summary=t["summary"],
                start_time=t["start_time"],
                end_time=t["end_time"],
                topic_order=i + 1,
                source_type=t.get("source_type", "ai_detected"),
                confidence=t.get("confidence", 0.90)
            )
            db.add(topic_item)

        # Save Document
        doc_item = Document(
            video_id=video.id,
            content_type=detected_content_type,
            executive_summary=ai_data.get("executive_summary", ""),
            main_takeaway=ai_data.get("main_takeaway", ""),
            markdown_content=ai_data.get("markdown_content", ""),
            key_concepts_json={
                "key_concepts": ai_data.get("key_concepts", []),
                "secondary_type": ai_data.get("secondary_type", "Educational"),
                "audience_level": ai_data.get("audience_level", "Beginner to Intermediate"),
                "viewer_outcomes": ai_data.get("viewer_outcomes", []),
                "roadmap": ai_data.get("roadmap", []),
                "key_entities": ai_data.get("key_entities", []),
                "facts_and_figures": ai_data.get("facts_and_figures", []),
                "has_step_by_step": ai_data.get("has_step_by_step", False)
            }
        )
        db.add(doc_item)

        video.processing_status = "COMPLETED"
        video.processing_stage = "COMPLETED"
        video.processing_progress = 100
        video.error_message = None
        await db.commit()
        await db.refresh(video)
        logger.info(f"Successfully processed video {video_id} with vector embeddings.")
        return video

    except Exception as e:
        logger.error(f"Error processing video {video_id}: {e}")
        video.processing_status = "FAILED"
        video.error_message = str(e)
        await db.commit()
        raise e

async def reprocess_video_pipeline(db: AsyncSession, video_id: str) -> Video:
    """Purges previous transcripts, topics, documents, and embeddings before re-running the processing pipeline."""
    logger.info(f"Re-analyzing video {video_id}: Purging previous extracted data...")
    await db.execute(delete(TranscriptSegment).where(TranscriptSegment.video_id == video_id))
    await db.execute(delete(Embedding).where(Embedding.video_id == video_id))
    await db.execute(delete(Topic).where(Topic.video_id == video_id))
    await db.execute(delete(Document).where(Document.video_id == video_id))
    await db.commit()

    return await process_video_pipeline(db, video_id)

