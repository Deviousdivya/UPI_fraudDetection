"""Loads the trained pipeline once and turns its output into a result a person can read."""

import json
from pathlib import Path
import warnings

import numpy as np

from .features import FEATURE_LABELS, FEATURE_ORDER
from .schemas import Signal

# The pipeline was fitted on a DataFrame (so it remembers column names) and is called here with a plain array in the same
# column order; the values are identical, so the warning is only noise.
warnings.filterwarnings("ignore", message="X does not have valid feature names")

BASE = Path(__file__).resolve().parent
MODEL_PATH = BASE.parent / "model" / "fraud_pipeline.pkl"
PORTABLE_PATH = BASE.parent / "model" / "fraud_forest.npz"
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


class PortableForest:
    """The trained Random Forest and scaler, read from plain arrays so only NumPy is needed.

    It reproduces scikit-learn's scoring exactly: the inputs are scaled, cast to float32, walked down every tree
    (left when value <= threshold) and the trees' class probabilities are averaged. model/export_portable.py writes the file
    from the original pickle, and a test checks the two agree.
    """

    def __init__(self, path: Path = PORTABLE_PATH):
        z = np.load(path)
        self.mean, self.scale, self.classes_ = z["mean"], z["scale"], z["classes"]
        self.feature_importances_ = z["importances"]
        self._left, self._right, self._feature = z["left"], z["right"], z["feature"]
        self._threshold, self._proba = z["threshold"], z["proba"]
        sizes = z["sizes"]
        self._offsets = np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int64)
        self.n_trees = len(sizes)

    def transform(self, x: np.ndarray) -> np.ndarray:
        return (np.asarray(x, dtype=float) - self.mean) / self.scale

    def predict_proba(self, x: np.ndarray) -> np.ndarray:
        z = self.transform(x).astype(np.float32)
        total = np.zeros((len(z), len(self.classes_)))
        for row, v in enumerate(z):
            for off in self._offsets:
                node = 0
                while self._left[off + node] != -1:
                    node = self._left[off + node] if v[self._feature[off + node]] <= self._threshold[off + node] else self._right[off + node]
                total[row] += self._proba[off + node]
        return total / self.n_trees

    def predict(self, x: np.ndarray) -> np.ndarray:
        return self.classes_[np.argmax(self.predict_proba(x), axis=1)]


class FraudModel:
    def __init__(self, path: Path = MODEL_PATH, portable: bool | None = None):
        # Use the NumPy-only copy when it exists (serverless hosts, any Python); otherwise fall back to the original pickle.
        if portable is None:
            portable = PORTABLE_PATH.exists() and path == MODEL_PATH
        if portable:
            self.forest = PortableForest()
            self.scaler = self.pipeline = self.forest
            self.n_trees = self.forest.n_trees
        else:
            import joblib

            self.pipeline = joblib.load(path)
            self.scaler = self.pipeline.named_steps["scaler"]
            self.forest = self.pipeline.named_steps["model"]
            self.n_trees = len(self.forest.estimators_)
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
        return {**self.card, "feature_importance": importance, "n_features": len(FEATURE_ORDER), "n_trees": self.n_trees}
