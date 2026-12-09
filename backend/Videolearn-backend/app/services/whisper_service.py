import os
import logging
import tempfile
import yt_dlp
from typing import List, Dict, Any, Optional
from openai import AsyncOpenAI
from app.core.config import settings

logger = logging.getLogger(__name__)

async def download_youtube_audio(youtube_id: str) -> Optional[str]:
    """Downloads YouTube video audio stream using yt-dlp to a temporary audio file."""
    url = f"https://www.youtube.com/watch?v={youtube_id}"
    temp_dir = os.path.join(os.getcwd(), "temp_audio")
    os.makedirs(temp_dir, exist_ok=True)
    
    out_template = os.path.join(temp_dir, f"{youtube_id}.%(ext)s")
    
    ydl_opts = {
        'format': 'm4a/bestaudio/best',
        'outtmpl': out_template,
        'quiet': True,
        'no_warnings': True,
        'nocheckcertificate': True,
        'extractor_args': {'youtube': {'player_client': ['android', 'web']}},
        'http_headers': {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
        
        # Check if any downloaded audio file matching youtube_id exists in temp_dir (.m4a, .webm, .mp4, .mp3)
        for file in os.listdir(temp_dir):
            if file.startswith(youtube_id):
                downloaded_path = os.path.join(temp_dir, file)
                logger.info(f"Successfully downloaded native audio file for {youtube_id}: {downloaded_path}")
                return downloaded_path
                
    except Exception as e:
        logger.warning(f"yt-dlp audio download failed for {youtube_id}: {e}")
        
    return None

async def transcribe_audio_whisper(audio_file_path: str) -> List[Dict[str, Any]]:
    """Transcribes audio file using OpenAI Whisper ASR into timestamped segments."""
    if not audio_file_path or not os.path.exists(audio_file_path):
        return []

    segments = []
    try:
        if settings.OPENAI_API_KEY and len(settings.OPENAI_API_KEY.strip()) > 10:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            with open(audio_file_path, "rb") as audio_file:
                transcript_obj = await client.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio_file,
                    response_format="verbose_json",
                    timestamp_granularities=["segment"]
                )
                
            raw_segments = getattr(transcript_obj, 'segments', []) or []
            for seg in raw_segments:
                start_t = float(getattr(seg, 'start', 0.0))
                end_t = float(getattr(seg, 'end', start_t + 5.0))
                text = str(getattr(seg, 'text', '')).strip()
                if text:
                    segments.append({
                        "start_time": round(start_t, 2),
                        "end_time": round(end_t, 2),
                        "content": text,
                        "source_type": "whisper",
                        "confidence": 0.98
                    })
            if segments:
                logger.info(f"Successfully transcribed {len(segments)} segments using OpenAI Whisper ASR.")
                return segments

    except Exception as e:
        logger.warning(f"Whisper ASR API transcription failed: {e}")

    finally:
        # Cleanup temporary audio file
        try:
            if os.path.exists(audio_file_path):
                os.remove(audio_file_path)
                logger.info(f"Cleaned up temporary audio file: {audio_file_path}")
        except Exception as cleanup_err:
            logger.warning(f"Failed to delete temp audio file {audio_file_path}: {cleanup_err}")

    return segments
