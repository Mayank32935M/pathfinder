# PATHFINDER MVP Architecture

## System Overview

```text
Next.js Frontend (App Router, TypeScript, Tailwind CSS)
  ├── /                Landing & quick-start entry
  ├── /onboarding      Progressive student profile & auth
  ├── /discover        Conversational AI + 6-dimension structured assessment
  ├── /career-dna      Interactive 6-dimension interest web & strand profile
  ├── /careerverse     5 interactive profession workplace simulations
  ├── /constellation   D3 force-directed subject/skill/career network
  ├── /explore         Curated career library & qualitative discovery cards
  ├── /careers/[id]    Verified career details, Reality Check & roadmap
  ├── /stream-advisor  Class 10 stream comparison (PCM, PCB, PCMB, Commerce, Humanities)
  ├── /futureme        Legacy portrait studio (retained, optional)
  └── /my-space        Saved careers, CareerVerse progress, interest profile
          │
          ▼  REST / JSON (Bearer token auth)
FastAPI Backend (Python)
  ├── /api/health      Service & API key configuration status
  ├── /api/auth        Register, login, demo student session, current user
  ├── /api/profile     Student onboarding & academic profile CRUD
  ├── /api/careerverse 5 workplace simulations & progress tracking
  ├── /api/career-dna  6-dimension exploratory Career DNA computation
  ├── /api/constellation Subject-skill-degree-career graph builder
  ├── /api/careers     Verified career knowledge base & Stream Advisor data
  ├── /api/discovery   Conversational interview, structured assessment, hybrid matching
  ├── /api/futureme    Legacy portrait endpoints (retained)
  └── /api/myspace     Saved careers, exploration history, dashboard summary
          │
          ▼
Local Persistence (SQLite + Disk Storage)
  ├── backend/pathfinder.db
  └── backend/storage/futureme/
```

## Key Architectural Principles

1. **Verified Knowledge Grounding**: Career records, eligibility criteria, entrance exams, and stream trade-offs live in a curated JSON dataset with `sources` and `last_verified` metadata. The LLM explains relevance; it does not invent careers or eligibility rules.
2. **Real Image Generation with Reference Preservation (FutureMe)**: Uses the official `google-genai` Python SDK (`interactions.create` with `gemini-3.1-flash-image`) passing the student's portrait as an inline image input alongside a profession-specific prompt. API credentials remain strictly on the backend.
3. **Privacy & Safety Controls**: FutureMe requires explicit consent prior to generation, clearly labels outputs as fictional visualizations, and supports immediate deletion of uploaded and generated images.
4. **Resilient Degradation**: If `GEMINI_API_KEY` is missing or an upstream AI call fails, FutureMe reports an explicit actionable error (never mocking image output), while verified Career Exploration and Stream Advisor routes continue working.
