from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.auth import get_current_user
from app.services.discovery_engine import (
    compute_interest_profile,
    generate_career_recommendations,
    get_discovery_state,
    process_chat_turn,
    reset_discovery_session,
)

router = APIRouter(prefix="/api/discovery", tags=["discovery"])


class ChatTurnRequest(BaseModel):
    message: str = Field(default="", max_length=1000)
    skip: bool = False


class AssessmentSubmitRequest(BaseModel):
    answers: dict[str, str] = Field(default_factory=dict)


@router.get("/state")
def discovery_state(current_user: dict = Depends(get_current_user)) -> dict:
    return get_discovery_state(current_user["id"])


@router.post("/reset")
def discovery_reset(current_user: dict = Depends(get_current_user)) -> dict:
    return reset_discovery_session(current_user["id"])


@router.post("/chat")
def discovery_chat(
    payload: ChatTurnRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    return process_chat_turn(
        user_id=current_user["id"],
        user_message=payload.message,
        skip=payload.skip,
    )


@router.post("/assessment")
def submit_assessment(
    payload: AssessmentSubmitRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    interest_profile = compute_interest_profile(current_user["id"], payload.answers)
    recs = generate_career_recommendations(current_user["id"])
    return {
        "interest_profile": interest_profile,
        "recommendations": recs["recommendations"],
        "narrative_summary": recs["narrative_summary"],
    }


@router.get("/recommendations")
def get_recommendations(current_user: dict = Depends(get_current_user)) -> dict:
    return generate_career_recommendations(current_user["id"])
