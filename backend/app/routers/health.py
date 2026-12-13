from fastapi import APIRouter

from app.config import settings

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.VERSION,
        "gemini_configured": bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here"),
        "models": {
            "text": settings.GEMINI_TEXT_MODEL,
            "fast": settings.GEMINI_FAST_MODEL,
            "image": settings.GEMINI_IMAGE_MODEL,
        },
    }
