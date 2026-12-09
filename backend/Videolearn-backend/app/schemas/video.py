from pydantic import BaseModel, HttpUrl
from typing import List, Optional
from datetime import datetime

class VideoImportRequest(BaseModel):
    url: str

class TopicSchema(BaseModel):
    id: str
    title: str
    summary: str
    start_time: float
    end_time: float
    topic_order: int
    source_type: str = "ai_detected"
    confidence: float = 0.90

    class Config:
        from_attributes = True

class KeyConceptSchema(BaseModel):
    id: int
    title: str
    description: str
    timestamp_seconds: float

class DocumentSchema(BaseModel):
    id: str
    content_type: str = "Technical Tutorial"
    secondary_type: Optional[str] = "Educational"
    audience_level: Optional[str] = "Beginner to Intermediate"
    executive_summary: str
    main_takeaway: str
    viewer_outcomes: List[str] = []
    roadmap: List[dict] = []
    key_entities: List[str] = []
    facts_and_figures: List[dict] = []
    has_step_by_step: bool = False
    markdown_content: str
    key_concepts: List[KeyConceptSchema] = []

    class Config:
        from_attributes = True

class VideoStatusResponse(BaseModel):
    id: str
    youtube_id: str
    title: str
    channel_name: str
    duration_seconds: int
    thumbnail_url: str
    content_type: Optional[str] = "Technical Tutorial"
    processing_status: str
    processing_stage: Optional[str] = "METADATA_FETCH"
    processing_progress: Optional[int] = 10
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

class VideoDetailResponse(BaseModel):
    id: str
    youtube_url: str
    youtube_id: str
    title: str
    channel_name: str
    duration_seconds: int
    thumbnail_url: str
    content_type: Optional[str] = "Technical Tutorial"
    processing_status: str
    processing_stage: Optional[str] = "METADATA_FETCH"
    processing_progress: Optional[int] = 10
    created_at: datetime
    topics: List[TopicSchema] = []
    document: Optional[DocumentSchema] = None

    class Config:
        from_attributes = True

