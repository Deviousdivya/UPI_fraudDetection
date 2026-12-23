"""Vercel entry point: serves the FastAPI app (the website itself is static, built from frontend/)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.main import app  # noqa: E402,F401  (Vercel looks for the ASGI object named `app`)
