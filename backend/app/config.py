"""Application configuration loaded from environment variables."""
from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")


class Settings:
    """Central settings for the StudySync API."""

    def __init__(self) -> None:
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
        self.gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"

        db_env = os.getenv("DATABASE_PATH", "data/studysync.db").strip() or "data/studysync.db"
        db_path = Path(db_env)
        self.database_path: Path = db_path if db_path.is_absolute() else (BACKEND_DIR / db_path)

        self.max_upload_mb: int = max(1, int(os.getenv("MAX_UPLOAD_MB", "15")))
        self.max_upload_bytes: int = self.max_upload_mb * 1024 * 1024
        self.min_extracted_chars: int = max(50, int(os.getenv("MIN_EXTRACTED_CHARS", "200")))
        self.max_llm_chars: int = max(2000, int(os.getenv("MAX_LLM_CHARS", "40000")))

        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
        )
        self.cors_origins: list[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]
        self.sample_docs_dir: Path = PROJECT_ROOT / "sample_docs"

    @property
    def ai_mode(self) -> str:
        return "gemini" if self.gemini_api_key else "local"


settings = Settings()
