# VideoAtlas AI — Master Implementation Plan & Execution Blueprint

> **Role**: Senior AI/ML Architect & Senior Full Stack Engineer (10+ Years Experience)  
> **Target**: Comprehensive, step-by-step implementation specification for VideoAtlas AI (VideoLens).

---

## 🎯 1. Overview & Architectural Goals

The goal of this document is to provide a complete, production-grade implementation roadmap and code contract specification for **VideoAtlas AI**. This document details the exact module contracts, data flow specs, prompt templates, database migrations, and component interfaces required to build the platform.

---

## 🛠️ 2. Core Stack & Environment Specifications

### **Backend Frameworks & Dependencies**
- **Python Version**: `Python 3.11+`
- **Web Framework**: `FastAPI 0.110+` (Uvicorn ASGI, Pydantic v2.6+)
- **Database & ORM**: `PostgreSQL 16` with `pgvector 0.7+`, `SQLAlchemy 2.0+` (AsyncIO + `asyncpg`), `Alembic 1.13+`
- **Task Queue**: `Celery 5.3+` / `ARQ 0.25+` with `Redis 7.2+`
- **Media & ASR**: `yt-dlp >= 2024.08.19`, `youtube-transcript-api 0.6+`, `ffmpeg-python`, `openai-whisper` / `mlx-whisper`
- **AI & RAG Engine**: `openai 1.14+`, `anthropic 0.18+`, `langchain-community`, `numpy`, `scikit-learn`

### **Frontend Frameworks & Dependencies**
- **Framework**: `Next.js 14.2+` (App Router, Server Actions, TypeScript 5.4+)
- **State & Data**: `Zustand 4.5+` (Client State), `@tanstack/react-query 5.28+` (Server State)
- **UI Components**: `Tailwind CSS 3.4+`, `Shadcn UI`, `@radix-ui/react-*`, `lucide-react`
- **Player API**: `react-youtube` / Native YouTube IFrame API wrapper

---

## 📋 3. Step-by-Step Implementation Sequence

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       10-STEP IMPLEMENTATION SEQUENCE                       │
└─────────────────────────────────────────────────────────────────────────────┘
  [Step 1] Environment & Database Setup (PostgreSQL + pgvector + Redis)
     │
  [Step 2] Async Data Access Layer (SQLAlchemy 2.0 Async Models & Alembic)
     │
  [Step 3] Video & Audio Extraction Subsystem (yt-dlp + Whisper Fallback)
     │
  [Step 4] 11-Stage AI Pipeline (Topic Detection, Timestamps, Summarization)
     │
  [Step 5] Vector Embedding & Hybrid RAG Search Engine (pgvector HNSW)
     │
  [Step 6] RESTful & SSE API Controllers (FastAPI Endpoints)
     │
  [Step 7] Background Worker Infrastructure (Celery / ARQ Task Queue)
     │
  [Step 8] Frontend Next.js Workspace & 3-Column Layout
     │
  [Step 9] Player Sync & Time-Code Highlight Hooks
     │
  [Step 10] Grounded AI Chat & Export Engine (Markdown / PDF / JSON)
```

---

## 🗄️ 4. Data Models & Database Code Specifications

### **4.1 SQLAlchemy 2.0 Async Data Models (`app/models/`)**

#### `app/models/video.py`
```python
from sqlalchemy import String, Integer, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from datetime import datetime
from uuid import UUID, uuid4
from app.core.database import Base

class Video(Base):
    __tablename__ = "videos"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), index=True)
    youtube_url: Mapped[str] = mapped_column(String(512), nullable=False)
    youtube_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    channel_name: Mapped[str] = mapped_column(String(128), nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    thumbnail_url: Mapped[str] = mapped_column(String(512), nullable=False)
    processing_status: Mapped[str] = mapped_column(String(32), default="PENDING", index=True) # PENDING, PROCESSING, COMPLETED, FAILED
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    transcript_segments = relationship("TranscriptSegment", back_populates="video", cascade="all, delete-orphan")
    topics = relationship("Topic", back_populates="video", cascade="all, delete-orphan")
    document = relationship("Document", back_populates="video", uselist=False, cascade="all, delete-orphan")
    code_snippets = relationship("CodeSnippet", back_populates="video", cascade="all, delete-orphan")
    embeddings = relationship("Embedding", back_populates="video", cascade="all, delete-orphan")
```

#### `app/models/embedding.py` (pgvector integration)
```python
from sqlalchemy import ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from pgvector.sqlalchemy import Vector
from uuid import UUID, uuid4
from app.core.database import Base

class Embedding(Base):
    __tablename__ = "embeddings"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    video_id: Mapped[UUID] = mapped_column(ForeignKey("videos.id"), index=True)
    segment_id: Mapped[UUID | None] = mapped_column(ForeignKey("transcript_segments.id"), nullable=True)
    chunk_text: Mapped[str] = mapped_column(Text, nullable=False)
    embedding: Mapped[list[float]] = mapped_column(Vector(1536), nullable=False) # OpenAI text-embedding-3-small
    metadata_json: Mapped[dict] = mapped_column(JSON, default=dict)

    video = relationship("Video", back_populates="embeddings")
```

---

## 🤖 5. AI Pipeline Prompt Templates & Specifications

### **5.1 Topic Boundary & Timestamp Confidence Prompt Spec**

```text
SYSTEM PROMPT:
You are an expert AI Video Intelligence Parser. Given a timestamped transcript of a technical video, segment it into logical, chronological topic boundaries.

INPUT TRANSCRIPT:
{normalized_transcript_json}

RULES:
1. Identify 5 to 15 major topic boundaries.
2. For each topic, assign start_time, end_time, title, concise summary, and confidence score.
3. Determine timestamp source:
   - 'official' if matching video chapter
   - 'transcript' if aligned to spoken boundary
   - 'ai_detected' if semantic shift identified by LLM
4. Output strict JSON according to the schema.

OUTPUT JSON SCHEMA:
{
  "topics": [
    {
      "topic_order": 1,
      "title": "Introduction to RAG",
      "start_time": 0.0,
      "end_time": 134.5,
      "summary": "Explains how RAG bridges LLM knowledge gaps with document retrieval.",
      "confidence": 0.95,
      "source_type": "ai_detected"
    }
  ]
}
```

### **5.2 Automated Code Extraction Prompt Spec**

```text
SYSTEM PROMPT:
Analyze the transcript segment and extract all code snippets discussed or demonstrated.

INPUT TRANSCRIPT:
{transcript_chunk}

OUTPUT JSON SCHEMA:
{
  "code_snippets": [
    {
      "language": "python",
      "timestamp_seconds": 128.5,
      "code_content": "@app.get('/items/{id}')\nasync def read_item(id: int):\n    return {'item_id': id}",
      "context_description": "Speaker creates a FastAPI GET endpoint with path parameter."
    }
  ]
}
```

---

## 🔍 6. Vector RAG Hybrid Search Architecture

```python
# Hybrid Search Implementation Contract (app/services/search_service.py)
import numpy as np
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

async def hybrid_search_chunks(
    db: AsyncSession,
    query_text: str,
    query_vector: list[float],
    video_id: str | None = None,
    limit: int = 5,
    rrf_k: int = 60
) -> list[dict]:
    """
    Executes hybrid RRF (Reciprocal Rank Fusion) combining 
    Dense Vector Search (pgvector cosine similarity) and Sparse Text Search (Postgres tsvector).
    """
    sql_query = text("""
        WITH vector_search AS (
            SELECT id, chunk_text, video_id,
                   ROW_NUMBER() OVER (ORDER BY embedding <=> :query_vector) AS rank
            FROM embeddings
            WHERE (:video_id IS NULL OR video_id = :video_id)
            LIMIT 20
        ),
        text_search AS (
            SELECT id, chunk_text, video_id,
                   ROW_NUMBER() OVER (ORDER BY ts_rank_cd(to_tsvector('english', chunk_text), plainto_tsquery('english', :query_text)) DESC) AS rank
            FROM embeddings
            WHERE (:video_id IS NULL OR video_id = :video_id)
              AND to_tsvector('english', chunk_text) @@ plainto_tsquery('english', :query_text)
            LIMIT 20
        )
        SELECT 
            COALESCE(v.id, t.id) as id,
            COALESCE(v.chunk_text, t.chunk_text) as chunk_text,
            COALESCE(v.video_id, t.video_id) as video_id,
            (COALESCE(1.0 / (:rrf_k + v.rank), 0.0) + COALESCE(1.0 / (:rrf_k + t.rank), 0.0)) AS rrf_score
        FROM vector_search v
        FULL OUTER JOIN text_search t ON v.id = t.id
        ORDER BY rrf_score DESC
        LIMIT :limit;
    """)
    
    result = await db.execute(sql_query, {
        "query_vector": str(query_vector),
        "query_text": query_text,
        "video_id": video_id,
        "rrf_k": rrf_k,
        "limit": limit
    })
    return [dict(row._mapping) for row in result]
```

---

## 💻 7. Frontend State & Synchronization Specification

### **Zustand Player Store (`src/store/playerStore.ts`)**

```typescript
import { create } from 'zustand';

interface PlayerState {
  currentTime: number;
  isPlaying: boolean;
  duration: number;
  activeTopicId: string | null;
  
  // Actions
  setCurrentTime: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setDuration: (duration: number) => void;
  seekTo: (timeSeconds: number) => void;
  setActiveTopicId: (topicId: string | null) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  currentTime: 0,
  isPlaying: false,
  duration: 0,
  activeTopicId: null,

  setCurrentTime: (time) => set({ currentTime: time }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setDuration: (duration) => set({ duration: duration }),
  seekTo: (timeSeconds) => {
    // Triggers custom event intercepted by YouTube iframe component
    window.dispatchEvent(new CustomEvent('player-seek', { detail: timeSeconds }));
    set({ currentTime: timeSeconds });
  },
  setActiveTopicId: (topicId) => set({ activeTopicId: topicId })
}));
```

---

## 🐳 8. Docker Compose Deployment Specification

```yaml
version: '3.8'

services:
  postgres:
    image: ankane/pgvector:v0.7.0-pg16
    container_name: videoatlas_postgres
    environment:
      POSTGRES_DB: videoatlas
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgrespassword
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

  redis:
    image: redis:7.2-alpine
    container_name: videoatlas_redis
    ports:
      - "6379:6379"

  api:
    build:
      context: ./Backend
      dockerfile: Dockerfile
    container_name: videoatlas_api
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=postgresql+asyncpg://postgres:postgrespassword@postgres:5432/videoatlas
      - REDIS_URL=redis://redis:6379/0
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - postgres
      - redis

  worker:
    build:
      context: ./Backend
      dockerfile: Dockerfile
    container_name: videoatlas_worker
    command: celery -A app.workers.celery_app worker --loglevel=info
    environment:
      - DATABASE_URL=postgresql+asyncpg://postgres:postgrespassword@postgres:5432/videoatlas
      - REDIS_URL=redis://redis:6379/0
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    depends_on:
      - postgres
      - redis

volumes:
  pgdata:
```

---

## 🎯 9. Verification & Execution Checklists

When executing this implementation blueprint in code:
- [ ] Verify PostgreSQL extension `CREATE EXTENSION IF NOT EXISTS vector;` is executed before alembic migrations.
- [ ] Verify `yt-dlp` binaries are updated to version `>=2024.08.19` to avoid YouTube extractor changes.
- [ ] Enforce strict CORS policy on FastAPI allowing `http://localhost:3000` (Next.js frontend).
- [ ] Test hybrid RRF search accuracy against single-video and cross-video queries.
- [ ] Confirm Server-Sent Events (SSE) accurately broadcast progress steps `(Metadata -> Transcript -> Topic Detection -> Embedding -> Complete)`.

---
*Master Implementation Specification prepared for VideoAtlas AI Engine.*
