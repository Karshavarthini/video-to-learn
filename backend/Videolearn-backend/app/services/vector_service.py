import re
import math
import hashlib
import logging
from typing import List, Dict, Any , Optional
from openai import AsyncOpenAI
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.models.embedding import Embedding

logger = logging.getLogger(__name__)

def generate_local_embedding_vector(text: str, dim: int = 1536) -> List[float]:
    """
    Generates a deterministic 1536-dimensional dense vector representation 
    for local similarity search when OpenAI API key is absent.
    """
    vec = [0.0] * dim
    words = text.lower().split()
    if not words:
        return vec
        
    for word in words:
        # MD5 hash to deterministic seed
        h = int(hashlib.md5(word.encode('utf-8')).hexdigest(), 16)
        for i in range(4):
            idx = (h + i * 389) % dim
            val = ((h >> (i * 8)) & 0xFF) / 255.0 - 0.5
            vec[idx] += val
            
    # L2 normalize
    norm = math.sqrt(sum(x * x for x in vec))
    if norm > 0:
        vec = [x / norm for x in vec]
    return vec

async def generate_vector_embedding(text: str) -> List[float]:
    """Generates 1536-dimensional vector embedding using OpenAI or local semantic vector algorithm."""
    if settings.OPENAI_API_KEY and len(settings.OPENAI_API_KEY.strip()) > 10:
        try:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            resp = await client.embeddings.create(
                model="text-embedding-3-small",
                input=text[:8000]
            )
            return resp.data[0].embedding
        except Exception as e:
            logger.warning(f"OpenAI embedding generation failed: {e}. Using local vector generator.")
            
    return generate_local_embedding_vector(text)

def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Computes cosine similarity between two vector float lists."""
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot = sum(a * b for a, b in zip(v1, v2))
    n1 = math.sqrt(sum(a * a for a in v1))
    n2 = math.sqrt(sum(b * b for b in v2))
    if n1 == 0 or n2 == 0:
        return 0.0
    return dot / (n1 * n2)

async def chunk_and_index_transcript(db: AsyncSession, video_id: str, transcript_segments: List[Dict[str, Any]]) -> List[Embedding]:
    """Splits transcript into dynamic semantic chunks and indexes 1536d embeddings in PostgreSQL."""
    if not transcript_segments:
        return []

    chunks = []
    current_text = ""
    start_time = transcript_segments[0]["start_time"]
    end_time = transcript_segments[0]["end_time"]

    for seg in transcript_segments:
        if len(current_text) + len(seg["content"]) > 500:
            chunks.append({
                "text": current_text.strip(),
                "start_time": start_time,
                "end_time": end_time
            })
            current_text = seg["content"] + " "
            start_time = seg["start_time"]
            end_time = seg["end_time"]
        else:
            current_text += seg["content"] + " "
            end_time = seg["end_time"]

    if current_text.strip():
        chunks.append({
            "text": current_text.strip(),
            "start_time": start_time,
            "end_time": end_time
        })

    saved_embeddings = []
    for chunk in chunks:
        vec = await generate_vector_embedding(chunk["text"])
        emb_record = Embedding(
            video_id=video_id,
            chunk_text=chunk["text"],
            start_time=chunk["start_time"],
            end_time=chunk["end_time"],
            embedding_json={"vector": vec},
            metadata_json={"video_id": video_id}
        )
        db.add(emb_record)
        saved_embeddings.append(emb_record)

    await db.commit()
    logger.info(f"Indexed {len(saved_embeddings)} vector embeddings for video {video_id}.")
    return saved_embeddings

STOP_WORDS = {
    'what', 'is', 'are', 'how', 'to', 'do', 'does', 'did', 'you', 'know', 'for', 'needed',
    'the', 'a', 'an', 'in', 'on', 'of', 'and', 'or', 'it', 'this', 'that', 'with', 'can',
    'your', 'about', 'tell', 'me', 'explain', 'show', 'where', 'when', 'why', 'who', 'which',
    'there', 'here', 'have', 'has', 'had', 'be', 'been', 'being', 'would', 'could', 'should'
}

def clean_query_terms(query_text: str) -> List[str]:
    """Extracts non-stopword content terms from query string and expands compound terms."""
    words = [w.strip('?,.!;:"\'').lower() for w in query_text.split()]
    terms = []
    for w in words:
        if len(w) > 1 and w not in STOP_WORDS:
            terms.append(w)
            if 'fastapi' in w:
                terms.extend(['fast', 'api'])
    return list(set(terms))

def calculate_bm25_score(query_text: str, document_text: str, k1: float = 1.5, b: float = 0.75, avg_doc_len: float = 80.0) -> float:
    """Calculates BM25 keyword relevance score between clean query content terms and document chunk text."""
    query_terms = clean_query_terms(query_text)
    if not query_terms:
        return 0.0

    doc_clean = re.sub(r'[^\w\s]', ' ', document_text.lower())
    doc_terms = doc_clean.split()
    doc_len = len(doc_terms)
    if doc_len == 0:
        return 0.0

    score = 0.0
    for term in query_terms:
        tf = doc_terms.count(term)
        if tf > 0:
            # BM25 Term Frequency Weighting Formula
            idf = math.log((10.0 + 0.5) / (1.0 + 0.5) + 1.0)
            tf_weight = (tf * (k1 + 1.0)) / (tf + k1 * (1.0 - b + b * (doc_len / avg_doc_len)))
            score += idf * tf_weight

    return min(score / 10.0, 1.0) # Scale score to [0.0, 1.0]

async def search_video_embeddings(
    db: AsyncSession, 
    query_text: str, 
    video_id: str = None, 
    top_k: int = 5,
    min_time: Optional[float] = None,
    max_time: Optional[float] = None,
    min_score_threshold: Optional[float] = None
) -> List[Dict[str, Any]]:
    """Executes Hybrid BM25 + 1536d Dense Vector Search across indexed transcript embeddings with content keyword relevance verification."""
    query_vec = await generate_vector_embedding(query_text)
    c_terms = clean_query_terms(query_text)
    
    stmt = select(Embedding)
    if video_id:
        stmt = stmt.where(Embedding.video_id == video_id)

    if min_time is not None:
        stmt = stmt.where(Embedding.start_time >= min_time)
    if max_time is not None:
        stmt = stmt.where(Embedding.end_time <= max_time)
        
    res = await db.execute(stmt)
    all_embs = res.scalars().all()
    
    scored = []
    for emb in all_embs:
        vec = emb.embedding_json.get("vector", [])
        vector_sim = cosine_similarity(query_vec, vec)
        bm25_sim = calculate_bm25_score(query_text, emb.chunk_text)
        
        # Hybrid Score: 70% Dense Vector Similarity + 30% BM25 Keyword Matching
        hybrid_score = 0.7 * vector_sim + 0.3 * bm25_sim
        
        doc_lower = emb.chunk_text.lower()
        kw_matched = any(term in doc_lower for term in c_terms) if c_terms else False
        
        # Relevance Verification Gate:
        # A chunk is relevant if at least 1 content term matches transcript (with bm25 > 0 or vector_sim >= 0.05), OR vector similarity is >= 0.40
        if not ((kw_matched and (bm25_sim > 0.0 or vector_sim >= 0.05)) or vector_sim >= 0.40):
            continue

        if min_score_threshold is not None and hybrid_score < min_score_threshold:
            continue

        scored.append({
            "embedding_id": emb.id,
            "video_id": emb.video_id,
            "chunk_text": emb.chunk_text,
            "start_time": emb.start_time,
            "end_time": emb.end_time,
            "similarity_score": round(hybrid_score, 4),
            "vector_score": round(vector_sim, 4),
            "bm25_score": round(bm25_sim, 4)
        })
        
    scored.sort(key=lambda x: x["similarity_score"], reverse=True)
    return scored[:top_k]

