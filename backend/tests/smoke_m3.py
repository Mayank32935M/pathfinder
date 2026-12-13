import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import init_db
from app.routers.auth import demo_login
from app.routers.careers import get_career_detail, get_careers, get_stream_advisor, save_career, unsave_career
from app.schemas import DemoLoginRequest
from app.routers.careers import SaveCareerRequest


def run_smoke():
    init_db()
    demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
    user = {"id": demo.user.id, "email": demo.user.email, "name": demo.user.name, "is_demo": True, "created_at": demo.user.created_at}

    res = get_careers(category="All", q=None, stream=None, user_id=demo.user.id)
    assert res["total"] == 24, f"Expected 24 careers, got {res['total']}"
    assert len(res["categories"]) == 6
    print("CAREERS_LOADED:", res["total"], "CATEGORIES:", res["categories"])

    streams = get_stream_advisor()
    assert len(streams["streams"]) == 5
    print("STREAMS_COUNT:", len(streams["streams"]))

    save_career("neuroscientist", SaveCareerRequest(note="Interesting brain imaging"), current_user=user)
    detail = get_career_detail("neuroscientist", user_id=demo.user.id)
    assert detail["career"]["is_saved"] is True
    assert len(detail["career"]["reality_check"]) >= 1
    unsave_career("neuroscientist", current_user=user)
    print("DETAIL_AND_SAVE_OK:", detail["career"]["title"])


if __name__ == "__main__":
    run_smoke()
