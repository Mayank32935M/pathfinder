from pathlib import Path
import os
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

IS_VERCEL = bool(os.getenv("VERCEL"))
DEFAULT_RUNTIME_DIR = Path("/tmp/pathfinder") if IS_VERCEL else BASE_DIR


class Settings:
    APP_NAME: str = "PATHFINDER API"
    VERSION: str = "0.1.0"
    DB_PATH: Path = Path(os.getenv("PATHFINDER_DB_PATH", str(DEFAULT_RUNTIME_DIR / "pathfinder.db")))
    STORAGE_DIR: Path = Path(os.getenv("PATHFINDER_STORAGE_DIR", str(DEFAULT_RUNTIME_DIR / "storage")))
    FUTUREME_DIR: Path = STORAGE_DIR / "futureme"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_TEXT_MODEL: str = os.getenv("GEMINI_TEXT_MODEL", "gemini-3.8-flash").strip()
    GEMINI_FAST_MODEL: str = os.getenv("GEMINI_FAST_MODEL", "gemini-3.5-flash-lite").strip()
    GEMINI_IMAGE_MODEL: str = os.getenv("GEMINI_IMAGE_MODEL", "gemini-3.1-flash-image").strip()
    AUTH_SECRET: str = os.getenv("AUTH_SECRET", "pathfinder-local-dev-secret-change-me").strip()
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
        ).split(",")
        if origin.strip()
    ]


settings = Settings()
settings.FUTUREME_DIR.mkdir(parents=True, exist_ok=True)
