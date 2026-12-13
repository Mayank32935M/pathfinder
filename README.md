# PATHFINDER — AI Career Discovery & Exploration MVP

**Discover before you decide.**

PATHFINDER helps Class 9–12 students in India discover diverse careers, explore their **Career DNA**, experience interactive professions inside **CareerVerse**, navigate interconnected subjects & professions in **Career Constellation**, understand real academic pathways and eligibility, and compare Class 10 streams.

## Prerequisites

- **Node.js** 20+ (with `pnpm`)
- **Python** 3.11+
- *(Optional)* `GEMINI_API_KEY` for adaptive conversational discovery (all CareerVerse simulations, Career DNA, Career Constellation, Career Explorer, and Stream Advisor run 100% locally with zero paid API dependencies)

## Quick Start

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit backend\.env and add your GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)

```powershell
cd frontend
copy .env.example .env.local
pnpm install
pnpm dev
```

Open http://localhost:3000 in your browser.

## Environment Variables

- `backend/.env`:
  - `GEMINI_API_KEY`: Required for FutureMe image generation and AI conversational discovery. Never expose this to the frontend.
  - `AUTH_SECRET`: Secret key used to sign session tokens.
  - `GEMINI_TEXT_MODEL`: Default `gemini-3.8-flash`
  - `GEMINI_IMAGE_MODEL`: Default `gemini-3.1-flash-image`
- `frontend/.env.local`:
  - `NEXT_PUBLIC_API_URL`: Backend base URL (default `http://127.0.0.1:8000`).
