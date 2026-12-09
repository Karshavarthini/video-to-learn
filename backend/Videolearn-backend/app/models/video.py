import uuid
from datetime import datetime
from sqlalchemy import String, Integer, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class Video(Base):
    __tablename__ = "videos"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    youtube_url: Mapped[str] = mapped_column(String(512), nullable=False)
    youtube_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False, default="Untitled Video")
    channel_name: Mapped[str] = mapped_column(String(128), nullable=False, default="Unknown Channel")
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    thumbnail_url: Mapped[str] = mapped_column(String(512), nullable=False, default="")
    content_type: Mapped[str] = mapped_column(String(64), default="Technical Tutorial", index=True)
    processing_status: Mapped[str] = mapped_column(String(32), default="PENDING", index=True) # PENDING, PROCESSING, COMPLETED, FAILED
    processing_stage: Mapped[str] = mapped_column(String(64), default="METADATA_FETCH") # METADATA_FETCH, AUDIO_DOWNLOAD, WHISPER_TRANSCRIBE, VECTOR_INDEXING, AI_DOC_SYNTHESIS, COMPLETED, FAILED
    processing_progress: Mapped[int] = mapped_column(Integer, default=10)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    transcript_segments = relationship("TranscriptSegment", back_populates="video", cascade="all, delete-orphan")
    topics = relationship("Topic", back_populates="video", cascade="all, delete-orphan")
    document = relationship("Document", back_populates="video", uselist=False, cascade="all, delete-orphan")
    embeddings = relationship("Embedding", back_populates="video", cascade="all, delete-orphan")
