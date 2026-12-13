import io
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings
from app.db import init_db
from app.routers.auth import demo_login
from app.schemas import DemoLoginRequest
from app.services.futureme_service import (
    build_futureme_prompt,
    get_futureme_professions,
    process_and_store_source_image,
)
from app.services.career_kb import get_career_by_id


def run_smoke():
    init_db()
    demo = demo_login(DemoLoginRequest(persona="class10_undecided"))
    assert demo.user.id

    profs = get_futureme_professions()
    assert len(profs["professions"]) >= 20, f"Expected >=20 professions, got {len(profs['professions'])}"
    print("PROFESSIONS_COUNT:", len(profs["professions"]))

    aero = get_career_by_id("aerospace-engineer")
    prompt, scene_label = build_futureme_prompt(aero, scene_id="mission_control", custom_note="holding a blueprint")
    assert "Aerospace Engineer" in prompt
    assert "CRITICAL IDENTITY PRESERVATION" in prompt
    print("PROMPT_SCENE:", scene_label)

    # Test Pillow source validation & storage cleanup
    img = Image.new("RGB", (64, 64), color=(120, 140, 160))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    out_path, b64, mime = process_and_store_source_image(buf.getvalue(), "image/png")
    assert out_path.exists()
    assert mime == "image/jpeg"
    assert len(b64) > 20
    out_path.unlink(missing_ok=True)
    print("IMAGE_PIPELINE_OK: True, GEMINI_CONFIGURED:", bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here"))


if __name__ == "__main__":
    run_smoke()
