from datetime import datetime, timezone
import json
import re
from typing import Optional
import uuid

from google import genai

from app.config import settings
from app.db import get_db
from app.services.career_kb import load_careers

INTEREST_DIMENSIONS = {
    "analytical": "Analytical Problem-Solving",
    "tech_systems": "Technology & Systems",
    "scientific_curiosity": "Scientific Curiosity",
    "hands_on": "Hands-On Building & Experimentation",
    "creative": "Creative Exploration & Design",
    "people_communication": "People, Empathy & Communication",
    "business_strategy": "Business, Strategy & Markets",
}

STRUCTURED_QUESTIONS = [
    {
        "id": "q_weekend",
        "dimension": "Interests",
        "prompt": "You are given a free weekend with a ₹2,000 mini-grant to build or investigate anything. Which sounds most exciting?",
        "options": [
            {"id": "robot", "label": "Build a small sensor-guided robot or gadget", "signals": {"hands_on": 2, "tech_systems": 2}},
            {"id": "website", "label": "Design an interactive app or game prototype", "signals": {"tech_systems": 2, "creative": 2}},
            {"id": "mystery", "label": "Investigate a science, brain, or medical mystery", "signals": {"scientific_curiosity": 3, "analytical": 1}},
            {"id": "film", "label": "Shoot a short documentary or visual story", "signals": {"creative": 3, "people_communication": 1}},
            {"id": "venture", "label": "Launch a mini campus business or market survey", "signals": {"business_strategy": 3, "people_communication": 1}},
        ],
    },
    {
        "id": "q_work_pref",
        "dimension": "Work Preferences",
        "prompt": "When working on a challenging school project, which role do you naturally gravitate toward?",
        "options": [
            {"id": "deep_dive", "label": "Analyzing the data, logic, or structure solo", "signals": {"analytical": 3}},
            {"id": "prototype", "label": "Getting hands-on to assemble or test the prototype", "signals": {"hands_on": 3}},
            {"id": "facilitate", "label": "Interviewing people, presenting, or mediating the team", "signals": {"people_communication": 3}},
            {"id": "art_dir", "label": "Shaping the visual design, story, or user experience", "signals": {"creative": 3}},
        ],
    },
    {
        "id": "q_problem_solving",
        "dimension": "Problem-Solving",
        "prompt": "If your school wanted to cut single-use plastic by half, how would you tackle it first?",
        "options": [
            {"id": "data", "label": "Measure waste patterns and model realistic targets", "signals": {"analytical": 2, "business_strategy": 1}},
            {"id": "material", "label": "Experiment with biodegradable materials or smart bins", "signals": {"scientific_curiosity": 2, "hands_on": 2}},
            {"id": "nudge", "label": "Study student habits and design behavioral nudges or policy", "signals": {"people_communication": 2, "analytical": 1}},
            {"id": "campaign", "label": "Create a compelling visual campaign or interactive challenge", "signals": {"creative": 2, "people_communication": 1}},
        ],
    },
    {
        "id": "q_learning",
        "dimension": "Learning Preferences",
        "prompt": "How do new ideas stick best for you?",
        "options": [
            {"id": "tinker", "label": "Taking things apart, coding, or running hands-on experiments", "signals": {"hands_on": 2, "tech_systems": 2}},
            {"id": "theory", "label": "Understanding the underlying scientific or mathematical proof", "signals": {"scientific_curiosity": 2, "analytical": 2}},
            {"id": "dialogue", "label": "Debating case studies, stories, and real-world human impact", "signals": {"people_communication": 2, "business_strategy": 1}},
            {"id": "visual", "label": "Sketching diagrams, prototypes, or visual storyboards", "signals": {"creative": 3}},
        ],
    },
    {
        "id": "q_motivation",
        "dimension": "Motivation",
        "prompt": "Which kind of impact would make a workweek feel genuinely worthwhile to you?",
        "options": [
            {"id": "discover", "label": "Discovering how complex natural or AI systems work", "signals": {"scientific_curiosity": 3, "tech_systems": 1}},
            {"id": "help_person", "label": "Directly helping an individual heal, learn, or get justice", "signals": {"people_communication": 3}},
            {"id": "build_scale", "label": "Building a product or venture used by thousands of people", "signals": {"business_strategy": 2, "tech_systems": 2}},
            {"id": "craft", "label": "Creating something original people see, play, or experience", "signals": {"creative": 3}},
        ],
    },
    {
        "id": "q_environment",
        "dimension": "Environment",
        "prompt": "Which everyday workspace feels most energizing to imagine yourself in?",
        "options": [
            {"id": "lab", "label": "A science, robotics, or aerospace testing lab", "signals": {"scientific_curiosity": 2, "hands_on": 2}},
            {"id": "studio", "label": "A sunlit design, architecture, or film studio", "signals": {"creative": 3, "hands_on": 1}},
            {"id": "civic", "label": "A hospital, courtroom, policy think tank, or field site", "signals": {"people_communication": 2, "analytical": 1}},
            {"id": "hub", "label": "A fast-moving tech, analytics, or startup workspace", "signals": {"tech_systems": 2, "business_strategy": 2}},
        ],
    },
]

FALLBACK_FOLLOWUPS = [
    "What part of a school subject or hobby makes you lose track of time—even when nobody is grading you?",
    "Do you prefer working with tangible physical things, abstract numbers/code, living systems, or people's stories and decisions?",
    "Think of a real-world problem in India you care about (clean energy, healthcare, better cities, language tech, finance). What angle would you enjoy working on?",
    "If you could shadow any professional for one full day next week, what kind of workplace would you pick—a lab, studio, hospital, cockpit, or startup?",
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _gemini_ready() -> bool:
    return bool(
        settings.GEMINI_API_KEY
        and settings.GEMINI_API_KEY != "your_gemini_api_key_here"
    )


def _extract_signals_heuristic(text: str) -> dict[str, int]:
    t = text.lower()
    scores = {k: 0 for k in INTEREST_DIMENSIONS}
    keyword_map = {
        "analytical": ["math", "puzzle", "logic", "data", "stat", "number", "finance", "econ", "solve", "reason", "algorithm"],
        "tech_systems": ["code", "coding", "python", "ai", "robot", "software", "app", "game", "cyber", "computer", "tech", "drone"],
        "scientific_curiosity": ["science", "physics", "bio", "brain", "space", "rocket", "chem", "medicine", "research", "lab", "genetics", "climate"],
        "hands_on": ["build", "make", "tinker", "hardware", "electronic", "workshop", "prototype", "fly", "pilot", "craft", "model"],
        "creative": ["design", "draw", "sketch", "art", "film", "video", "story", "music", "architect", "animate", "creative", "photo"],
        "people_communication": ["people", "help", "talk", "debate", "law", "policy", "teach", "psych", "patient", "empathy", "write", "speak"],
        "business_strategy": ["business", "startup", "money", "market", "invest", "lead", "manage", "entrepreneur", "fintech", "commerce"],
    }
    for dim, words in keyword_map.items():
        for w in words:
            if w in t:
                scores[dim] += 1
    return {k: v for k, v in scores.items() if v > 0}


def _get_or_create_session(user_id: str) -> dict:
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM discovery_sessions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        profile_row = conn.execute(
            "SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)
        ).fetchone()

    profile = {}
    if profile_row:
        profile = {
            "current_class": profile_row["current_class"],
            "stream": profile_row["stream"],
            "favourite_subjects": json.loads(profile_row["favourite_subjects_json"]),
            "hobbies": json.loads(profile_row["hobbies_json"]),
            "existing_ambitions": profile_row["existing_ambitions"],
            "discovery_intent": profile_row["discovery_intent"],
        }

    if row:
        return {
            "id": row["id"],
            "messages": json.loads(row["messages_json"]),
            "extracted_signals": json.loads(row["extracted_signals_json"]),
            "stated_ambitions": json.loads(row["stated_ambitions_json"]),
            "discovered_interests": json.loads(row["discovered_interests_json"]),
            "last_interaction_id": row["last_interaction_id"],
            "profile": profile,
        }

    session_id = str(uuid.uuid4())
    stated = [profile["existing_ambitions"]] if profile.get("existing_ambitions") else []
    opening = _build_opening_question(profile)
    messages = [{"role": "assistant", "text": opening, "skipped": False}]
    now = _now_iso()

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO discovery_sessions (
                id, user_id, messages_json, extracted_signals_json,
                stated_ambitions_json, discovered_interests_json,
                last_interaction_id, status, updated_at
            ) VALUES (?, ?, ?, '{}', ?, '[]', NULL, 'active', ?)
            """,
            (session_id, user_id, json.dumps(messages), json.dumps(stated), now),
        )
        conn.commit()

    return {
        "id": session_id,
        "messages": messages,
        "extracted_signals": {},
        "stated_ambitions": stated,
        "discovered_interests": [],
        "last_interaction_id": None,
        "profile": profile,
    }


def _build_opening_question(profile: dict) -> str:
    cls = profile.get("current_class", "Class 10")
    hobbies = profile.get("hobbies", [])
    favs = profile.get("favourite_subjects", [])
    ambition = profile.get("existing_ambitions", "")

    if ambition:
        return (
            f"Hi! I see you're in {cls} and have thought about {ambition}. "
            f"Let's explore both what draws you to that AND what else might excite you. "
            f"When you have free time with zero school pressure, what kind of activity or problem do you naturally get absorbed in?"
        )
    if hobbies or favs:
        seed = ", ".join((hobbies + favs)[:2])
        return (
            f"Welcome to PATHFINDER Discovery! Since you're in {cls} and mentioned {seed}, "
            f"what specifically do you enjoy about it—figuring out how systems work, creating something visual, or working with people?"
        )
    return (
        f"Welcome to PATHFINDER Discovery! As a {cls} student, you don't need to pick one career today. "
        f"To start: what do you enjoy doing most when you have free time and nobody is grading you?"
    )


def get_discovery_state(user_id: str) -> dict:
    session = _get_or_create_session(user_id)
    with get_db() as conn:
        assess_row = conn.execute(
            "SELECT * FROM assessment_responses WHERE user_id = ?", (user_id,)
        ).fetchone()
    answers = json.loads(assess_row["answers_json"]) if assess_row else {}
    interest_profile = (
        json.loads(assess_row["interest_profile_json"]) if assess_row else {}
    )
    return {
        "session_id": session["id"],
        "messages": session["messages"],
        "extracted_signals": session["extracted_signals"],
        "stated_ambitions": session["stated_ambitions"],
        "discovered_interests": session["discovered_interests"],
        "questions": STRUCTURED_QUESTIONS,
        "assessment_answers": answers,
        "interest_profile": interest_profile,
        "ai_mode": f"Live Gemini ({settings.GEMINI_TEXT_MODEL})"
        if _gemini_ready()
        else "Guided Offline Mode (set GEMINI_API_KEY in backend/.env for adaptive Gemini follow-ups)",
    }


def reset_discovery_session(user_id: str) -> dict:
    with get_db() as conn:
        conn.execute("DELETE FROM discovery_sessions WHERE user_id = ?", (user_id,))
        conn.commit()
    return get_discovery_state(user_id)


def process_chat_turn(
    user_id: str,
    user_message: str = "",
    skip: bool = False,
) -> dict:
    session = _get_or_create_session(user_id)
    messages = list(session["messages"])
    signals = dict(session["extracted_signals"])
    discovered = list(session["discovered_interests"])
    stated = list(session["stated_ambitions"])
    profile = session["profile"]

    if skip:
        messages.append({"role": "user", "text": "[Skipped question]", "skipped": True})
    else:
        clean = user_message.strip()
        if clean:
            messages.append({"role": "user", "text": clean, "skipped": False})
            delta = _extract_signals_heuristic(clean)
            for k, v in delta.items():
                signals[k] = signals.get(k, 0) + v

    ai_mode = "Guided Offline Mode"
    reply_text = ""
    new_interaction_id = session.get("last_interaction_id")
    insufficient_info = len([m for m in messages if m["role"] == "user" and not m.get("skipped")]) < 2

    if _gemini_ready():
        try:
            client = genai.Client(
                api_key=settings.GEMINI_API_KEY,
                http_options={"retry_options": {"attempts": 1}, "timeout": 30000},
            )
            transcript = "\n".join(
                f"{'Student' if m['role'] == 'user' else 'Pathfinder'}: {m['text']}"
                for m in messages[-10:]
            )
            system_prompt = (
                "You are PATHFINDER's Career Discovery Companion for Indian Class 9–12 students. "
                "Follow these strict rules:\n"
                "1. Never prescribe a single career or make psychological/aptitude diagnoses.\n"
                "2. Ask ONE warm, specific, teenager-friendly follow-up question based on what the student just shared (or pivot gently if they skipped).\n"
                "3. Distinguish stated ambitions (what they or parents mentioned) from independently discovered interests.\n"
                "4. If information is still limited, acknowledge curiosity without making unsupported assumptions.\n"
                "5. Respond ONLY as valid JSON with keys: "
                '"reply" (string, max 65 words), '
                '"discovered_interests" (list of short 2-4 word phrases), '
                '"signal_boosts" (object mapping any of analytical, tech_systems, scientific_curiosity, hands_on, creative, people_communication, business_strategy to integer 0-2), '
                '"sufficient_context" (boolean).'
            )
            prompt = (
                f"Student context: {json.dumps(profile)}\n"
                f"Conversation so far:\n{transcript}\n\n"
                "Return the JSON response now."
            )
            used_model = settings.GEMINI_TEXT_MODEL
            interaction = None
            for candidate_model in (settings.GEMINI_TEXT_MODEL, settings.GEMINI_FAST_MODEL):
                try:
                    interaction = client.interactions.create(
                        model=candidate_model,
                        input=prompt,
                        system_instruction=system_prompt,
                    )
                    used_model = candidate_model
                    break
                except Exception:
                    continue
            if interaction is not None:
                new_interaction_id = getattr(interaction, "id", new_interaction_id)
                raw_text = (getattr(interaction, "output_text", None) or "").strip()
                json_match = re.search(r"\{.*\}", raw_text, re.DOTALL)
                if json_match:
                    parsed = json.loads(json_match.group(0))
                    reply_text = str(parsed.get("reply", "")).strip()
                    for item in parsed.get("discovered_interests", []):
                        s_item = str(item).strip()
                        if s_item and s_item not in discovered:
                            discovered.append(s_item)
                    for dim, boost in (parsed.get("signal_boosts") or {}).items():
                        if dim in INTEREST_DIMENSIONS and isinstance(boost, (int, float)):
                            signals[dim] = signals.get(dim, 0) + int(boost)
                    insufficient_info = not bool(parsed.get("sufficient_context", False))
                    ai_mode = f"Live Gemini ({used_model})"
        except Exception:
            reply_text = ""

    if not reply_text:
        user_turns = len([m for m in messages if m["role"] == "user"])
        if skip:
            reply_text = (
                "No problem at all—skipping is part of exploring! "
                + FALLBACK_FOLLOWUPS[user_turns % len(FALLBACK_FOLLOWUPS)]
            )
        else:
            top_dims = sorted(signals.items(), key=lambda x: x[1], reverse=True)
            if top_dims:
                top_label = INTEREST_DIMENSIONS[top_dims[0][0]]
                if top_label not in discovered:
                    discovered.append(top_label)
                reply_text = (
                    f"That gives a clear clue toward {top_label}. "
                    + FALLBACK_FOLLOWUPS[user_turns % len(FALLBACK_FOLLOWUPS)]
                )
            else:
                reply_text = (
                    "Thanks for sharing! I want to make sure I don't guess prematurely. "
                    + FALLBACK_FOLLOWUPS[user_turns % len(FALLBACK_FOLLOWUPS)]
                )

    messages.append({"role": "assistant", "text": reply_text, "skipped": False})

    now = _now_iso()
    with get_db() as conn:
        conn.execute(
            """
            UPDATE discovery_sessions
            SET messages_json = ?, extracted_signals_json = ?,
                stated_ambitions_json = ?, discovered_interests_json = ?,
                last_interaction_id = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                json.dumps(messages),
                json.dumps(signals),
                json.dumps(stated),
                json.dumps(discovered),
                new_interaction_id,
                now,
                session["id"],
            ),
        )
        conn.commit()

    return {
        "session_id": session["id"],
        "messages": messages,
        "extracted_signals": signals,
        "stated_ambitions": stated,
        "discovered_interests": discovered,
        "insufficient_info": insufficient_info,
        "ai_mode": ai_mode,
    }


def compute_interest_profile(user_id: str, answers: dict[str, str]) -> dict:
    session = _get_or_create_session(user_id)
    conv_signals = session["extracted_signals"]
    combined = {k: float(conv_signals.get(k, 0)) for k in INTEREST_DIMENSIONS}

    for q in STRUCTURED_QUESTIONS:
        chosen_id = answers.get(q["id"])
        if not chosen_id:
            continue
        for opt in q["options"]:
            if opt["id"] == chosen_id:
                for dim, val in opt["signals"].items():
                    combined[dim] = combined.get(dim, 0.0) + float(val)

    # Also incorporate onboarding favourite subjects & hobbies lightly
    profile = session["profile"]
    for item in profile.get("favourite_subjects", []) + profile.get("hobbies", []):
        for dim, val in _extract_signals_heuristic(item).items():
            combined[dim] = combined.get(dim, 0.0) + (0.75 * val)

    # Convert to exploratory qualitative levels (PRD Module 02.C)
    answered_count = sum(1 for q in STRUCTURED_QUESTIONS if answers.get(q["id"]))
    dimensions_out = []
    for key, label in INTEREST_DIMENSIONS.items():
        score = combined[key]
        if score >= 5.0:
            level = "Strong indication"
        elif score >= 2.5:
            level = "Moderate indication"
        else:
            level = "To be explored further"
        dimensions_out.append(
            {
                "id": key,
                "label": label,
                "indication": level,
                "signal_weight": round(score, 2),
            }
        )

    dimensions_out.sort(key=lambda d: d["signal_weight"], reverse=True)
    result = {
        "exploratory_notice": "These are exploratory interest signals to guide discovery—not validated aptitude or psychological scores.",
        "assessment_completion": f"{answered_count}/{len(STRUCTURED_QUESTIONS)} scenarios answered",
        "stated_ambitions": session["stated_ambitions"],
        "discovered_interests": session["discovered_interests"],
        "dimensions": dimensions_out,
    }

    now = _now_iso()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO assessment_responses (user_id, answers_json, interest_profile_json, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                answers_json = excluded.answers_json,
                interest_profile_json = excluded.interest_profile_json,
                updated_at = excluded.updated_at
            """,
            (user_id, json.dumps(answers), json.dumps(result), now),
        )
        conn.commit()

    return result


def generate_career_recommendations(user_id: str) -> dict:
    session = _get_or_create_session(user_id)
    profile = session["profile"]
    with get_db() as conn:
        assess_row = conn.execute(
            "SELECT * FROM assessment_responses WHERE user_id = ?", (user_id,)
        ).fetchone()
        saved_rows = conn.execute(
            "SELECT career_id FROM saved_careers WHERE user_id = ?", (user_id,)
        ).fetchall()

    saved_ids = {r["career_id"] for r in saved_rows}
    answers = json.loads(assess_row["answers_json"]) if assess_row else {}
    interest_profile = (
        json.loads(assess_row["interest_profile_json"])
        if assess_row
        else compute_interest_profile(user_id, answers)
    )

    dim_weights = {
        d["id"]: d["signal_weight"] for d in interest_profile.get("dimensions", [])
    }
    student_class = profile.get("current_class", "Class 10")
    student_stream = profile.get("stream", "Undecided")
    fav_subjects = {s.lower() for s in profile.get("favourite_subjects", [])}
    hobbies_text = " ".join(profile.get("hobbies", [])).lower()

    careers = load_careers()
    scored = []
    for c in careers:
        interest_score = sum(dim_weights.get(t, 0.0) for t in c.get("interest_tags", []))
        subj_hits = [
            s for s in c.get("relevant_subjects", []) if s.lower() in fav_subjects
        ]
        hobby_bonus = 1.5 if any(w in hobbies_text for w in c["title"].lower().split()) else 0.0

        primary_streams = c.get("stream_compatibility", {}).get("primary", [])
        alt_streams = c.get("stream_compatibility", {}).get("alternative", [])

        if student_class in ("Class 9", "Class 10") or student_stream == "Undecided":
            pathway_status = "Open to explore before choosing your Class 11 stream"
            stream_bonus = 1.0
        elif student_stream in primary_streams:
            pathway_status = f"Directly aligned with your {student_stream} stream"
            stream_bonus = 2.5
        elif student_stream in alt_streams:
            pathway_status = f"Accessible from {student_stream} via alternative/bridge subjects"
            stream_bonus = 0.8
        else:
            pathway_status = "Requires additional subject preparation or an alternative degree route"
            stream_bonus = -0.5

        total_score = interest_score + (len(subj_hits) * 1.4) + hobby_bonus + stream_bonus
        scored.append(
            {
                "career": c,
                "score": total_score,
                "subj_hits": subj_hits,
                "pathway_status": pathway_status,
                "is_primary_stream": student_stream in primary_streams
                or student_stream == "Undecided"
                or student_class in ("Class 9", "Class 10"),
            }
        )

    scored.sort(key=lambda x: x["score"], reverse=True)

    # Ensure category diversity across top 6 recommendations (PRD 3.2 & Section 14)
    selected = []
    category_counts: dict[str, int] = {}
    for item in scored:
        cat = item["career"]["category"]
        if category_counts.get(cat, 0) < 2:
            selected.append(item)
            category_counts[cat] = category_counts.get(cat, 0) + 1
        if len(selected) == 6:
            break

    top_dims = [
        d["label"]
        for d in interest_profile.get("dimensions", [])[:3]
        if d["signal_weight"] > 0
    ]

    recommendations = []
    for idx, item in enumerate(selected):
        c = item["career"]
        if idx < 2 and item["is_primary_stream"]:
            connection_label = "Strong connection with your interests"
        elif not item["is_primary_stream"]:
            connection_label = "Requires additional academic preparation"
        elif c["category"] == "Interdisciplinary Careers":
            connection_label = "An interdisciplinary pathway worth considering"
        else:
            connection_label = "Worth exploring further"

        reasons = []
        matching_dims = [
            INTEREST_DIMENSIONS[t]
            for t in c.get("interest_tags", [])
            if dim_weights.get(t, 0) >= 2.0
        ]
        if matching_dims:
            reasons.append(f"Connects with your interest in {', '.join(matching_dims[:2])}.")
        elif top_dims:
            reasons.append(f"Broadens your exploration alongside {top_dims[0]}.")
        if item["subj_hits"]:
            reasons.append(f"Links to your preferred subject(s): {', '.join(item['subj_hits'])}.")
        reasons.append(item["pathway_status"] + ".")

        recommendations.append(
            {
                "id": c["id"],
                "title": c["title"],
                "category": c["category"],
                "short_description": c["short_description"],
                "connection_label": connection_label,
                "pathway_status": item["pathway_status"],
                "why_explore": " ".join(reasons),
                "what_they_do": c["day_to_day"][0],
                "eligibility_overview": c["required_qualifications"],
                "potential_challenges": c["challenges_and_limitations"],
                "is_saved": c["id"] in saved_ids,
            }
        )

    # Optionally enrich personalized summary via Gemini without modifying verified career facts
    narrative_summary = (
        "Here is a diverse set of careers connected to your emerging interests, "
        "including interdisciplinary options beyond conventional labels."
    )
    if _gemini_ready() and recommendations:
        try:
            client = genai.Client(
                api_key=settings.GEMINI_API_KEY,
                http_options={"retry_options": {"attempts": 1}, "timeout": 30000},
            )
            titles = [r["title"] for r in recommendations]
            prompt = (
                f"Student: {profile}. Top exploratory signals: {top_dims}. "
                f"Recommended careers: {titles}. "
                "Write a warm, encouraging 2-sentence reflection explaining why exploring these diverse options makes sense right now, "
                "without claiming any single career is the 'best' or diagnosing personality."
            )
            resp = client.interactions.create(
                model=settings.GEMINI_FAST_MODEL,
                input=prompt,
            )
            if getattr(resp, "output_text", None):
                narrative_summary = resp.output_text.strip()
        except Exception:
            pass

    return {
        "narrative_summary": narrative_summary,
        "interest_profile": interest_profile,
        "recommendations": recommendations,
    }
