from datetime import datetime, timezone
import json

from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.db import get_db
from app.routers.auth import _serialize_profile
from app.schemas import StudentProfilePayload

router = APIRouter(prefix="/api/profile", tags=["profile"])


def _derive_stage(current_class: str) -> str:
    if current_class in ("Class 9", "Class 10"):
        return "Secondary (Classes 9-10)"
    return "Senior Secondary (Classes 11-12)"


@router.get("")
def get_profile(current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?",
            (current_user["id"],),
        ).fetchone()
    return {"profile": _serialize_profile(row)}


@router.put("")
def update_profile(
    payload: StudentProfilePayload,
    current_user: dict = Depends(get_current_user),
) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    stage = payload.educational_stage.strip() or _derive_stage(payload.current_class)
    stream = payload.stream
    if payload.current_class in ("Class 9", "Class 10") and not stream:
        stream = "Undecided"

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO student_profiles (
                user_id, current_class, educational_stage, stream,
                subjects_json, favourite_subjects_json, least_favourite_subjects_json,
                hobbies_json, extracurriculars_json, existing_ambitions,
                discovery_intent, onboarding_completed, parental_consent_ack, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                current_class = excluded.current_class,
                educational_stage = excluded.educational_stage,
                stream = excluded.stream,
                subjects_json = excluded.subjects_json,
                favourite_subjects_json = excluded.favourite_subjects_json,
                least_favourite_subjects_json = excluded.least_favourite_subjects_json,
                hobbies_json = excluded.hobbies_json,
                extracurriculars_json = excluded.extracurriculars_json,
                existing_ambitions = excluded.existing_ambitions,
                discovery_intent = excluded.discovery_intent,
                onboarding_completed = excluded.onboarding_completed,
                parental_consent_ack = excluded.parental_consent_ack,
                updated_at = excluded.updated_at
            """,
            (
                current_user["id"],
                payload.current_class,
                stage,
                stream,
                json.dumps(payload.subjects),
                json.dumps(payload.favourite_subjects),
                json.dumps(payload.least_favourite_subjects),
                json.dumps(payload.hobbies),
                json.dumps(payload.extracurriculars),
                payload.existing_ambitions.strip(),
                payload.discovery_intent,
                1 if payload.onboarding_completed else 0,
                1 if payload.parental_consent_ack else 0,
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?",
            (current_user["id"],),
        ).fetchone()

    return {"profile": _serialize_profile(row)}
