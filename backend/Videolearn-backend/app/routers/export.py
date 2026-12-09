from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.export_service import generate_export_payload

from typing import Optional

router = APIRouter(prefix="/export", tags=["Export Documentation"])

@router.get("/{video_id}")
@router.get("/{video_id}/{format_path}")
async def export_documentation(
    video_id: str,
    format_path: Optional[str] = None,
    format: Optional[str] = Query(None, description="Export format: markdown, pdf, json"),
    format_type: Optional[str] = Query(None, description="Alternative export format parameter"),
    db: AsyncSession = Depends(get_db)
):
    """Exports technical documentation in Markdown, PDF/HTML, or JSON format."""
    effective_format = (format_path or format or format_type or "markdown").lower()
    return await generate_export_payload(db, video_id, effective_format)
