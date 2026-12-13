from datetime import datetime, timezone
from functools import lru_cache
import json
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, status

from app.db import get_db
from app.services.career_kb import get_categories, load_careers
from app.services.discovery_engine import (
    INTEREST_DIMENSIONS,
    _extract_signals_heuristic,
    compute_interest_profile,
)

SIMULATIONS_PATH = Path(__file__).resolve().parent.parent / "data" / "simulations.json"

CAREER_DNA_META = [
    {
        "id": "analytical",
        "label": "Analytical Thinking",
        "short_label": "Analytical",
        "color": "#4f46e5",
        "description": "Breaking complex puzzles into clear logic, quantitative models, or structured systems.",
    },
    {
        "id": "creative",
        "label": "Creative Exploration",
        "short_label": "Creative",
        "color": "#d97706",
        "description": "Imagine new forms, visual storytelling, design prototypes, and open-ended solutions.",
    },
    {
        "id": "scientific_curiosity",
        "label": "Scientific Curiosity",
        "short_label": "Scientific",
        "color": "#0d9488",
        "description": "Asking why physical, biological, or brain phenomena behave the way they do and testing hypotheses.",
    },
    {
        "id": "tech_systems",
        "label": "Technology Interest",
        "short_label": "Technology",
        "color": "#0284c7",
        "description": "Building with software, electronics, AI models, networks, or digital simulations.",
    },
    {
        "id": "people_communication",
        "label": "Social Interaction",
        "short_label": "Social",
        "color": "#e11d48",
        "description": "Understanding human perspectives, collaborating, advocating, or guiding people directly.",
    },
    {
        "id": "business_strategy",
        "label": "Business Orientation",
        "short_label": "Business",
        "color": "#059669",
        "description": "Connecting products, markets, incentives, financial risk, and organizational strategy.",
    },
]


@lru_cache(maxsize=1)
def load_simulations() -> list[dict]:
    with open(SIMULATIONS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_simulation_by_id(sim_id: str) -> Optional[dict]:
    for sim in load_simulations():
        if sim["id"] == sim_id:
            return sim
    return None


def list_simulations_with_progress(user_id: Optional[str]) -> list[dict]:
    progress_map: dict[str, dict] = {}
    if user_id:
        with get_db() as conn:
            rows = conn.execute(
                "SELECT simulation_id, choices_json, completed, updated_at FROM careerverse_progress WHERE user_id = ?",
                (user_id,),
            ).fetchall()
            for r in rows:
                progress_map[r["simulation_id"]] = {
                    "choices": json.loads(r["choices_json"]),
                    "completed": bool(r["completed"]),
                    "updated_at": r["updated_at"],
                }

    out = []
    for sim in load_simulations():
        prog = progress_map.get(sim["id"], {"choices": {}, "completed": False, "updated_at": None})
        out.append(
            {
                "id": sim["id"],
                "career_id": sim["career_id"],
                "title": sim["title"],
                "subtitle": sim["subtitle"],
                "theme": sim["theme"],
                "duration_estimate": sim["duration_estimate"],
                "profession_intro": sim["profession_intro"],
                "workplace_title": sim["workplace_title"],
                "scenario_count": len(sim["scenarios"]),
                "academic_subjects": sim["academic_subjects"],
                "completed": prog["completed"],
                "choices_count": len(prog["choices"]),
            }
        )
    return out


def save_simulation_progress(
    user_id: str,
    sim_id: str,
    choices: dict[str, str],
    completed: bool,
) -> dict:
    sim = get_simulation_by_id(sim_id)
    if not sim:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Simulation not found.",
        )
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO careerverse_progress (user_id, simulation_id, choices_json, completed, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(user_id, simulation_id) DO UPDATE SET
                choices_json = excluded.choices_json,
                completed = excluded.completed,
                updated_at = excluded.updated_at
            """,
            (user_id, sim_id, json.dumps(choices), 1 if completed else 0, now),
        )
        conn.commit()
    return {
        "simulation_id": sim_id,
        "choices": choices,
        "completed": completed,
        "updated_at": now,
    }


def get_career_dna(user_id: Optional[str]) -> dict:
    has_assessment = False
    raw_weights: dict[str, float] = {m["id"]: 0.0 for m in CAREER_DNA_META}
    hands_on_weight = 0.0
    stated_ambitions: list[str] = []
    discovered_interests: list[str] = []
    student_class = "Class 10"
    student_stream = "Undecided"

    if user_id:
        with get_db() as conn:
            assess_row = conn.execute(
                "SELECT answers_json, interest_profile_json FROM assessment_responses WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            profile_row = conn.execute(
                "SELECT * FROM student_profiles WHERE user_id = ?", (user_id,)
            ).fetchone()
            session_row = conn.execute(
                "SELECT extracted_signals_json, stated_ambitions_json, discovered_interests_json FROM discovery_sessions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1",
                (user_id,),
            ).fetchone()

        if profile_row:
            student_class = profile_row["current_class"]
            student_stream = profile_row["stream"]
            favs = json.loads(profile_row["favourite_subjects_json"])
            hobbies = json.loads(profile_row["hobbies_json"])
            if profile_row["existing_ambitions"]:
                stated_ambitions.append(profile_row["existing_ambitions"])
            for item in favs + hobbies:
                for dim, val in _extract_signals_heuristic(item).items():
                    if dim in raw_weights:
                        raw_weights[dim] += 0.8 * val
                    elif dim == "hands_on":
                        hands_on_weight += 0.8 * val

        if assess_row and assess_row["interest_profile_json"]:
            has_assessment = True
            ip = json.loads(assess_row["interest_profile_json"])
            stated_ambitions = ip.get("stated_ambitions", stated_ambitions)
            discovered_interests = ip.get("discovered_interests", [])
            for d in ip.get("dimensions", []):
                if d["id"] in raw_weights:
                    raw_weights[d["id"]] = max(raw_weights[d["id"]], float(d["signal_weight"]))
                elif d["id"] == "hands_on":
                    hands_on_weight = max(hands_on_weight, float(d["signal_weight"]))
        elif session_row:
            sig = json.loads(session_row["extracted_signals_json"])
            discovered_interests = json.loads(session_row["discovered_interests_json"])
            for dim, val in sig.items():
                if dim in raw_weights:
                    raw_weights[dim] += float(val)
                elif dim == "hands_on":
                    hands_on_weight += float(val)

    # Fold hands-on practical signal gently into tech & creative/scientific context if present
    if hands_on_weight > 0:
        raw_weights["tech_systems"] += 0.35 * hands_on_weight
        raw_weights["scientific_curiosity"] += 0.25 * hands_on_weight

    max_val = max(raw_weights.values()) if raw_weights else 0.0
    scale_cap = max(max_val, 6.0)

    careers = load_careers()
    sims = load_simulations()
    sim_ids = {s["career_id"] for s in sims}

    dimensions_out = []
    for meta in CAREER_DNA_META:
        w = raw_weights[meta["id"]]
        if not has_assessment and max_val == 0:
            # Neutral baseline preview before onboarding/assessment
            visual_pct = 32
            indication = "To be explored further"
        else:
            visual_pct = min(100, max(18, int(round((w / scale_cap) * 95))))
            if w >= 5.0:
                indication = "Strong indication"
            elif w >= 2.2:
                indication = "Moderate indication"
            else:
                indication = "To be explored further"

        matching = [
            {
                "id": c["id"],
                "title": c["title"],
                "category": c["category"],
                "has_simulation": c["id"] in sim_ids,
            }
            for c in careers
            if meta["id"] in c.get("interest_tags", [])
        ][:3]

        dimensions_out.append(
            {
                **meta,
                "signal_weight": round(w, 2),
                "visual_strength": visual_pct,
                "indication": indication,
                "matching_careers": matching,
            }
        )

    ranked = sorted(dimensions_out, key=lambda d: d["signal_weight"], reverse=True)
    top_dim_ids = {d["id"] for d in ranked[:2] if d["signal_weight"] > 0}
    recommended_sims = []
    for sim in sims:
        career_obj = next((c for c in careers if c["id"] == sim["career_id"]), None)
        tags = set(career_obj.get("interest_tags", [])) if career_obj else set()
        overlap = len(tags.intersection(top_dim_ids))
        recommended_sims.append(
            {
                "id": sim["id"],
                "title": sim["title"],
                "subtitle": sim["subtitle"],
                "theme": sim["theme"],
                "overlap": overlap,
            }
        )
    recommended_sims.sort(key=lambda s: s["overlap"], reverse=True)

    return {
        "has_assessment": has_assessment,
        "student_context": {
            "current_class": student_class,
            "stream": student_stream,
            "stated_ambitions": stated_ambitions,
            "discovered_interests": discovered_interests,
        },
        "hands_on_signal": round(hands_on_weight, 2),
        "dimensions": dimensions_out,
        "top_strands": [d["label"] for d in ranked[:2]] if max_val > 0 else [],
        "recommended_simulations": recommended_sims[:3],
        "exploratory_disclaimer": (
            "Career DNA visualizes your current exploratory interest signals—it is not a psychological diagnosis, "
            "IQ measure, or validated aptitude score."
        ),
    }


def get_constellation_data() -> dict:
    careers = load_careers()
    sims = load_simulations()
    sim_ids = {s["career_id"] for s in sims}
    categories = get_categories()

    # Collect core school subjects that bridge multiple careers
    subject_counts: dict[str, int] = {}
    for c in careers:
        for s in c.get("relevant_subjects", []):
            norm = s.split("(")[0].strip()
            subject_counts[norm] = subject_counts.get(norm, 0) + 1

    top_subjects = [
        subj for subj, count in sorted(subject_counts.items(), key=lambda x: x[1], reverse=True)
        if count >= 2
    ][:10]

    nodes = []
    links = []

    for cat in categories:
        cat_id = f"cat:{cat}"
        nodes.append(
            {
                "id": cat_id,
                "label": cat,
                "type": "category",
                "group": cat,
            }
        )

    for subj in top_subjects:
        subj_id = f"subj:{subj}"
        nodes.append(
            {
                "id": subj_id,
                "label": subj,
                "type": "subject",
                "group": "Subject",
            }
        )

    for c in careers:
        cid = f"career:{c['id']}"
        clean_subjects = [s.split("(")[0].strip() for s in c.get("relevant_subjects", [])]
        nodes.append(
            {
                "id": cid,
                "career_id": c["id"],
                "label": c["title"],
                "type": "career",
                "group": c["category"],
                "short_description": c["short_description"],
                "skills": c.get("required_skills", []),
                "degrees": c.get("undergraduate_degrees", []),
                "streams": c.get("stream_compatibility", {}).get("primary", []),
                "subjects": clean_subjects,
                "interest_tags": [INTEREST_DIMENSIONS.get(t, t) for t in c.get("interest_tags", [])],
                "has_simulation": c["id"] in sim_ids,
            }
        )
        links.append(
            {
                "source": cid,
                "target": f"cat:{c['category']}",
                "relation": "belongs_to",
            }
        )
        for subj in clean_subjects:
            if subj in top_subjects:
                links.append(
                    {
                        "source": cid,
                        "target": f"subj:{subj}",
                        "relation": "uses_subject",
                    }
                )

    # Connect closely related careers across shared interest tags / subjects
    for i, c1 in enumerate(careers):
        tags1 = set(c1.get("interest_tags", []))
        for c2 in careers[i + 1 :]:
            tags2 = set(c2.get("interest_tags", []))
            if len(tags1.intersection(tags2)) >= 2 and c1["category"] != c2["category"]:
                links.append(
                    {
                        "source": f"career:{c1['id']}",
                        "target": f"career:{c2['id']}",
                        "relation": "interdisciplinary_bridge",
                    }
                )

    return {
        "nodes": nodes,
        "links": links,
        "categories": categories,
        "subjects": top_subjects,
    }
