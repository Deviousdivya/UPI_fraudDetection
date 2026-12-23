"""Vercel entry point: serves the FastAPI app (the website itself is static, built from frontend/).

Vercel rewrites every API URL to this one function and passes the original path in the `__p` query
parameter; the small wrapper below puts it back so the app's normal routes (/api/health, /docs ...) match.
"""

import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.main import app as fastapi_app  # noqa: E402


async def app(scope, receive, send):
    if scope["type"] == "http":
        query = parse_qsl(scope.get("query_string", b"").decode(), keep_blank_values=True)
        original = next((v for k, v in query if k == "__p"), None)
        if original is not None:
            rest = urlencode([(k, v) for k, v in query if k != "__p"])
            scope = {**scope, "path": "/" + original.lstrip("/"), "raw_path": ("/" + original.lstrip("/")).encode(), "query_string": rest.encode()}
    await fastapi_app(scope, receive, send)
