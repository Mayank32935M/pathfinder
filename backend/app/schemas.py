from typing import Literal, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=4, max_length=120)
    password: str = Field(..., min_length=6, max_length=120)
    parental_consent_ack: bool = False


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=120)
    password: str = Field(..., min_length=1, max_length=120)


class DemoLoginRequest(BaseModel):
    persona: Literal["class10_undecided", "class11_ambitious", "class12_commerce", "class9_explorative"] = "class10_undecided"


class StudentProfilePayload(BaseModel):
    current_class: Literal["Class 9", "Class 10", "Class 11", "Class 12"]
    educational_stage: str = ""
    stream: Literal["Undecided", "Science (PCM)", "Science (PCB)", "Science (PCMB)", "Commerce", "Humanities / Arts", "Vocational / Mixed"] = "Undecided"
    subjects: list[str] = Field(default_factory=list)
    favourite_subjects: list[str] = Field(default_factory=list)
    least_favourite_subjects: list[str] = Field(default_factory=list)
    hobbies: list[str] = Field(default_factory=list)
    extracurriculars: list[str] = Field(default_factory=list)
    existing_ambitions: str = Field(default="", max_length=300)
    discovery_intent: Literal["specific_career", "discover", "multiple_interests"] = "discover"
    onboarding_completed: bool = True
    parental_consent_ack: bool = False


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    is_demo: bool
    created_at: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    profile: dict
