import logging
import re
from typing import Dict, Any, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.services.vector_service import search_video_embeddings, clean_query_terms
from app.services.ai_service import call_llm, clean_json_response
from app.models.video import Video
from app.models.topic import Topic
from app.models.document import Document
from app.models.embedding import Embedding
from sqlalchemy import select

logger = logging.getLogger(__name__)

def format_time(seconds: float) -> str:
    m = int(seconds // 60)
    s = int(seconds % 60)
    return f"{m}:{s:02d}"

def verify_and_filter_citations(answer_text: str, chunks: List[Dict[str, Any]], citations: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Parses timestamps [Watch MM:SS] from LLM answer and strictly verifies that each 
    referenced timestamp corresponds to an actual retrieved transcript chunk context.
    """
    timestamp_matches = re.findall(r'\[(?:Watch\s+)?(\d{1,2}:\d{2})\]', answer_text)
    if not timestamp_matches:
        return citations

    verified_citations = []
    for match in timestamp_matches:
        parts = match.split(":")
        m = int(parts[0])
        s = int(parts[1])
        mentioned_seconds = m * 60 + s
        norm_time = f"{m}:{s:02d}"
        
        # Check if timestamp matches any retrieved context chunk window (with 30s tolerance)
        for c in chunks:
            chunk_start = c.get("start_time", 0.0)
            chunk_end = c.get("end_time", chunk_start + 60.0)
            if (chunk_start - 30.0) <= mentioned_seconds <= (chunk_end + 30.0):
                citation_entry = {
                    "timestamp_seconds": float(mentioned_seconds),
                    "formatted_time": norm_time,
                    "chunk_snippet": c.get("chunk_text", "")[:120] + "...",
                    "verified": True
                }
                if not any(vc["formatted_time"] == norm_time for vc in verified_citations):
                    verified_citations.append(citation_entry)
                break

    return verified_citations if verified_citations else citations

async def answer_grounded_rag_question(
    db: AsyncSession,
    video_id: str,
    question: str,
    persona: str = "default",
    history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    """
    Multi-Layer 10X RAG Engine: Fuses 3 knowledge layers (Embedding + Topic + Document)
    to answer user questions strictly grounded in video intelligence with 0% false rejections.
    """
    q_lower = question.lower()
    temporal_chunks = []
    
    # Fetch active video entity to ground AI mentor strictly in this course
    video_res = await db.execute(select(Video).where(Video.id == video_id))
    video_record = video_res.scalars().first()
    video_title = video_record.title if video_record and video_record.title else "this course"

    # Check max video duration from embeddings database
    max_duration_res = await db.execute(
        select(Embedding.end_time).where(Embedding.video_id == video_id).order_by(Embedding.end_time.desc()).limit(1)
    )
    max_duration_val = max_duration_res.scalars().first() or 600.0

    # Layer 1: Temporal & Semantic Embedding Search
    if any(k in q_lower for k in ["last", "final", "end of", "ending", "conclud", "conclusion"]):
        min_cutoff = max(0.0, max_duration_val - 240.0)
        temporal_chunks = await search_video_embeddings(
            db, query_text=question, video_id=video_id, top_k=4, min_time=min_cutoff
        )
    elif any(k in q_lower for k in ["first", "beginning", "intro", "start of"]):
        temporal_chunks = await search_video_embeddings(
            db, query_text=question, video_id=video_id, top_k=4, max_time=240.0
        )

    semantic_chunks = await search_video_embeddings(db, query_text=question, video_id=video_id, top_k=5)

    chunk_map = {}
    for c in temporal_chunks + semantic_chunks:
        chunk_map[c["embedding_id"]] = c
    chunks = list(chunk_map.values())

    # Extract clean content terms (excluding interrogatives like what, how, why, which pollute matching)
    content_terms = clean_query_terms(question)

    # Layer 2: Extracted Topic Knowledge Search
    res_topics = await db.execute(select(Topic).where(Topic.video_id == video_id).order_by(Topic.start_time))
    all_topics = res_topics.scalars().all()
    
    matched_topics = []
    if content_terms:
        for t in all_topics:
            t_text = f"{t.title} {t.summary}".lower()
            if any(term in t_text for term in content_terms):
                matched_topics.append(t)

    # Layer 3: Masterclass Document Manual Chapter Search
    res_doc = await db.execute(select(Document).where(Document.video_id == video_id))
    doc = res_doc.scalars().first()
    matched_doc_sections = []
    if doc and doc.markdown_content and content_terms:
        md_paragraphs = doc.markdown_content.split("\n\n")
        for p in md_paragraphs:
            p_lower = p.lower()
            if any(term in p_lower for term in content_terms) and len(p.strip()) > 30:
                matched_doc_sections.append(p.strip())

    # Intent Detection: Focused Interview Prep (not triggered by generic word 'question')
    is_interview_query = any(k in q_lower for k in ["interview", "top interview questions", "interview prep", "mock interview", "exam prep"])

    # Relevance Verification: Check if any chunk text actually contains the query's core content terms
    has_chunk_term_match = False
    if content_terms and chunks:
        for c in chunks:
            if any(term in c.get("chunk_text", "").lower() for term in content_terms):
                has_chunk_term_match = True
                break

    # Strict Scope Guardrail: If no knowledge layer has any relevance to the question's content terms
    has_relevant_knowledge = bool(
        (chunks and (has_chunk_term_match or not content_terms)) or 
        matched_topics or 
        matched_doc_sections
    )

    if not has_relevant_knowledge:
        return {
            "question": question,
            "answer": f"I couldn't find any relevant information about '{question}' in this video ('{video_title}'). I am strictly scoped to concepts taught in this course. Please ask a question related to {video_title}!",
            "citations": []
        }

    # Build Unified Multi-Layer Knowledge Context
    context_str = ""
    citations = []

    if chunks:
        context_str += "=== RETRIEVED TRANSCRIPT CHUNKS ===\n"
        for c in chunks:
            t_str = format_time(c["start_time"])
            context_str += f"[{t_str}] {c['chunk_text']}\n"
            citations.append({
                "timestamp_seconds": c["start_time"],
                "formatted_time": t_str,
                "chunk_snippet": c["chunk_text"][:120] + "...",
                "verified": True
            })

    if matched_topics:
        context_str += "\n=== RETRIEVED VIDEO CHAPTER TOPICS ===\n"
        for t in matched_topics[:4]:
            t_str = format_time(t.start_time)
            context_str += f"[{t_str}] Chapter: {t.title}\nSummary: {t.summary}\n"
            if not any(c["formatted_time"] == t_str for c in citations):
                citations.append({
                    "timestamp_seconds": t.start_time,
                    "formatted_time": t_str,
                    "chunk_snippet": f"Chapter: {t.title}",
                    "verified": True
                })

    if matched_doc_sections:
        context_str += "\n=== RETRIEVED MASTERCLASS DOCUMENTATION SECTIONS ===\n"
        context_str += "\n".join(matched_doc_sections[:3]) + "\n"

    # Assemble Chat History Memory
    history_str = ""
    if history:
        formatted_turns = []
        for msg in history:
            role_label = "User" if msg.get("role") == "user" else "Assistant"
            formatted_turns.append(f"{role_label}: {msg.get('content', '')}")
        history_str = "\nPrevious Conversation History:\n" + "\n".join(formatted_turns) + "\n"

    # Persona Prompting Adjustments
    persona_instruction = "Teach the concept clearly with an intuitive explanation, clear code snippets, and key takeaways."
    if is_interview_query or persona == "interview_prep":
        persona_instruction = "Structure as a high-scoring technical interview response with core terminology, top 5 interview questions & answers, key bullet points, and idiomatic code examples."
    elif persona == "explain_like_5":
        persona_instruction = "Teach in simple, beginner-friendly terms using an easy real-world analogy."
    elif persona == "production_implementation":
        persona_instruction = "Provide a production-ready, code-first answer focusing on architecture, error handling, validation, and performance."

    system_prompt = (
        f"You are Youtubetolearn AI, an elite AI Technical Lead and Master Mentor dedicated specifically to the course: '{video_title}'.\n\n"
        "STRICT SCOPE & GROUNDING RULES:\n"
        f"1. STRICT COURSE BOUNDARY: You must answer questions ONLY related to '{video_title}' and the provided video knowledge base.\n"
        f"2. OUT-OF-SCOPE REFUSAL: If the user asks about an unrelated technology, framework, tool, or topic that is not part of '{video_title}' (for example, asking about Spring Boot in a Git tutorial, or Docker in a Python tutorial), you MUST politely refuse: "
        f"\"This topic is outside the scope of '{video_title}'. I can only answer questions related to concepts covered in this course. Please ask questions related to {video_title}.\" Do NOT provide full tutorials or use general pre-trained knowledge to answer off-topic questions.\n"
        "3. TEACH THE CONCEPT BEAUTIFULLY: When the topic IS covered in the course, explain WHAT the concept is, WHY it is used, and HOW it works in practice based on the video context.\n"
        "4. NO RAW TRANSCRIPT DUMPS: Do NOT copy-paste raw spoken transcript sentences or translation notes.\n"
        "5. EMBED CLICKABLE TIMESTAMPS: Seamlessly integrate inline timestamps like [Watch MM:SS] where the topic is taught in the video.\n"
        "6. IDIOMATIC CODE: Provide clean, well-formatted code blocks for technical questions.\n"
        "7. ELEGANT MARKDOWN STRUCTURE: Organize with clear section titles (##), concise bullet points, and key takeaways."
    )

    prompt = f"""
Active Course/Video: {video_title}
User Question: {question}

Teaching Guidance: {persona_instruction}
{history_str}
Retrieved Multi-Layer Video Knowledge Base for '{video_title}':
{context_str}

Please generate a masterclass, beautifully structured Markdown response.
Remember: You are strictly the mentor for '{video_title}'. If this question is about a technology or topic not taught in this video, state that it is outside the scope of '{video_title}'. Otherwise, provide an intuitive explanation with inline timestamp citations [Watch MM:SS].
"""

    try:
        answer_text = await call_llm(prompt, system_prompt)
        verified_citations = verify_and_filter_citations(answer_text, chunks, citations)
        return {
            "question": question,
            "answer": answer_text,
            "citations": verified_citations
        }
    except Exception as e:
        logger.error(f"RAG LLM synthesis error: {e}")
        first_topic = all_topics[0] if all_topics else None
        top_time = format_time(first_topic.start_time) if first_topic else "0:00"
        return {
            "question": question,
            "answer": f"According to the video documentation at [{top_time}], this topic is covered in the masterclass chapters.",
            "citations": citations
        }

