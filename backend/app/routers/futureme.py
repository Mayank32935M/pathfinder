from typing import Optional
from fastapi import APIRouter, Depends, File, Form, UploadFile
from pydantic import BaseModel

from app.auth import get_current_user
from app.services.career_kb import get_career_by_id
from app.services.futureme_service import (
    build_futureme_prompt,
    create_futureme_generation,
    delete_user_generation,
    get_futureme_professions,
    list_user_generations,
    regenerate_futureme_generation,
    set_generation_saved,
)

router = APIRouter(prefix="/api/futureme", tags=["futureme"])


class RegenerateRequest(BaseModel):
    career_id: Optional[str] = None
    scene_id: Optional[str] = None
    custom_note: str = ""


class SavePortraitRequest(BaseModel):
    saved: bool = True


@router.get("/professions")
def list_professions() -> dict:
    return get_futureme_professions()


@router.get("/prompt-preview")
def preview_prompt(
    career_id: str,
    scene_id: Optional[str] = None,
    custom_note: str = "",
) -> dict:
    career = get_career_by_id(career_id)
    if not career:
        return {"prompt": "", "scene_label": ""}
    prompt, scene_label = build_futureme_prompt(career, scene_id=scene_id, custom_note=custom_note)
    return {"prompt": prompt, "scene_label": scene_label}


@router.get("")
def list_generations(current_user: dict = Depends(get_current_user)) -> dict:
    return {"generations": list_user_generations(current_user["id"])}


@router.post("/generate")
async def generate_portrait(
    image: UploadFile = File(...),
    career_id: str = Form(...),
    scene_id: Optional[str] = Form(None),
    custom_note: str = Form(""),
    consent_given: bool = Form(False),
    current_user: dict = Depends(get_current_user),
) -> dict:
    raw_bytes = await image.read()
    generation = create_futureme_generation(
        user_id=current_user["id"],
        career_id=career_id,
        scene_id=scene_id,
        custom_note=custom_note,
        consent_given=consent_given,
        raw_bytes=raw_bytes,
        content_type=image.content_type or "image/jpeg",
    )
    return {"generation": generation}


@router.post("/{generation_id}/regenerate")
def regenerate_portrait(
    generation_id: str,
    payload: RegenerateRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    generation = regenerate_futureme_generation(
        user_id=current_user["id"],
        generation_id=generation_id,
        career_id=payload.career_id,
        scene_id=payload.scene_id,
        custom_note=payload.custom_note,
    )
    return {"generation": generation}


@router.post("/{generation_id}/save")
def save_portrait(
    generation_id: str,
    payload: SavePortraitRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    generation = set_generation_saved(current_user["id"], generation_id, payload.saved)
    return {"generation": generation}


@router.delete("/{generation_id}")
def delete_portrait(
    generation_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict:
    return delete_user_generation(current_user["id"], generation_id)
