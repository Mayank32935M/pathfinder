import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
print("1. Importing app...", flush=True)
from app.db import init_db
from app.routers.health import health_check
from app.routers.auth import demo_login, register, login
from app.routers.profile import update_profile
from app.schemas import DemoLoginRequest, RegisterRequest, LoginRequest, StudentProfilePayload

print("2. Initializing DB...", flush=True)
init_db()
print("3. Health:", health_check(), flush=True)

demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
print("4. Demo login:", demo.user.name, demo.profile["current_class"], flush=True)

updated = update_profile(
    StudentProfilePayload(
        current_class="Class 10",
        stream="Undecided",
        subjects=["Mathematics", "Science"],
        favourite_subjects=["Mathematics"],
        hobbies=["Robotics"],
        extracurriculars=["Quiz Club"],
        discovery_intent="discover",
        onboarding_completed=True,
        parental_consent_ack=True,
    ),
    current_user={"id": demo.user.id, "email": demo.user.email, "name": demo.user.name, "is_demo": True, "created_at": demo.user.created_at},
)
print("5. Profile updated:", updated["profile"]["hobbies"], flush=True)
