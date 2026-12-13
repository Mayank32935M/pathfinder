from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.auth import decode_access_token, get_current_user
from app.db import get_db
from app.services.career_kb import (
    STREAM_ADVISOR_DATA,
    get_career_by_id,
    get_categories,
    list_careers,
    load_careers,
)

router = APIRouter(prefix="/api/careers", tags=["careers"])
optional_bearer = HTTPBearer(auto_error=False)


class SaveCareerRequest(BaseModel):
    note: str = ""


def _optional_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer),
) -> Optional[str]:
    if not credentials or not credentials.credentials:
        return None
    payload = decode_access_token(credentials.credentials)
    return payload.get("sub") if payload else None


@router.get("")
def get_careers(
    category: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    stream: Optional[str] = Query(None),
    user_id: Optional[str] = Depends(_optional_user_id),
) -> dict:
    careers = list_careers(category=category, query=q)
    if stream and stream.lower() != "all":
        careers = [
            c
            for c in careers
            if stream in c.get("stream_compatibility", {}).get("primary", [])
            or stream in c.get("stream_compatibility", {}).get("alternative", [])
        ]

    saved_ids: set[str] = set()
    if user_id:
        with get_db() as conn:
            rows = conn.execute(
                "SELECT career_id FROM saved_careers WHERE user_id = ?", (user_id,)
            ).fetchall()
            saved_ids = {r["career_id"] for r in rows}

    items = [{**c, "is_saved": c["id"] in saved_ids} for c in careers]
    return {
        "total": len(items),
        "categories": get_categories(),
        "careers": items,
    }


@router.get("/streams")
def get_stream_advisor() -> dict:
    all_careers = load_careers()
    streams = []
    for s in STREAM_ADVISOR_DATA:
        sid = s["id"]
        primary_careers = [
            {"id": c["id"], "title": c["title"], "category": c["category"]}
            for c in all_careers
            if sid in c.get("stream_compatibility", {}).get("primary", [])
        ]
        alternative_careers = [
            {"id": c["id"], "title": c["title"], "category": c["category"]}
            for c in all_careers
            if sid in c.get("stream_compatibility", {}).get("alternative", [])
        ]
        streams.append(
            {
                **s,
                "primary_careers": primary_careers,
                "alternative_careers": alternative_careers,
            }
        )
    return {
        "disclaimer": (
            "No Class 11–12 stream guarantees a specific career, and marks alone should not "
            "dictate your stream choice. Verify university-specific CUET/entrance subject rules before finalizing."
        ),
        "streams": streams,
    }


@router.get("/{career_id}")
def get_career_detail(
    career_id: str,
    user_id: Optional[str] = Depends(_optional_user_id),
) -> dict:
    career = get_career_by_id(career_id)
    if not career:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Career record not found.",
        )

    is_saved = False
    if user_id:
        now = datetime.now(timezone.utc).isoformat()
        with get_db() as conn:
            saved_row = conn.execute(
                "SELECT 1 FROM saved_careers WHERE user_id = ? AND career_id = ?",
                (user_id, career_id),
            ).fetchone()
            is_saved = bool(saved_row)
            conn.execute(
                "INSERT INTO exploration_history (user_id, career_id, visited_at) VALUES (?, ?, ?)",
                (user_id, career_id, now),
            )
            conn.commit()

    return {"career": {**career, "is_saved": is_saved}}


@router.post("/{career_id}/save")
def save_career(
    career_id: str,
    payload: SaveCareerRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    career = get_career_by_id(career_id)
    if not career:
        raise HTTPException(status_code=404, detail="Career not found.")
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO saved_careers (user_id, career_id, note, saved_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id, career_id) DO UPDATE SET
                note = excluded.note,
                saved_at = excluded.saved_at
            """,
            (current_user["id"], career_id, payload.note.strip(), now),
        )
        conn.commit()
    return {"saved": True, "career_id": career_id}


@router.delete("/{career_id}/save")
def unsave_career(
    career_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict:
    with get_db() as conn:
        conn.execute(
            "DELETE FROM saved_careers WHERE user_id = ? AND career_id = ?",
            (current_user["id"], career_id),
        )
        conn.commit()
    return {"saved": False, "career_id": career_id}
