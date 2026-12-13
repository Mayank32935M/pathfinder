import sys
from pathlib import Path

from fastapi import HTTPException
from PIL import Image
import io

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings
from app.db import init_db
from app.routers.auth import demo_login, get_me, login, register
from app.routers.careers import SaveCareerRequest, get_career_detail, get_careers, get_stream_advisor, save_career, unsave_career
from app.routers.discovery import AssessmentSubmitRequest, ChatTurnRequest, discovery_chat, discovery_state, submit_assessment
from app.routers.health import health_check
from app.routers.myspace import get_my_space
from app.routers.profile import update_profile
from app.schemas import DemoLoginRequest, LoginRequest, RegisterRequest, StudentProfilePayload
from app.services.futureme_service import create_futureme_generation, get_futureme_professions


def run_e2e():
    init_db()
    h = health_check()
    assert h["status"] == "ok"

    # 1. Demo login + profile update
    demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
    user = {"id": demo.user.id, "email": demo.user.email, "name": demo.user.name, "is_demo": True, "created_at": demo.user.created_at}
    me = get_me(current_user=user)
    assert me["user"]["name"] == "Aarav Sharma"

    update_profile(
        StudentProfilePayload(
            current_class="Class 10",
            stream="Undecided",
            subjects=["Mathematics", "Science", "English"],
            favourite_subjects=["Science", "Mathematics"],
            hobbies=["Coding / Building apps", "Solving puzzles & logic"],
            extracurriculars=["Robotics Society"],
            discovery_intent="discover",
            onboarding_completed=True,
            parental_consent_ack=True,
        ),
        current_user=user,
    )

    # 2. Careers + Stream Advisor + Save
    careers = get_careers(category=None, q=None, stream=None, user_id=user["id"])
    assert careers["total"] == 24
    streams = get_stream_advisor()
    assert len(streams["streams"]) == 5

    save_career("aerospace-engineer", SaveCareerRequest(note="Love CFD & spacecraft"), current_user=user)
    detail = get_career_detail("aerospace-engineer", user_id=user["id"])
    assert detail["career"]["is_saved"] is True

    # 3. Conversational Discovery + Structured Assessment
    discovery_state(current_user=user)
    discovery_chat(ChatTurnRequest(message="I enjoy robotics and physics simulations."), current_user=user)
    discovery_chat(ChatTurnRequest(skip=True), current_user=user)
    assess = submit_assessment(
        AssessmentSubmitRequest(
            answers={
                "q_weekend": "robot",
                "q_work_pref": "prototype",
                "q_problem_solving": "material",
                "q_learning": "tinker",
                "q_motivation": "discover",
                "q_environment": "lab",
            }
        ),
        current_user=user,
    )
    assert len(assess["recommendations"]) == 6

    # 4. My Space aggregation
    myspace = get_my_space(current_user=user)
    assert any(c["id"] == "aerospace-engineer" for c in myspace["saved_careers"])
    assert len(myspace["recent_history"]) >= 1
    assert myspace["interest_profile"] is not None

    # 5. FutureMe real API check (never mocked)
    profs = get_futureme_professions()
    assert len(profs["professions"]) == 24
    if not h["gemini_configured"]:
        img = Image.new("RGB", (64, 64), color=(100, 120, 140))
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        try:
            create_futureme_generation(
                user_id=user["id"],
                career_id="aerospace-engineer",
                scene_id="mission_control",
                custom_note="",
                consent_given=True,
                raw_bytes=buf.getvalue(),
                content_type="image/png",
            )
            raise AssertionError("Expected 503 when GEMINI_API_KEY is unset")
        except HTTPException as exc:
            assert exc.status_code == 503
            print("FUTUREME_HONEST_503_VERIFIED:", exc.detail[:70] + "...")

    unsave_career("aerospace-engineer", current_user=user)
    print("E2E_BACKEND_ALL_PASSED")


if __name__ == "__main__":
    run_e2e()
