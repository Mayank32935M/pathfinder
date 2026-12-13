from datetime import datetime, timezone
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.db import get_db
from app.schemas import AuthResponse, DemoLoginRequest, LoginRequest, RegisterRequest, UserResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _serialize_profile(row) -> dict:
    if not row:
        return {}
    return {
        "user_id": row["user_id"],
        "current_class": row["current_class"],
        "educational_stage": row["educational_stage"],
        "stream": row["stream"],
        "subjects": json.loads(row["subjects_json"]),
        "favourite_subjects": json.loads(row["favourite_subjects_json"]),
        "least_favourite_subjects": json.loads(row["least_favourite_subjects_json"]),
        "hobbies": json.loads(row["hobbies_json"]),
        "extracurriculars": json.loads(row["extracurriculars_json"]),
        "existing_ambitions": row["existing_ambitions"],
        "discovery_intent": row["discovery_intent"],
        "onboarding_completed": bool(row["onboarding_completed"]),
        "parental_consent_ack": bool(row["parental_consent_ack"]),
        "updated_at": row["updated_at"],
    }


DEMO_PERSONAS = {
    "class10_undecided": {
        "name": "Aarav Sharma",
        "email": "aarav.demo@pathfinder.in",
        "current_class": "Class 10",
        "educational_stage": "Secondary (Classes 9-10)",
        "stream": "Undecided",
        "subjects": ["Mathematics", "Science", "Social Science", "English", "Computer Applications"],
        "favourite_subjects": ["Science", "Mathematics"],
        "least_favourite_subjects": ["History"],
        "hobbies": ["Solving puzzles", "Sketching", "Tinkering with electronics"],
        "extracurriculars": ["Science Club", "School Quiz Team"],
        "existing_ambitions": "",
        "discovery_intent": "discover",
    },
    "class11_ambitious": {
        "name": "Diya Nair",
        "email": "diya.demo@pathfinder.in",
        "current_class": "Class 11",
        "educational_stage": "Senior Secondary (Classes 11-12)",
        "stream": "Science (PCM)",
        "subjects": ["Physics", "Chemistry", "Mathematics", "Computer Science", "English"],
        "favourite_subjects": ["Physics", "Mathematics"],
        "least_favourite_subjects": ["Chemistry"],
        "hobbies": ["Building model rockets", "Astronomy", "Coding in Python"],
        "extracurriculars": ["Robotics Society"],
        "existing_ambitions": "Aerospace Engineer",
        "discovery_intent": "specific_career",
    },
    "class12_commerce": {
        "name": "Rohan Mehta",
        "email": "rohan.demo@pathfinder.in",
        "current_class": "Class 12",
        "educational_stage": "Senior Secondary (Classes 11-12)",
        "stream": "Commerce",
        "subjects": ["Accountancy", "Economics", "Business Studies", "Applied Mathematics", "English"],
        "favourite_subjects": ["Economics", "Applied Mathematics"],
        "least_favourite_subjects": ["Accountancy"],
        "hobbies": ["Stock market simulations", "Building spreadsheets", "Tech podcasts"],
        "extracurriculars": ["Economics Olympiad", "Debate Club"],
        "existing_ambitions": "Considering CA, but curious about tech & finance",
        "discovery_intent": "multiple_interests",
    },
    "class9_explorative": {
        "name": "Meera Iyer",
        "email": "meera.demo@pathfinder.in",
        "current_class": "Class 9",
        "educational_stage": "Secondary (Classes 9-10)",
        "stream": "Undecided",
        "subjects": ["Science", "Mathematics", "Social Science", "English", "Visual Arts"],
        "favourite_subjects": ["Biology", "Visual Arts"],
        "least_favourite_subjects": [],
        "hobbies": ["Digital illustration", "Short filmmaking", "Nature photography"],
        "extracurriculars": ["Art Club", "Environmental Watch"],
        "existing_ambitions": "",
        "discovery_intent": "multiple_interests",
    },
}


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest) -> AuthResponse:
    email = payload.email.strip().lower()
    now = _now_iso()
    user_id = str(uuid.uuid4())
    pw_hash = hash_password(payload.password)

    with get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists. Try signing in instead.",
            )
        conn.execute(
            "INSERT INTO users (id, email, name, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 0, ?)",
            (user_id, email, payload.name.strip(), pw_hash, now),
        )
        conn.execute(
            """
            INSERT INTO student_profiles (
                user_id, current_class, educational_stage, stream,
                subjects_json, favourite_subjects_json, least_favourite_subjects_json,
                hobbies_json, extracurriculars_json, existing_ambitions,
                discovery_intent, onboarding_completed, parental_consent_ack, updated_at
            ) VALUES (?, 'Class 10', 'Secondary (Classes 9-10)', 'Undecided', '[]', '[]', '[]', '[]', '[]', '', 'discover', 0, ?, ?)
            """,
            (user_id, 1 if payload.parental_consent_ack else 0, now),
        )
        conn.commit()
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        profile_row = conn.execute("SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)).fetchone()

    token = create_access_token(user_id, email)
    return AuthResponse(
        access_token=token,
        user=UserResponse(
            id=user_row["id"],
            email=user_row["email"],
            name=user_row["name"],
            is_demo=bool(user_row["is_demo"]),
            created_at=user_row["created_at"],
        ),
        profile=_serialize_profile(profile_row),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    email = payload.email.strip().lower()
    with get_db() as conn:
        user_row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user_row or not verify_password(payload.password, user_row["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        profile_row = conn.execute("SELECT * FROM student_profiles WHERE user_id = ?", (user_row["id"],)).fetchone()

    token = create_access_token(user_row["id"], user_row["email"])
    return AuthResponse(
        access_token=token,
        user=UserResponse(
            id=user_row["id"],
            email=user_row["email"],
            name=user_row["name"],
            is_demo=bool(user_row["is_demo"]),
            created_at=user_row["created_at"],
        ),
        profile=_serialize_profile(profile_row),
    )


@router.post("/demo", response_model=AuthResponse)
def demo_login(payload: DemoLoginRequest) -> AuthResponse:
    persona = DEMO_PERSONAS[payload.persona]
    now = _now_iso()
    email = persona["email"]

    with get_db() as conn:
        user_row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user_row:
            user_id = str(uuid.uuid4())
            conn.execute(
                "INSERT INTO users (id, email, name, password_hash, is_demo, created_at) VALUES (?, ?, ?, ?, 1, ?)",
                (user_id, email, persona["name"], hash_password("demo-student-pass"), now),
            )
            conn.execute(
                """
                INSERT INTO student_profiles (
                    user_id, current_class, educational_stage, stream,
                    subjects_json, favourite_subjects_json, least_favourite_subjects_json,
                    hobbies_json, extracurriculars_json, existing_ambitions,
                    discovery_intent, onboarding_completed, parental_consent_ack, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
                """,
                (
                    user_id,
                    persona["current_class"],
                    persona["educational_stage"],
                    persona["stream"],
                    json.dumps(persona["subjects"]),
                    json.dumps(persona["favourite_subjects"]),
                    json.dumps(persona["least_favourite_subjects"]),
                    json.dumps(persona["hobbies"]),
                    json.dumps(persona["extracurriculars"]),
                    persona["existing_ambitions"],
                    persona["discovery_intent"],
                    now,
                ),
            )
            conn.commit()
            user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        profile_row = conn.execute("SELECT * FROM student_profiles WHERE user_id = ?", (user_row["id"],)).fetchone()

    token = create_access_token(user_row["id"], user_row["email"])
    return AuthResponse(
        access_token=token,
        user=UserResponse(
            id=user_row["id"],
            email=user_row["email"],
            name=user_row["name"],
            is_demo=bool(user_row["is_demo"]),
            created_at=user_row["created_at"],
        ),
        profile=_serialize_profile(profile_row),
    )


@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        profile_row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?", (current_user["id"],)
        ).fetchone()
    return {
        "user": {
            "id": current_user["id"],
            "email": current_user["email"],
            "name": current_user["name"],
            "is_demo": bool(current_user["is_demo"]),
            "created_at": current_user["created_at"],
        },
        "profile": _serialize_profile(profile_row),
    }
