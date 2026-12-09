from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.services.vector_service import search_video_embeddings

router = APIRouter(prefix="/search", tags=["Vector Search"])

class SearchResultItem(BaseModel):
    embedding_id: str
    video_id: str
    chunk_text: str
    start_time: float
    end_time: float
    similarity_score: float

class SearchResponse(BaseModel):
    query: str
    results: List[SearchResultItem]

@router.get("", response_model=SearchResponse)
async def execute_vector_search(
    q: str = Query(..., description="Semantic search query"),
    video_id: Optional[str] = Query(None, description="Optional video ID filter"),
    top_k: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db)
):
    """Executes vector similarity search across indexed transcript embeddings."""
    results = await search_video_embeddings(db, query_text=q, video_id=video_id, top_k=top_k)
    return SearchResponse(query=q, results=results)
