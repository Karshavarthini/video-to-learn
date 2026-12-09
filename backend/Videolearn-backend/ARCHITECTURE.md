# VideoAtlas AI — System Architecture & Deep Engineering Specification

## 1. System Overview & Core Paradigms

VideoAtlas AI is an enterprise multimodal AI platform designed to extract, transform, structure, and index technical knowledge from long-form YouTube videos. 

### Core Engineering Principles
1. **Zero Hallucination via Provenance Grounding**: Every document section, summary bullet, code snippet, and chat response strictly maintains explicit metadata binding to `(video_id, chunk_id, start_time, end_time)`.
2. **Hybrid Search Architecture**: Combines BM25 / PostgreSQL Full-Text Search with dense vector embeddings (`text-embedding-3-small` / 1536-dimensional HNSW index in `pgvector`) using Reciprocal Rank Fusion (RRF).
3. **Decoupled Asynchronous Processing Engine**: Video processing pipelines are non-blocking and event-driven via FastAPI, Redis, and ARQ/Celery workers. Progress is streamed live via Server-Sent Events (SSE).
4. **Resilient Dual-Tier Audio Extraction**: Fast-path transcript extraction via YouTube Captions API; automatic failover to local or cloud OpenAI Whisper audio transcription when closed captions are absent.

---

## 2. End-to-End System Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as Next.js 14 Frontend
    participant API as FastAPI Backend
    participant Worker as Celery / Async Worker
    participant YT as yt-dlp / YouTube API
    participant AI as LLM Service (GPT-4o/Claude)
    participant DB as Postgres + pgvector
    participant Storage as AWS S3 / MinIO

    User->>Frontend: Paste YouTube URL & Click Analyze
    Frontend->>API: POST /api/v1/videos/import { url }
    API->>DB: Create Video Record (Status: PENDING)
    API->>Worker: Enqueue Extraction Job (video_id)
    API-->>Frontend: Return 202 Accepted + Processing Task ID

    activate Worker
    Worker->>YT: Fetch Video Metadata & Captions
    alt Captions Available
        YT-->>Worker: Return JSON Timestamped Transcript
    else Captions Unavailable
        Worker->>YT: Download Audio (16kHz WAV)
        Worker->>Storage: Upload Temporary Audio
        Worker->>AI: Whisper ASR Transcription
        AI-->>Worker: Return Timestamped Transcript
    end

    Worker->>Worker: Normalize & Segment Transcript Chunks
    Worker->>AI: Topic Segmentation & Timestamp Confidence Calculation
    AI-->>Worker: Return Topics & Source Confidence (Official/AI/Estimated)
    Worker->>AI: Hierarchical Documentation & Code Extraction
    AI-->>Worker: Return Structured Markdown, Summaries & Code Snippets
    Worker->>AI: Generate Vector Embeddings (1536d)
    AI-->>Worker: Return Vector Floats
    Worker->>DB: Save Transcripts, Topics, Documents, Code & Vector Embeddings
    Worker->>DB: Update Video Status (COMPLETED)
    deactivate Worker

    Frontend->>API: SSE /status stream or GET /api/v1/videos/{id}/documentation
    API-->>Frontend: Complete Documentation Tree + Timestamps + Embeddings
    Frontend-->>User: Render 3-Column Interactive Workspace
```

---

## 3. High-Level Modular Component Breakdown

### **3.1 Backend Application Architecture (FastAPI)**
- **API Controllers (`app/routers/`)**: RESTful endpoints handling JWT authentication, video lifecycle management, document editing, RAG chat, cross-video search, and export formatting.
- **Service Layer (`app/services/`)**: Implements application domain logic, orchestrating video pipelines, RAG context retrieval, search re-ranking, and export assembly.
- **Repository Layer (`app/repositories/`)**: Abstracted data access layer providing async database operations using SQLAlchemy 2.0 and `pgvector` distance queries.
- **AI Intelligence Layer (`app/ai/`)**: Encapsulates LLM provider integration, transcript cleaning algorithms, topic boundary detection, code parser regex, and embedding generators.
- **Video Extraction Subsystem (`app/video/`)**: Wraps low-level subprocess calls to `yt-dlp`, `youtube-transcript-api`, `ffmpeg`, and OpenAI Whisper.
- **Background Workers (`app/workers/`)**: Redis-backed async task runners managing long-running audio extraction, ASR transcription, and vector embedding batching.

### **3.2 Frontend Workbench Architecture (Next.js 14)**
- **Dashboard & Import Modal**: URL validation, processing state checklist (Metadata -> Transcript -> Topic Detection -> Documentation -> Embedding Indexing).
- **3-Column Synchronized Workspace**:
  - **Column 1 (Left Navigation Tree)**: Table of contents, executive summary link, key concept cards, extracted code snippets, bookmarks, and export tools.
  - **Column 2 (Center Content & Player)**: Sticky HTML5 YouTube Player on top; rich markdown technical documentation below with clickable `[Watch Source ▶]` buttons.
  - **Column 3 (Right Timeline & TOC)**: Real-time dynamic topic timeline with source confidence indicators (🟢, 🔵, 🟣, 🟠). Auto-scrolls and highlights the active section as video plays.
- **Grounded AI Chat Drawer**: Contextual chat sidebar allowing queries grounded in the active video or cross-video library with persona toggles (*"Explain like I'm 5"*, *"Interview prep"*, *"Production architecture"*).

---

## 4. Advanced RAG & Vector Search Strategy

```
User Query: "How does JWT expiration work?"
               │
               ▼
┌──────────────────────────────────────────┐
│          Hybrid Query Engine             │
├────────────────────┬─────────────────────┤
│ Dense Search       │ Sparse Search       │
│ pgvector HNSW      │ Postgres tsvector   │
│ Cosine Similarity  │ BM25 Full-Text      │
└─────────┬──────────┴──────────┬──────────┘
          │                     │
          └──────────┬──────────┘
                     ▼
┌──────────────────────────────────────────┐
│      Reciprocal Rank Fusion (RRF)        │
│          Combine & Re-rank Top K         │
└────────────────────┬─────────────────────┘
                     ▼
┌──────────────────────────────────────────┐
│     Contextual Prompt Assembly           │
│ Bounded System Prompt + Verified Chunks │
└────────────────────┬─────────────────────┘
                     ▼
┌──────────────────────────────────────────┐
│       LLM Response Generation            │
│ Includes explicit timestamp links & source│
└──────────────────────────────────────────┘
```

---

## 5. Detailed Phased Deployment Plan

1. **Phase 1 (MVP)**: Core video import, dual transcript retrieval, AI topic segmentation, documentation generation, and 3-column interactive player UI.
2. **Phase 2 (Workspace & RAG)**: Grounded AI Chat Assistant, automated code block extraction, timestamp source confidence scoring, personal notes, bookmarks, and export formats (Markdown/PDF/JSON).
3. **Phase 3 (Multi-Video Platform)**: Global cross-video semantic search, knowledge collections, duplicate content detection, interactive learning mode (quizzes & flashcards), and AI Research synthesis mode.
4. **Phase 4 (Enterprise Integration)**: Team workspace collaboration, GitHub/Notion export sync, document versioning, and public REST APIs.
