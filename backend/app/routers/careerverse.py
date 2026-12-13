from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from app.auth import decode_access_token, get_current_user
from app.services.careerverse_service import (
    get_career_dna,
    get_constellation_data,
    get_simulation_by_id,
    list_simulations_with_progress,
    save_simulation_progress,
)

router = APIRouter(tags=["careerverse"])
optional_bearer = HTTPBearer(auto_error=False)


def _optional_user_id(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer),
) -> Optional[str]:
    if not credentials or not credentials.credentials:
        return None
    payload = decode_access_token(credentials.credentials)
    return payload.get("sub") if payload else None


class SimulationProgressRequest(BaseModel):
    choices: dict[str, str] = Field(default_factory=dict)
    completed: bool = False


@router.get("/api/careerverse/simulations")
def list_simulations(user_id: Optional[str] = Depends(_optional_user_id)) -> dict:
    return {"simulations": list_simulations_with_progress(user_id)}


@router.get("/api/careerverse/simulations/{sim_id}")
def get_simulation(sim_id: str) -> dict:
    sim = get_simulation_by_id(sim_id)
    if not sim:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Simulation not found.",
        )
    return {"simulation": sim}


@router.post("/api/careerverse/simulations/{sim_id}/progress")
def update_simulation_progress(
    sim_id: str,
    payload: SimulationProgressRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    return {
        "progress": save_simulation_progress(
            user_id=current_user["id"],
            sim_id=sim_id,
            choices=payload.choices,
            completed=payload.completed,
        )
    }


@router.get("/api/career-dna")
def read_career_dna(user_id: Optional[str] = Depends(_optional_user_id)) -> dict:
    return get_career_dna(user_id)


@router.get("/api/constellation")
def read_constellation() -> dict:
    return get_constellation_data()
