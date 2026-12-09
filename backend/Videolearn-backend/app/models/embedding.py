import uuid
from sqlalchemy import String, Float, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class Embedding(Base):
    __tablename__ = "embeddings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    video_id: Mapped[str] = mapped_column(String(36), ForeignKey("videos.id"), index=True, nullable=False)
    chunk_text: Mapped[str] = mapped_column(Text, nullable=False)
    start_time: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    end_time: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    embedding_json: Mapped[dict] = mapped_column(JSON, nullable=False) # 1536-dimensional float vector array
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict)

    video = relationship("Video", back_populates="embeddings")
