import asyncio
import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.video import Video

router = APIRouter(prefix="/videos", tags=["Real-time SSE Stream"])

@router.get("/{video_id}/stream")
async def stream_video_progress(video_id: str, db: AsyncSession = Depends(get_db)):
    """Streams live Server-Sent Events (SSE) broadcasting video processing state transitions."""
    result = await db.execute(select(Video).where(Video.id == video_id))
    video = result.scalars().first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    async def event_generator():
        last_status = None
        for _ in range(30): # Poll up to 30 iterations
            async with AsyncSession.get_session() if hasattr(AsyncSession, 'get_session') else db as session:
                res = await session.execute(select(Video).where(Video.id == video_id))
                current_vid = res.scalars().first()
                if current_vid:
                    curr_status = current_vid.processing_status
                    if curr_status != last_status:
                        last_status = curr_status
                        payload = {
                            "video_id": video_id,
                            "status": curr_status,
                            "title": current_vid.title,
                            "progress_percent": 100 if curr_status == "COMPLETED" else 50 if curr_status == "PROCESSING" else 10
                        }
                        yield f"data: {json.dumps(payload)}\n\n"
                    if curr_status in ["COMPLETED", "FAILED"]:
                        break
            await asyncio.sleep(1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")
