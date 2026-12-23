"""FastAPI application: the JSON API, and (when the front end has been built) the website itself."""

from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from . import rules
from .features import build_features
from .model import REVIEW_THRESHOLD, FraudModel
from .schemas import PredictionOut, TransactionIn

state: dict[str, FraudModel] = {}


def get_model() -> FraudModel:
    """The shared model. Serverless hosts may skip the startup hook, so load on first use if needed."""
    if "model" not in state:
        state["model"] = FraudModel()
    return state["model"]


@asynccontextmanager
async def lifespan(_: FastAPI):
    state["model"] = FraudModel()  # loaded once, reused by every request
    yield
    state.clear()


app = FastAPI(
    title="UPI Fraud Detection API",
    version="2.0.0",
    description="Scores a UPI transaction with a trained Random Forest and a set of transparent rules.",
    lifespan=lifespan,
)

origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"  # transaction details are never cached
    return response


def _advice(verdict: str) -> list[str]:
    if verdict == "fraud":
        return [
            "Do not go ahead with this transaction.",
            "If money has already moved, tell your bank or UPI app straight away and ask them to block the payment.",
            "In India you can report cyber-fraud on the helpline 1930 or at cybercrime.gov.in.",
        ]
    if verdict == "review":
        return [
            "Pause and double-check the receiver's UPI ID or name before sending.",
            "Confirm the request with the person or business through a number you already trust.",
            "If anything still feels off, do not pay.",
        ]
    return [
        "Nothing unusual stands out in these numbers.",
        "Still confirm the receiver's name on the UPI confirmation screen before you pay.",
        "Never share your UPI PIN: it is only ever needed to send money, never to receive it.",
    ]


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok", "model_loaded": "model" in state}


@app.get("/api/model", tags=["model"])
def model_info():
    """Facts about the model and the data it was trained on, for the Insights page."""
    return get_model().info()


@app.post("/api/predict", response_model=PredictionOut, tags=["prediction"])
def predict(tx: TransactionIn):
    model = get_model()
    x, values = build_features(tx)
    hits = rules.evaluate(values)
    pred, probability = model.predict(x)

    if hits:
        verdict, source, risk = "fraud", "rules", 1.0
    elif pred == 1:
        verdict, source, risk = "fraud", "model", probability
    elif probability >= REVIEW_THRESHOLD:
        verdict, source, risk = "review", "model", probability
    else:
        verdict, source, risk = "safe", "model", probability

    return PredictionOut(
        verdict=verdict,
        is_fraud=verdict == "fraud",
        risk_score=round(risk, 6),
        model_probability=round(probability, 6),
        decision_source=source,
        rules=hits,
        signals=model.signals(x),
        metrics={
            "amount_ratio": round(float(values["amount_ratio"]), 6),
            "sender_balance_change": values["sender_balance_change"],
            "receiver_balance_change": values["receiver_balance_change"],
            "hour": values["hour"],
            "is_night": values["is_night"],
        },
        advice=_advice(verdict),
        features=values,
    )


# ---------------------------------------------------------------- the website (production)
DIST = Path(os.environ.get("FRONTEND_DIST", Path(__file__).resolve().parents[2] / "frontend" / "dist"))

if DIST.is_dir():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def website(path: str):
        if path.startswith("api/"):
            raise HTTPException(status_code=404)
        candidate = (DIST / path).resolve()
        if path and candidate.is_file() and DIST.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(DIST / "index.html")  # client-side routes (/analyze, /insights ...)
else:

    @app.get("/", include_in_schema=False)
    def root():
        return JSONResponse({"name": "UPI Fraud Detection API", "docs": "/docs", "website": "Run the front end (frontend/) or build it into frontend/dist."})
