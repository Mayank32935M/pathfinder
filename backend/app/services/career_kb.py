import json
from functools import lru_cache
from pathlib import Path
from typing import Optional

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "careers.json"


@lru_cache(maxsize=1)
def load_careers() -> list[dict]:
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def get_career_by_id(career_id: str) -> Optional[dict]:
    for c in load_careers():
        if c["id"] == career_id:
            return c
    return None


def list_careers(category: Optional[str] = None, query: Optional[str] = None) -> list[dict]:
    careers = load_careers()
    if category and category.lower() != "all":
        careers = [c for c in careers if c["category"].lower() == category.lower()]
    if query:
        q = query.strip().lower()
        careers = [
            c
            for c in careers
            if q in c["title"].lower()
            or q in c["short_description"].lower()
            or q in c["category"].lower()
            or any(q in s.lower() for s in c.get("relevant_subjects", []))
            or any(q in t.lower() for t in c.get("interest_tags", []))
        ]
    return careers


def get_categories() -> list[str]:
    seen = []
    for c in load_careers():
        if c["category"] not in seen:
            seen.append(c["category"])
    return seen


STREAM_ADVISOR_DATA = [
    {
        "id": "Science (PCM)",
        "name": "Science — PCM (Physics, Chemistry, Mathematics)",
        "core_subjects": ["Physics", "Chemistry", "Mathematics", "English", "Optional (CS / Economics / Visual Arts)"],
        "opens_directly": [
            "Engineering & Robotics (B.Tech / B.E.)",
            "Architecture (B.Arch — requires PCM)",
            "Commercial Aviation (CPL — requires Physics & Math)",
            "AI, Data Science, Mathematics & Statistics",
            "Design (UCEED / NID), Law (CLAT), Management & Finance",
        ],
        "interdisciplinary_highlights": [
            "Computational Linguistics, Quantitative Finance, Sports Data Analytics, Renewable Energy",
        ],
        "trade_offs": [
            "High weekly workload in Physics & Calculus; keeps engineering/architecture doors open.",
            "Closes direct MBBS/NEET-UG eligibility unless Biology is also taken (PCMB).",
        ],
        "ideal_if": "You enjoy problem-solving with mathematics, understanding how physical systems work, or want maximum flexibility across tech, finance, and design.",
    },
    {
        "id": "Science (PCB)",
        "name": "Science — PCB (Physics, Chemistry, Biology)",
        "core_subjects": ["Physics", "Chemistry", "Biology", "English", "Optional (Psychology / Biotechnology / Math)"],
        "opens_directly": [
            "Medicine (MBBS via NEET-UG), Dentistry, AYUSH, Veterinary",
            "Neuroscience, Genetics & Genetic Counselling, Biotechnology",
            "Public Health, Clinical Research, Nutrition & Psychology",
            "Design (NID), Law (CLAT), Humanities & Management",
        ],
        "interdisciplinary_highlights": [
            "Neuroscience, Genetic Counselling, Biomedical Design (check specific university math rules)",
        ],
        "trade_offs": [
            "Dropping Mathematics closes B.Tech (most AICTE programs), B.Arch, Actuarial/Quant, and many Economics (Hons) seats.",
            "Consider Applied/Core Math if you are unsure between Medicine and Biotech/Data.",
        ],
        "ideal_if": "You are genuinely curious about living systems, human health, and laboratory biology, and prefer life sciences over pure mathematics.",
    },
    {
        "id": "Science (PCMB)",
        "name": "Science — PCMB (Physics, Chemistry, Math & Biology)",
        "core_subjects": ["Physics", "Chemistry", "Mathematics", "Biology", "English"],
        "opens_directly": [
            "Virtually every Science, Medical, Engineering, Biotechnology, Architecture, Commerce & Humanities UG pathway",
        ],
        "interdisciplinary_highlights": [
            "Biomedical Engineering, Computational Biology, Neuroscience, Medical AI",
        ],
        "trade_offs": [
            "Heaviest Class 11–12 academic syllabus; requires steady time management.",
            "Best chosen out of genuine dual curiosity—not just fear of closing options.",
        ],
        "ideal_if": "You genuinely enjoy both Mathematics and Biology and want to explore interdisciplinary Bio+Tech fields or decide between Medicine and Engineering in Class 12.",
    },
    {
        "id": "Commerce",
        "name": "Commerce (with or without Mathematics)",
        "core_subjects": ["Accountancy", "Business Studies", "Economics", "English", "Core / Applied Mathematics or Informatics"],
        "opens_directly": [
            "Fintech, Business Analytics, Economics (Hons), Management (BBA/BMS/IPM)",
            "Actuarial Science & Quantitative Finance (when paired with Mathematics)",
            "Chartered Accountancy (CA), Finance & Investment Research",
            "Law (CLAT), UX Research & Design (UCEED/NID)",
        ],
        "interdisciplinary_highlights": [
            "Fintech Product Lead, Sports Data Analyst, Behavioural Economics, Tech Entrepreneurship",
        ],
        "trade_offs": [
            "Keeping Core or Applied Mathematics in Commerce makes a huge difference: without Math, Economics (Hons) at many top universities, Actuarial Science, and Data Analytics become harder to enter.",
        ],
        "ideal_if": "You are curious about how businesses, markets, money, and human incentives work—and especially if you pair Commerce with Mathematics.",
    },
    {
        "id": "Humanities / Arts",
        "name": "Humanities & Social Sciences",
        "core_subjects": ["Economics / Political Science / Psychology / History / Sociology", "English", "Optional (Mathematics / Legal Studies / Fine Arts)"],
        "opens_directly": [
            "Law (CLAT / AILET), Public Policy & Governance, International Relations",
            "UX Research, Industrial & Communication Design (UCEED/NID)",
            "Behavioural Economics, Psychology, Journalism & Filmmaking",
            "Computational Linguistics (with language/coding bridge)",
        ],
        "interdisciplinary_highlights": [
            "UX Research, Tech Policy & AI Ethics, Behavioural Economics, Computational Linguistics",
        ],
        "trade_offs": [
            "Often wrongly treated as a 'backup' stream despite unlocking top Law, Design, Policy, and Psychology careers.",
            "Adding Mathematics or Economics keeps Economics (Hons), Analytics, and Fintech options open too.",
        ],
        "ideal_if": "You love understanding people, society, language, design, ethics, law, or creative storytelling—and want deep analytical or human-centered careers.",
    },
]
