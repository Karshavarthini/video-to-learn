import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

# Explicitly load .env with override=True so local project keys supersede any stale OS environment variables
load_dotenv(".env", override=True)

class Settings(BaseSettings):
    PROJECT_NAME: str = "Youtubetolearn"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/videoatlas"
    
    # AWS Bedrock Mantle / LLM Settings
    BEDROCK_API_URL: str = "https://bedrock-mantle.ap-south-1.api.aws/v1/chat/completions"
    BEDROCK_API_KEY: str = ""
    BEDROCK_MODEL: str = "qwen.qwen3-coder-next"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_DEFAULT_REGION: str = "ap-south-1"

    # Groq API / LLM Settings
    LLM_PROVIDER: str = "groq" # groq, bedrock, openai
    GROQ_API_KEY: str = ""
    GROQ_API_URL: str = "https://api.groq.com/openai/v1/chat/completions"
    GROQ_MODEL: str = "openai/gpt-oss-120b"

    OPENAI_API_KEY: str = ""
    TRANSCRIPTION_STRATEGY: str = "WHISPER_FIRST" # WHISPER_FIRST, WHISPER_ONLY, CAPTIONS_FIRST
    ENVIRONMENT: str = "development"
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173", "http://localhost:5174"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
