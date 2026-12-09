import uuid
from sqlalchemy import String, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class Document(Base):
    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    video_id: Mapped[str] = mapped_column(String(36), ForeignKey("videos.id"), index=True, nullable=False, unique=True)
    content_type: Mapped[str] = mapped_column(String(64), default="Technical Tutorial")
    executive_summary: Mapped[str] = mapped_column(Text, nullable=False)
    main_takeaway: Mapped[str] = mapped_column(Text, nullable=False)
    markdown_content: Mapped[str] = mapped_column(Text, nullable=False)
    key_concepts_json: Mapped[dict] = mapped_column(JSON, default=dict)

    video = relationship("Video", back_populates="document")
