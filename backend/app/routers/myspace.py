import json
from fastapi import APIRouter, Depends

from app.auth import get_current_user
from app.db import get_db
from app.services.career_kb import get_career_by_id, load_careers
from app.services.careerverse_service import list_simulations_with_progress
from app.services.futureme_service import list_user_generations

router = APIRouter(prefix="/api/myspace", tags=["myspace"])


@router.get("")
def get_my_space(current_user: dict = Depends(get_current_user)) -> dict:
    user_id = current_user["id"]
    with get_db() as conn:
        profile_row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()
        saved_rows = conn.execute(
            "SELECT career_id, note, saved_at FROM saved_careers WHERE user_id = ? ORDER BY saved_at DESC",
            (user_id,),
        ).fetchall()
        history_rows = conn.execute(
            """
            SELECT career_id, MAX(visited_at) AS last_visited
            FROM exploration_history
            WHERE user_id = ?
            GROUP BY career_id
            ORDER BY last_visited DESC
            LIMIT 10
            """,
            (user_id,),
        ).fetchall()
        assess_row = conn.execute(
            "SELECT interest_profile_json FROM assessment_responses WHERE user_id = ?",
            (user_id,),
        ).fetchone()

    saved_careers = []
    saved_ids = set()
    for row in saved_rows:
        c = get_career_by_id(row["career_id"])
        if c:
            saved_ids.add(c["id"])
            saved_careers.append(
                {
                    **c,
                    "saved_note": row["note"],
                    "saved_at": row["saved_at"],
                }
            )

    recent_history = []
    visited_ids = set()
    for row in history_rows:
        c = get_career_by_id(row["career_id"])
        if c:
            visited_ids.add(c["id"])
            recent_history.append(
                {
                    "id": c["id"],
                    "title": c["title"],
                    "category": c["category"],
                    "short_description": c["short_description"],
                    "last_visited": row["last_visited"],
                }
            )

    # Suggest 3 unexplored careers to broaden horizon
    unexplored = [
        {
            "id": c["id"],
            "title": c["title"],
            "category": c["category"],
            "short_description": c["short_description"],
        }
        for c in load_careers()
        if c["id"] not in saved_ids and c["id"] not in visited_ids
    ][:3]

    interest_profile = (
        json.loads(assess_row["interest_profile_json"])
        if assess_row and assess_row["interest_profile_json"]
        else None
    )

    futureme_items = list_user_generations(user_id)
    saved_futureme = [g for g in futureme_items if g["saved"]]
    simulations = list_simulations_with_progress(user_id)
    completed_sims = [s for s in simulations if s["completed"]]

    return {
        "profile": {
            "current_class": profile_row["current_class"] if profile_row else "Class 10",
            "stream": profile_row["stream"] if profile_row else "Undecided",
            "onboarding_completed": bool(profile_row["onboarding_completed"]) if profile_row else False,
        },
        "saved_careers": saved_careers,
        "recent_history": recent_history,
        "interest_profile": interest_profile,
        "completed_simulations": completed_sims,
        "simulations_total": len(simulations),
        "futureme_portraits": saved_futureme if saved_futureme else futureme_items[:4],
        "futureme_total": len(futureme_items),
        "suggested_next": unexplored,
    }
