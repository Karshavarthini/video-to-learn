import logging
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()

# Async Engine Creation
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
    pool_pre_ping=True
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False
)

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        finally:
            await session.close()

from sqlalchemy import text

async def init_db():
    """Initializes tables in database and applies lightweight schema migrations."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        queries = [
            "ALTER TABLE videos ADD COLUMN content_type VARCHAR(64) DEFAULT 'Technical Tutorial'",
            "ALTER TABLE videos ADD COLUMN processing_stage VARCHAR(64) DEFAULT 'METADATA_FETCH'",
            "ALTER TABLE videos ADD COLUMN processing_progress INTEGER DEFAULT 10",
            "ALTER TABLE documents ADD COLUMN content_type VARCHAR(64) DEFAULT 'Technical Tutorial'"
        ]

        for q in queries:
            try:
                async with engine.begin() as conn:
                    await conn.execute(text(q))
            except Exception:
                pass

        logger.info("Database tables initialized successfully.")
    except Exception as e:
        logger.warning(f"Database initialization warning: {e}")



