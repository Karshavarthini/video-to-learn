from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.services.rag_service import answer_grounded_rag_question

router = APIRouter(prefix="/chat", tags=["Grounded AI Chat"])

class ChatMessage(BaseModel):
    role: str # "user" or "assistant"
    content: str

class ChatQueryRequest(BaseModel):
    video_id: str
    question: str
    persona: Optional[str] = "default" # default, explain_like_5, interview_prep, production_implementation
    history: Optional[List[ChatMessage]] = None

class CitationSchema(BaseModel):
    timestamp_seconds: float
    formatted_time: str
    chunk_snippet: str

class ChatQueryResponse(BaseModel):
    question: str
    answer: str
    citations: List[CitationSchema]

@router.post("/query", response_model=ChatQueryResponse)
async def query_video_chat(payload: ChatQueryRequest, db: AsyncSession = Depends(get_db)):
    """Executes grounded RAG question answering over indexed video transcript embeddings with chat history memory."""
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
        
    history_dicts = [h.model_dump() for h in payload.history] if payload.history else None

    res = await answer_grounded_rag_question(
        db=db,
        video_id=payload.video_id,
        question=payload.question,
        persona=payload.persona or "default",
        history=history_dicts
    )
    return res
