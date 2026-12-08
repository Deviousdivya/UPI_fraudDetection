"""Loads the trained pipeline once and turns its output into a result a person can read."""

import json
from pathlib import Path
import warnings

import joblib
import numpy as np

from .features import FEATURE_LABELS, FEATURE_ORDER
from .schemas import Signal

# The pipeline was fitted on a DataFrame (so it remembers column names) and is called here with a plain array in the same
# column order; the values are identical, so the warning is only noise.
warnings.filterwarnings("ignore", message="X does not have valid feature names")

BASE = Path(__file__).resolve().parent
MODEL_PATH = BASE.parent / "model" / "fraud_pipeline.pkl"
CARD_PATH = BASE / "model_card.json"

# below this the model sees little reason to worry; between this and 0.5 (the model's own cut-off) a human should look
REVIEW_THRESHOLD = 0.15

SIGNAL_TEXT = {
    "amount": "The amount is {dir} compared with typical transactions.",
    "oldbalanceOrg": "The sender's starting balance is {dir} compared with typical accounts.",
    "newbalanceOrig": "The sender's balance afterwards is {dir} compared with typical accounts.",
    "oldbalanceDest": "The receiver's starting balance is {dir} compared with typical accounts.",
    "newbalanceDest": "The receiver's balance afterwards is {dir} compared with typical accounts.",
    "hour": "The hour of the day is {dir} compared with typical activity.",
    "is_night": "Transactions between midnight and 6 am are riskier in the data.",
    "amount_ratio": "The share of the sender's balance being sent is {dir}.",
    "sender_balance_change": "The money leaving the sender's account is {dir}.",
    "receiver_balance_change": "The money reaching the receiver is {dir}.",
    "orig_balance_zero": "The sender's account was empty before the transaction.",
    "dest_balance_zero": "The receiver's account was empty before the transaction.",
    "type_TRANSFER": "Transfers to a person are where nearly all fraud in the data happens.",
}


class FraudModel:
    def __init__(self, path: Path = MODEL_PATH):
        self.pipeline = joblib.load(path)
        self.scaler = self.pipeline.named_steps["scaler"]
        self.forest = self.pipeline.named_steps["model"]
        self.importances = np.asarray(self.forest.feature_importances_, dtype=float)
        self.card = json.loads(CARD_PATH.read_text(encoding="utf-8"))

    def predict(self, x: np.ndarray) -> tuple[int, float]:
        probability = float(self.pipeline.predict_proba(x)[0][1])
        return int(self.pipeline.predict(x)[0]), probability

    def signals(self, x: np.ndarray, top: int = 5) -> list[Signal]:
        """Which inputs stood out most: how important each one is overall, times how unusual this value is."""
        z = self.scaler.transform(x)[0]
        weight = self.importances * np.abs(z)
        total = float(weight.sum()) or 1.0
        out: list[Signal] = []
        for i in np.argsort(weight)[::-1][:top]:
            name = FEATURE_ORDER[int(i)]
            direction = "high" if z[i] > 0.5 else "low" if z[i] < -0.5 else "typical"
            word = {"high": "unusually high", "low": "unusually low", "typical": "typical"}[direction]
            out.append(Signal(
                feature=name,
                label=FEATURE_LABELS[name],
                value=float(x[0][i]),
                share=round(float(weight[i]) / total, 4),
                direction=direction,
                explanation=SIGNAL_TEXT[name].format(dir=word),
            ))
        return out

    def info(self) -> dict:
        importance = sorted(
            ({"feature": f, "label": FEATURE_LABELS[f], "importance": round(float(w), 4)} for f, w in zip(FEATURE_ORDER, self.importances)),
            key=lambda d: d["importance"],
            reverse=True,
        )
        return {**self.card, "feature_importance": importance, "n_features": len(FEATURE_ORDER), "n_trees": len(self.forest.estimators_)}
