# VideoAtlas AI (VideoLens) — System Blueprint & Technical Specification

> **AI-Powered YouTube Knowledge Extraction, Technical Documentation & RAG Knowledge Engine**  
> *Transform unstructured long-form technical YouTube videos into structured, searchable, timestamp-linked documentation with provenance tracking and interactive vector search.*

---

## 📋 Executive Summary & Product Vision

**VideoAtlas AI** is an enterprise-grade AI architecture designed to solve the critical knowledge decay problem in visual and auditory learning content. Technical video content (tutorials, system design lectures, engineering talks, code walkthroughs) contains immense value but suffers from high retrieval latency: users struggle to search, locate, reference, and review specific concepts buried in 30–90 minute videos.

Unlike conventional YouTube summary scripts or simple scrapers, VideoAtlas AI functions as a **multimodal knowledge intelligence engine**:

```
 ┌────────────────┐     ┌──────────────────────┐     ┌───────────────────────┐
 │  YouTube URL   │ ──> │ Video Intelligence   │ ──> │ Dynamic AI Pipeline   │
 │ Paste Link     │     │ Metadata & Captions  │     │ Whisper + Topic AI    │
 └────────────────┘     └──────────────────────┘     └───────────────────────┘
                                                                 │
 ┌────────────────┐     ┌──────────────────────┐                 │
 │ Interactive    │ <── │ Vector RAG & Index   │ <───────────────┘
 │ Workbench UI   │     │ PostgreSQL + pgvector│
 └────────────────┘     └──────────────────────┘
```

---

## 🎯 Key Architectural Differentiators

1. **Source Provenance & Zero-Hallucination Grounding**: Every generated summary, code snippet, key concept card, and AI answer is bound to explicit transcript chunks with precise timestamps `(Claim → Segment → Timestamp → Video Source)`.
2. **Timestamp Confidence Classification**: Distinguishes between official YouTube chapters (🟢), transcript timestamps (🔵), AI-detected topic boundaries (🟣), and heuristic estimates (🟠).
3. **Dual-Strategy Audio/Transcript Extraction**: Fast-path using `yt-dlp` / YouTube Transcript API; automatic fallback to local or cloud OpenAI Whisper for videos lacking captions.
4. **Unified Relational & Vector Storage**: Single-engine architecture using PostgreSQL 16 with `pgvector` for 1536-dimensional embeddings, transactional metadata, collection hierarchies, and user annotations.
5. **Interactive Synchronized UI**: 3-Column workspace with real-time video playback synchronization, active dynamic timeline highlighting, and inline AI query capabilities.

---

## 🛠️ Complete Technical Stack

### **Frontend Architecture**
- **Framework**: Next.js 14+ (App Router with Server & Client Components), React 18, TypeScript 5+
- **Styling & UI Components**: Tailwind CSS, Shadcn UI, Lucide Icons, Radix UI primitives
- **State Management**: Zustand (Global player & UI state), TanStack Query v5 (Server state, caching, optimistic updates)
- **Media Player**: Custom HTML5 Player wrapper around YouTube IFrame Player API with bi-directional time-code sync

### **Backend Architecture**
- **Framework**: Python 3.11+, FastAPI (Async native, OpenAPI 3.1, Pydantic v2 validation)
- **Database & ORM**: PostgreSQL 16 + `pgvector`, SQLAlchemy 2.0 (AsyncIO with `asyncpg`), Alembic migrations
- **Task Queue & Async Workers**: Celery / ARQ + Redis 7 for long-running extraction, Whisper transcription, and embedding generation
- **Storage**: AWS S3 / MinIO for temporary audio chunks, exported markdown/PDF documents, and asset caching

### **AI & ML Intelligence Pipeline**
- **Transcription**: `yt-dlp`, `youtube-transcript-api`, OpenAI Whisper (large-v3 / whisper.cpp fallback)
- **LLM Orchestration**: LangChain / LlamaIndex / Custom Async Drivers (OpenAI GPT-4o/GPT-4o-mini, Anthropic Claude 3.5 Sonnet, Ollama local fallback)
- **Embeddings & Vector Search**: `text-embedding-3-small` (1536d) / HuggingFace `bge-large-en-v1.5`, Cosine Similarity & HNSW Indexing via `pgvector`

---

## 📁 Repository Directory Structure

```
VideoAtlas-AI/
├── Backend/                            # FastAPI Application Root
│   ├── alembic/                        # Database migration scripts
│   │   ├── versions/                   # Migration versions
│   │   └── env.py                      # Alembic configuration environment
│   ├── app/
│   │   ├── main.py                     # FastAPI application entrypoint & middleware setup
│   │   ├── core/                       # Platform core settings & foundational utils
│   │   │   ├── config.py               # Pydantic BaseSettings, environment variables
│   │   │   ├── database.py             # Async SQLAlchemy engine & session factory
│   │   │   ├── security.py             # JWT generation, password hashing (passlib/bcrypt)
│   │   │   ├── exceptions.py           # Custom exception handlers & API HTTP error maps
│   │   │   └── logging.py              # Structured JSON logger configuration
│   │   ├── models/                     # SQLAlchemy 2.0 Declarative Data Models
│   │   │   ├── user.py                 # User account & authentication model
│   │   │   ├── video.py                # Video metadata & processing status model
│   │   │   ├── transcript.py           # Raw & normalized transcript segments model
│   │   │   ├── topic.py                # AI topic boundary & taxonomy model
│   │   │   ├── timestamp.py            # Timestamp intelligence & confidence model
│   │   │   ├── document.py             # Generated documentation & section models
│   │   │   ├── code_snippet.py         # Extracted code snippets & metadata model
│   │   │   ├── collection.py           # Folder collections & video mapping models
│   │   │   ├── bookmark_note.py        # User bookmarks, highlights & inline notes models
│   │   │   ├── chat.py                 # Grounded AI Chat session & message models
│   │   │   └── embedding.py            # Vector embeddings model (pgvector Vector mapped)
│   │   ├── schemas/                    # Pydantic v2 Request/Response Data Validation
│   │   │   ├── user.py                 # User registration, login & token payloads
│   │   │   ├── video.py                # Video URL import request & status responses
│   │   │   ├── documentation.py        # Executive summary, key points & sections payloads
│   │   │   ├── topic.py                # Topic hierarchical structure payloads
│   │   │   ├── search.py               # Vector hybrid search input & ranked results
│   │   │   ├── chat.py                 # RAG query & stream response schemas
│   │   │   └── export.py               # Markdown, PDF, JSON export formatting schemas
│   │   ├── repositories/               # Data Access Layer (Clean Architecture)
│   │   │   ├── base.py                 # Generic CRUD Repository interface
│   │   │   ├── video_repository.py     # Video & metadata persistence routines
│   │   │   ├── transcript_repository.py# Transcript segment search & window queries
│   │   │   ├── document_repository.py  # Documentation tree storage & updates
│   │   │   ├── search_repository.py    # pgvector HNSW vector similarity queries
│   │   │   └── chat_repository.py      # Conversation history tracking
│   │   ├── services/                   # Business Logic Domain Services
│   │   │   ├── video_service.py        # Orchestrates URL ingestion & processing state
│   │   │   ├── transcript_service.py   # Fallback handling & transcript normalization
│   │   │   ├── documentation_service.py# AI document generation orchestrator
│   │   │   ├── search_service.py       # Hybrid semantic + full-text search engine
│   │   │   ├── rag_service.py          # Grounded contextual QA with prompt assembly
│   │   │   └── export_service.py       # Markdown / PDF / JSON formatting engine
│   │   ├── ai/                         # Specialized AI & Machine Learning Pipeline
│   │   │   ├── llm.py                  # Multi-provider LLM adapter (OpenAI, Claude, Ollama)
│   │   │   ├── transcript_cleaner.py   # Text normalization & filler word removal
│   │   │   ├── topic_detector.py       # Semantic boundary detection & topic clustering
│   │   │   ├── timestamp_analyzer.py   # Confidence scoring algorithm (Official vs AI)
│   │   │   ├── summarizer.py           # Executive summary & takeaway extraction
│   │   │   ├── code_extractor.py       # Code block detection, language tagger & context
│   │   │   └── embeddings.py           # Text chunking & vector embedding generation
│   │   ├── video/                      # Media Extraction Utilities
│   │   │   ├── youtube.py              # yt-dlp metadata & caption downloader
│   │   │   ├── transcript.py           # YouTube Transcript API wrapper
│   │   │   ├── audio.py                # FFmpeg audio extraction & downsampling
│   │   │   └── whisper.py              # OpenAI / Whisper API & local execution wrapper
│   │   ├── routers/                    # REST API Endpoints Controllers
│   │   │   ├── auth.py                 # /api/v1/auth - Register, Login, Refresh
│   │   │   ├── videos.py               # /api/v1/videos - Import, Status, Delete, List
│   │   │   ├── documentation.py        # /api/v1/docs - View, Edit, Regenerate, Export
│   │   │   ├── timestamps.py           # /api/v1/timestamps - Topics & Timestamps
│   │   │   ├── search.py               # /api/v1/search - Single & Global Cross-Video Search
│   │   │   ├── chat.py                 # /api/v1/chat - Grounded AI Chat (SSE Stream)
│   │   │   ├── collections.py          # /api/v1/collections - Management & Organization
│   │   │   └── notes.py                # /api/v1/notes - Personal notes & bookmarks
│   │   ├── dependencies/               # FastAPI Dependency Injectors
│   │   │   ├── auth.py                 # Current active user bearer verification
│   │   │   └── db.py                   # Async database session context provider
│   │   ├── workers/                    # Background Async Processing Tasks
│   │   │   ├── celery_app.py           # Celery application initialization & Redis broker
│   │   │   └── video_tasks.py          # Async extraction, Whisper, & AI indexing tasks
│   │   └── utils/                      # Shared Helper Functions
│   │       ├── text.py                 # Regex cleaners & timestamp formatters
│   │       └── s3.py                   # AWS S3 / MinIO upload & temporary link signing
│   ├── tests/                          # Backend Test Suite (Pytest + AsyncIO)
│   │   ├── test_videos.py
│   │   ├── test_ai_pipeline.py
│   │   └── test_search.py
│   ├── alembic.ini                     # Alembic configuration
│   ├── Dockerfile                      # Production Docker build container
│   ├── docker-compose.yml              # Local dev stack (FastAPI, Postgres+pgvector, Redis)
│   ├── requirements.txt                # Python dependencies manifest
│   └── README.md                       # Backend technical blueprint documentation
│
└── Frontend/                           # Next.js 14+ Application Root
    ├── src/
    │   ├── app/                        # Next.js App Router Pages & Layouts
    │   │   ├── layout.tsx              # Root Layout with Theme & Query Providers
    │   │   ├── page.tsx                # Landing & Public Overview
    │   │   ├── (auth)/                 # Auth routes (login, register)
    │   │   ├── (dashboard)/            # Application Workspace Layout
    │   │   │   ├── dashboard/          # Main Overview Dashboard
    │   │   │   ├── import/             # Video URL import & progress page
    │   │   │   ├── videos/             # Video Library & detail pages
    │   │   │   │   └── [id]/           # 3-Column Interactive Documentation Workspace
    │   │   │   ├── collections/        # Knowledge collections view
    │   │   │   ├── search/             # Global cross-video search interface
    │   │   │   └── settings/           # User preference & API key management
    │   ├── components/                 # Component Architecture
    │   │   ├── ui/                     # Shadcn / Primitives (Buttons, Cards, Dialogs)
    │   │   ├── player/                 # YouTube Player Sync & Controls
    │   │   ├── documentation/          # Summary, Key Concepts, Code Block renderers
    │   │   ├── timeline/               # Dynamic Topic & Timestamp Timeline Navigator
    │   │   ├── chat/                   # Video-Grounded AI Chat Drawer
    │   │   ├── search/                 # Global Search Modal & Result Cards
    │   │   └── collections/            # Collection manager modal & tree views
    │   ├── hooks/                      # Custom React Hooks
    │   │   ├── usePlayerSync.ts        # Syncs player current time with documentation line
    │   │   ├── useVideoAnalysis.ts     # SSE subscriber for video processing updates
    │   │   └── useGroundedChat.ts      # Streaming AI chat state manager
    │   ├── store/                      # Zustand State Management
    │   │   ├── playerStore.ts          # Active timestamp, playing state, seeking action
    │   │   └── workspaceStore.ts       # Active document view, edit mode, sidebar collapse
    │   ├── services/                   # Axios / Fetch API Clients
    │   │   ├── api.ts                  # Axios base client with JWT interceptor
    │   │   └── videoApi.ts             # Video endpoints wrapper
    │   └── types/                      # TypeScript Interfaces & Types
    │       ├── video.ts                # Video, Transcript, Segment data types
    │       ├── documentation.ts        # Document, Topic, Code Snippet types
    │       └── search.ts               # Search result types & filters
    ├── tailwind.config.js              # Tailwind custom theme & color tokens
    └── package.json                    # Node dependencies
```

---

## 🗄️ Relational & Vector Database Schema

The database leverages **PostgreSQL 16 with `pgvector`** to combine structured relational data with high-dimensional embedding storage in a unified data store.

```mermaid
erDiagram
    USERS ||--o{ VIDEOS : imports
    USERS ||--o{ COLLECTIONS : owns
    VIDEOS ||--o{ TRANSCRIPT_SEGMENTS : contains
    VIDEOS ||--o{ TOPICS : structured_into
    TOPICS ||--o{ TIMESTAMPS : pinpointed_by
    VIDEOS ||--o1 DOCUMENTS : generates
    DOCUMENTS ||--o{ DOCUMENT_SECTIONS : contains
    VIDEOS ||--o{ CODE_SNIPPETS : extracts
    VIDEOS ||--o{ EMBEDDINGS : indexes
    COLLECTIONS ||--o{ COLLECTION_VIDEOS : maps
    VIDEOS ||--o{ BOOKMARKS : saved_in
    VIDEOS ||--o{ CHAT_SESSIONS : scope_for
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : contains

    USERS {
        uuid id PK
        string email UK
        string hashed_password
        string full_name
        timestamp created_at
    }

    VIDEOS {
        uuid id PK
        uuid user_id FK
        string youtube_url
        string youtube_id UK
        string title
        string channel_name
        int duration_seconds
        string thumbnail_url
        string processing_status
        timestamp created_at
    }

    TRANSCRIPT_SEGMENTS {
        uuid id PK
        uuid video_id FK
        float start_time
        float end_time
        text content
        string source_type
        float confidence
    }

    TOPICS {
        uuid id PK
        uuid video_id FK
        string title
        text summary
        float start_time
        float end_time
        int topic_order
    }

    TIMESTAMPS {
        uuid id PK
        uuid topic_id FK
        float timestamp_seconds
        string label
        string source_type
        float confidence
    }

    DOCUMENTS {
        uuid id PK
        uuid video_id FK
        text executive_summary
        text main_takeaway
        jsonb metadata
        int version
    }

    DOCUMENT_SECTIONS {
        uuid id PK
        uuid document_id FK
        string title
        text content
        float start_time
        int section_order
    }

    CODE_SNIPPETS {
        uuid id PK
        uuid video_id FK
        string language
        text code_content
        float timestamp_seconds
        text context_description
    }

    EMBEDDINGS {
        uuid id PK
        uuid video_id FK
        uuid segment_id FK
        text chunk_text
        vector embedding_1536
        jsonb metadata
    }
```

---

## ⚡ The 11-Stage AI Pipeline Specification

```
[Stage 1: Ingestion]  ->  [Stage 2: Transcript]  ->  [Stage 3: Normalization]
                                                             │
[Stage 6: Classification] <- [Stage 5: Timestamps] <- [Stage 4: Chunking]
        │
        v
[Stage 7: Documentation] ->  [Stage 8: Traceability] -> [Stage 9: Code Extraction]
                                                             │
[Stage 11: Grounded Chat] <- [Stage 10: Vector RAG] <───────┘
```

1. **Stage 1: URL & Metadata Extraction**: Ingest YouTube URL, validate ID, fetch metadata (title, channel, duration, thumbnail, description) via `yt-dlp`.
2. **Stage 2: Dual-Path Transcript Extraction**: Retrieve YouTube captions. If unavailable, trigger async worker to download audio, convert to 16kHz WAV, and process via OpenAI Whisper.
3. **Stage 3: Transcript Normalization**: Clean filler words ("um", "uh"), fix punctuation, align timestamps to sentence boundaries.
4. **Stage 4: Semantic Chunking**: Split text into dynamic, semantic chunks (300–600 tokens) respecting sentence boundaries instead of arbitrary character limits.
5. **Stage 5: Timestamp Intelligence & Confidence**: Detect topic transitions and score source confidence:
   - 🟢 `YouTube Chapter` (100% confidence)
   - 🔵 `Transcript Timestamp` (95% confidence)
   - 🟣 `AI Detected` (80%–94% confidence)
   - 🟠 `Estimated` (<80% confidence)
6. **Stage 6: Topic Segmentation & Clustering**: Hierarchy detection categorizing video into 5–15 distinct chronological modules.
7. **Stage 7: Hierarchical Documentation Generation**: AI generates Executive Summary, Main Takeaway, Key Concepts Cards, Detailed Explanations, and Key Notes.
8. **Stage 8: Source Provenance Mapping**: Binds every generated bullet point to `(video_id, start_time, end_time, raw_chunk_text)`.
9. **Stage 9: Automated Code Extraction**: Regex + LLM identification of code blocks with language detection, timestamp tagging, and line-by-line explanation.
10. **Stage 10: Vector Embedding & Hybrid RAG Indexing**: Generate 1536d embeddings (`text-embedding-3-small`) stored in `pgvector` with HNSW index for high-speed similarity search.
11. **Stage 11: Grounded Conversational AI**: Video-bounded Chat interface with strict source citation prompt constraints to prevent hallucination.

---

## 🖥️ Interactive Workbench UI Layout

The primary user experience operates on a **3-Column Synchronized Documentation Workspace**:

```
┌───────────────────┬────────────────────────────────────────┬──────────────────────┐
│  NAVIGATION TREE  │         ACTIVE WORKSPACE & PLAYER      │  TIMELINE & TOC      │
├───────────────────┼────────────────────────────────────────┼──────────────────────┤
│ 📄 Overview       │ ┌────────────────────────────────────┐ │ 00:00 Introduction   │
│ 🎯 Takeaways      │ │          YouTube Player            │ │                      │
│ 💡 Key Concepts   │ │       [ 18:35 / 42:18 ]            │ │ 02:14 RAG Basics     │
│ 📝 Full Notes     │ └────────────────────────────────────┘ │                      │
│ 💻 Code Snippets  │                                        │ 06:42 Embeddings     │
│ 💬 AI Assistant   │ ## Retrieval Pipeline                  │                      │
│                   │ The retrieval pipeline extracts        │ 12:18 Vector DB      │
│                   │ contextual chunks from pgvector...     │                      │
│                   │                                        │ ▶ 18:35 Retrieval    │
│                   │ 🕐 18:35 [Watch Source ▶]             │                      │
└───────────────────┴────────────────────────────────────────┴──────────────────────┘
```

- **Left Column**: Document navigation tree, bookmark manager, and export options.
- **Center Column**: Floating/Sticky synchronized video player on top, with structured technical documentation below.
- **Right Column**: Interactive semantic timeline. Clicking any topic or timestamp seeks the YouTube player instantly to that exact second. As the video plays, the timeline highlights the currently active segment automatically.

---

## 🚀 Phased Implementation Roadmap

### **Phase 1 — Core MVP (Foundation)**
- [x] Backend architecture design & Database schema
- [ ] YouTube URL metadata & transcript ingestion service (`yt-dlp` + Captions API)
- [ ] Basic AI documentation generation pipeline (Summary, Key Points, Timestamps)
- [ ] Next.js 14 Frontend with 3-Column workspace & synced YouTube Player API
- [ ] Markdown Export

### **Phase 2 — Interactive RAG & Workspace (Strong Product)**
- [ ] OpenAI Whisper fallback audio processing pipeline
- [ ] Grounded AI Chat Assistant bound to current video (`pgvector` RAG)
- [ ] Automated Code Extraction & Syntax Highlighting Engine
- [ ] Timestamp Source Confidence Badges (🟢, 🔵, 🟣, 🟠)
- [ ] Collections, Bookmarks, and User Note Annotations
- [ ] PDF & JSON Document Exporters

### **Phase 3 — Global Intelligence & Learning Engine (Advanced AI)**
- [ ] Multi-video Cross-Search (Search across user's entire library)
- [ ] Interactive Learning Mode (AI Generated Quizzes & Flashcards)
- [ ] Cross-Video Knowledge Graph & Duplicate Topic Detection
- [ ] AI Research Mode (Synthesizing 5+ videos into a single master report)

---

## 🔌 Core API Specification

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/videos/import` | Ingest YouTube URL and initiate async extraction pipeline |
| `GET` | `/api/v1/videos/{id}/status` | SSE endpoint for real-time video processing progress |
| `GET` | `/api/v1/videos/{id}/documentation` | Fetch complete generated documentation tree |
| `PATCH`| `/api/v1/videos/{id}/documentation` | User editing of summaries, titles, or notes |
| `POST` | `/api/v1/chat/query` | Grounded AI Chat RAG query with source timestamps |
| `POST` | `/api/v1/search` | Vector hybrid search across single video or entire collection |
| `GET` | `/api/v1/export/{id}?format=markdown` | Download formatted documentation (`markdown`, `pdf`, `json`) |

---

## 📄 License & Attribution

Architected with precision by **Senior AI/ML & Full-Stack Engineering Team**.  
Built for high performance, modularity, and zero-hallucination video knowledge extraction.
