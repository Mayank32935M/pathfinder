import base64
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Optional
import uuid

from fastapi import HTTPException, status
from google import genai
from PIL import Image, ImageOps

from app.config import settings
from app.db import get_db
from app.services.career_kb import get_career_by_id, load_careers

SOURCES_DIR = settings.FUTUREME_DIR / "sources"
GENERATED_DIR = settings.FUTUREME_DIR / "generated"
SOURCES_DIR.mkdir(parents=True, exist_ok=True)
GENERATED_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_MIME_TYPES = {
    "image/jpeg": ("JPEG", ".jpg"),
    "image/jpg": ("JPEG", ".jpg"),
    "image/png": ("PNG", ".png"),
    "image/webp": ("WEBP", ".webp"),
}

FEATURED_PROFESSION_IDS = [
    "aerospace-engineer",
    "doctor-physician",
    "robotics-engineer",
    "corporate-litigation-lawyer",
    "architect",
    "commercial-pilot",
    "filmmaker",
    "entrepreneur-founder",
    "game-designer",
    "ai-researcher",
]


def get_futureme_professions() -> dict:
    careers = load_careers()
    by_id = {c["id"]: c for c in careers}
    featured = [by_id[cid] for cid in FEATURED_PROFESSION_IDS if cid in by_id]
    all_professions = [
        {
            "id": c["id"],
            "title": c["title"],
            "category": c["category"],
            "short_description": c["short_description"],
            "scenes": c.get("futureme_scenes", []),
            "featured": c["id"] in FEATURED_PROFESSION_IDS,
        }
        for c in careers
    ]
    return {
        "featured_ids": [c["id"] for c in featured],
        "professions": all_professions,
    }


def build_futureme_prompt(
    career: dict,
    scene_id: Optional[str] = None,
    custom_note: str = "",
) -> tuple[str, str]:
    scenes = career.get("futureme_scenes", [])
    selected_scene = None
    if scene_id:
        for s in scenes:
            if s["id"] == scene_id:
                selected_scene = s
                break
    if not selected_scene and scenes:
        selected_scene = scenes[0]

    scene_label = selected_scene["label"] if selected_scene else f"{career['title']} Workplace"
    scene_hint = (
        selected_scene["prompt_hint"]
        if selected_scene
        else f"bright modern workplace suited for a {career['title']}"
    )

    custom_clause = ""
    if custom_note.strip():
        clean_note = custom_note.strip()[:180]
        custom_clause = f" Incorporate this subtle setting detail: {clean_note}."

    prompt = (
        f"Create a realistic, inspiring editorial portrait photograph of the exact person "
        f"shown in the reference image working as a {career['title']}. "
        f"CRITICAL IDENTITY PRESERVATION: Keep the person's exact facial structure, eyes, nose, "
        f"mouth, skin tone, hair texture, and natural recognizable likeness as closely as possible, "
        f"shown as a confident young-adult professional version of themselves. "
        f"Setting and wardrobe: Place them in a {scene_hint}, wearing authentic, neat professional "
        f"attire appropriate for a {career['title']} in India or a global studio.{custom_clause} "
        f"Photography style: Natural 50mm lens portrait lighting, shallow depth of field, "
        f"warm optimistic editorial magazine quality, sharp focus on face, no text overlays, "
        f"no watermarks, no distorted limbs or extra fingers."
    )
    return prompt, scene_label


def process_and_store_source_image(raw_bytes: bytes, content_type: str) -> tuple[Path, str, str]:
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )
    if len(raw_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be 10 MB or smaller.",
        )
    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Please upload a JPEG, PNG, or WebP photo.",
        )

    try:
        img = Image.open(BytesIO(raw_bytes))
        img = ImageOps.exif_transpose(img)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        elif img.mode == "RGBA":
            bg = Image.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.split()[3])
            img = bg
        img.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read uploaded image: {exc}",
        ) from exc

    file_id = str(uuid.uuid4())
    out_path = SOURCES_DIR / f"{file_id}.jpg"
    buf = BytesIO()
    img.save(buf, format="JPEG", quality=90)
    jpeg_bytes = buf.getvalue()
    out_path.write_bytes(jpeg_bytes)

    b64 = base64.b64encode(jpeg_bytes).decode("ascii")
    return out_path, b64, "image/jpeg"


def _call_gemini_image_generation(prompt: str, source_b64: str, source_mime: str) -> tuple[bytes, str]:
    if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "FutureMe AI is not configured yet: GEMINI_API_KEY is missing in backend/.env. "
                "Add a valid Google Gemini API key on the backend to enable real image generation."
            ),
        )

    client = genai.Client(
        api_key=settings.GEMINI_API_KEY,
        http_options={"retry_options": {"attempts": 1}, "timeout": 60000},
    )
    try:
        interaction = client.interactions.create(
            model=settings.GEMINI_IMAGE_MODEL,
            input=[
                {"type": "text", "text": prompt},
                {
                    "type": "image",
                    "data": source_b64,
                    "mime_type": source_mime,
                },
            ],
            response_format={
                "type": "image",
                "mime_type": "image/jpeg",
                "aspect_ratio": "3:4",
                "image_size": "1K",
            },
        )
    except Exception as exc:
        err_str = str(exc)
        if "429" in err_str or "too_many_requests" in err_str.lower() or "rate limit" in err_str.lower():
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Gemini image generation quota/rate limit reached: {err_str}",
            ) from exc
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Gemini image generation request failed: {exc}",
        ) from exc

    output_image = getattr(interaction, "output_image", None)
    if not output_image or not getattr(output_image, "data", None):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Image generation completed without returning an image payload. Please try regenerating.",
        )

    img_bytes = base64.b64decode(output_image.data)
    out_mime = getattr(output_image, "mime_type", None) or "image/png"
    return img_bytes, out_mime


def _to_public_url(file_path: Path) -> str:
    rel = file_path.relative_to(settings.STORAGE_DIR).as_posix()
    return f"/storage/{rel}"


def _serialize_generation(row) -> dict:
    src_path = Path(row["source_image_path"])
    gen_path = Path(row["generated_image_path"])
    return {
        "id": row["id"],
        "career_id": row["career_id"],
        "profession_name": row["profession_name"],
        "setting_label": row["setting_label"],
        "prompt_used": row["prompt_used"],
        "source_image_url": _to_public_url(src_path) if src_path.exists() else "",
        "generated_image_url": _to_public_url(gen_path) if gen_path.exists() else "",
        "consent_given": bool(row["consent_given"]),
        "saved": bool(row["saved"]),
        "created_at": row["created_at"],
        "disclaimer": "Fictional AI visualization for career inspiration only — not a prediction of your future appearance.",
    }


def create_futureme_generation(
    user_id: str,
    career_id: str,
    scene_id: Optional[str],
    custom_note: str,
    consent_given: bool,
    raw_bytes: bytes,
    content_type: str,
) -> dict:
    if not consent_given:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit consent is required before processing your photograph.",
        )

    career = get_career_by_id(career_id)
    if not career:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown profession '{career_id}'.",
        )

    src_path, src_b64, src_mime = process_and_store_source_image(raw_bytes, content_type)
    prompt, scene_label = build_futureme_prompt(career, scene_id=scene_id, custom_note=custom_note)

    try:
        generated_bytes, out_mime = _call_gemini_image_generation(prompt, src_b64, src_mime)
    except Exception:
        # Avoid orphaned source files if initial generation fails
        if src_path.exists():
            src_path.unlink(missing_ok=True)
        raise

    ext = ".jpg" if "jpeg" in out_mime else ".png"
    gen_id = str(uuid.uuid4())
    gen_path = GENERATED_DIR / f"{gen_id}{ext}"
    gen_path.write_bytes(generated_bytes)
    now = datetime.now(timezone.utc).isoformat()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO futureme_generations (
                id, user_id, career_id, profession_name, setting_label,
                prompt_used, source_image_path, generated_image_path,
                consent_given, saved, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
            """,
            (
                gen_id,
                user_id,
                career["id"],
                career["title"],
                scene_label,
                prompt,
                str(src_path),
                str(gen_path),
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ?", (gen_id,)
        ).fetchone()

    return _serialize_generation(row)


def regenerate_futureme_generation(
    user_id: str,
    generation_id: str,
    career_id: Optional[str] = None,
    scene_id: Optional[str] = None,
    custom_note: str = "",
) -> dict:
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ? AND user_id = ?",
            (generation_id, user_id),
        ).fetchone()
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Previous FutureMe portrait not found.",
        )

    src_path = Path(existing["source_image_path"])
    if not src_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Original uploaded photo is no longer available. Please upload or capture a fresh photo.",
        )

    target_career_id = career_id or existing["career_id"]
    career = get_career_by_id(target_career_id)
    if not career:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Unknown profession '{target_career_id}'.",
        )

    src_b64 = base64.b64encode(src_path.read_bytes()).decode("ascii")
    prompt, scene_label = build_futureme_prompt(career, scene_id=scene_id, custom_note=custom_note)
    generated_bytes, out_mime = _call_gemini_image_generation(prompt, src_b64, "image/jpeg")

    ext = ".jpg" if "jpeg" in out_mime else ".png"
    new_id = str(uuid.uuid4())
    gen_path = GENERATED_DIR / f"{new_id}{ext}"
    gen_path.write_bytes(generated_bytes)
    now = datetime.now(timezone.utc).isoformat()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO futureme_generations (
                id, user_id, career_id, profession_name, setting_label,
                prompt_used, source_image_path, generated_image_path,
                consent_given, saved, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
            """,
            (
                new_id,
                user_id,
                career["id"],
                career["title"],
                scene_label,
                prompt,
                str(src_path),
                str(gen_path),
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ?", (new_id,)
        ).fetchone()

    return _serialize_generation(row)


def list_user_generations(user_id: str) -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM futureme_generations WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
    return [_serialize_generation(r) for r in rows]


def set_generation_saved(user_id: str, generation_id: str, saved: bool) -> dict:
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ? AND user_id = ?",
            (generation_id, user_id),
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Portrait not found.")
        conn.execute(
            "UPDATE futureme_generations SET saved = ? WHERE id = ? AND user_id = ?",
            (1 if saved else 0, generation_id, user_id),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ?", (generation_id,)
        ).fetchone()
    return _serialize_generation(row)


def delete_user_generation(user_id: str, generation_id: str) -> dict:
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM futureme_generations WHERE id = ? AND user_id = ?",
            (generation_id, user_id),
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Portrait not found.")

        src_path = Path(existing["source_image_path"])
        gen_path = Path(existing["generated_image_path"])
        conn.execute(
            "DELETE FROM futureme_generations WHERE id = ? AND user_id = ?",
            (generation_id, user_id),
        )
        remaining_src = conn.execute(
            "SELECT COUNT(*) AS cnt FROM futureme_generations WHERE source_image_path = ?",
            (existing["source_image_path"],),
        ).fetchone()["cnt"]
        conn.commit()

    if gen_path.exists():
        gen_path.unlink(missing_ok=True)
    if remaining_src == 0 and src_path.exists():
        src_path.unlink(missing_ok=True)

    return {"deleted": True, "id": generation_id}
