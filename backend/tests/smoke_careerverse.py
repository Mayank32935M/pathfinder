import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import init_db
from app.routers.auth import demo_login
from app.routers.careerverse import (
    SimulationProgressRequest,
    get_simulation,
    list_simulations,
    read_career_dna,
    read_constellation,
    update_simulation_progress,
)
from app.routers.discovery import AssessmentSubmitRequest, submit_assessment
from app.routers.myspace import get_my_space
from app.schemas import DemoLoginRequest


def run_careerverse_checks():
    init_db()
    demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
    user = {
        "id": demo.user.id,
        "email": demo.user.email,
        "name": demo.user.name,
        "is_demo": True,
        "created_at": demo.user.created_at,
    }

    # 1. Verify all 5 CareerVerse simulations & required fields
    sims = list_simulations(user_id=user["id"])["simulations"]
    assert len(sims) == 5, f"Expected 5 simulations, got {len(sims)}"
    expected_ids = {
        "aerospace-engineer",
        "neuroscientist",
        "game-designer",
        "architect",
        "digital-forensics-specialist",
    }
    assert {s["id"] for s in sims} == expected_ids
    for s in sims:
        detail = get_simulation(s["id"])["simulation"]
        assert detail["profession_intro"]
        assert detail["workplace_description"]
        assert len(detail["scenarios"]) == 3
        for sc in detail["scenarios"]:
            assert len(sc["options"]) >= 3
            for opt in sc["options"]:
                assert opt["explanation"]
        assert detail["learning_summary"]
        assert len(detail["academic_subjects"]) >= 3
        assert len(detail["required_skills"]) >= 3
        assert detail["educational_pathway"]
    print("SIMULATIONS_VERIFIED:", [s["title"] for s in sims])

    # 2. Complete a simulation & verify persistence in My Space
    update_simulation_progress(
        "aerospace-engineer",
        SimulationProgressRequest(
            choices={"aero-1": "a", "aero-2": "a", "aero-3": "a"},
            completed=True,
        ),
        current_user=user,
    )

    # 3. Complete assessment -> verify Career DNA 6 dimensions
    submit_assessment(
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
    dna = read_career_dna(user_id=user["id"])
    assert dna["has_assessment"] is True
    assert len(dna["dimensions"]) == 6
    assert "psychological diagnosis" in dna["exploratory_disclaimer"].lower()
    print("CAREER_DNA_TOP:", dna["top_strands"])

    # 4. Verify Career Constellation graph
    const = read_constellation()
    career_nodes = [n for n in const["nodes"] if n["type"] == "career"]
    subj_nodes = [n for n in const["nodes"] if n["type"] == "subject"]
    cat_nodes = [n for n in const["nodes"] if n["type"] == "category"]
    assert len(career_nodes) == 24
    assert len(subj_nodes) >= 6
    assert len(cat_nodes) == 6
    assert len(const["links"]) > 40
    print(
        "CONSTELLATION_GRAPH:",
        f"careers={len(career_nodes)}, subjects={len(subj_nodes)}, categories={len(cat_nodes)}, links={len(const['links'])}",
    )

    # 5. Verify My Space reflects CareerVerse progress
    ms = get_my_space(current_user=user)
    assert any(s["id"] == "aerospace-engineer" for s in ms["completed_simulations"])
    print("MYSPACE_COMPLETED_SIMS:", len(ms["completed_simulations"]))


if __name__ == "__main__":
    run_careerverse_checks()
