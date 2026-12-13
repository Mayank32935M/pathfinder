import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import init_db
from app.routers.auth import demo_login
from app.routers.discovery import discovery_chat, discovery_state, get_recommendations, submit_assessment
from app.schemas import DemoLoginRequest
from app.routers.discovery import AssessmentSubmitRequest, ChatTurnRequest


def run_smoke():
    init_db()
    demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
    user = {"id": demo.user.id, "email": demo.user.email, "name": demo.user.name, "is_demo": True, "created_at": demo.user.created_at}

    st = discovery_state(current_user=user)
    assert len(st["questions"]) == 6
    print("DISCOVERY_STATE_QUESTIONS:", len(st["questions"]), "MODE:", st["ai_mode"])

    c1 = discovery_chat(ChatTurnRequest(message="I like robotics, coding in Python, and building visual prototypes."), current_user=user)
    assert len(c1["messages"]) >= 3
    c2 = discovery_chat(ChatTurnRequest(skip=True), current_user=user)
    assert any(m.get("skipped") for m in c2["messages"])
    print("CHAT_TURNS:", len(c2["messages"]), "DISCOVERED:", c2["discovered_interests"])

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
    recs = assess["recommendations"]
    assert len(recs) == 6
    cats = {r["category"] for r in recs}
    assert len(cats) >= 2, f"Expected diverse categories, got {cats}"
    print("RECOMMENDATIONS:", [r["title"] for r in recs])
    print("DIVERSE_CATEGORIES:", sorted(cats))


if __name__ == "__main__":
    run_smoke()
