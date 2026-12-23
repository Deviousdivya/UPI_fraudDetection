"""Convert the pickled scikit-learn pipeline into a plain NumPy file.

Run once with the versions the model was trained with (Python 3.11, scikit-learn 1.2.2):

    python model/export_portable.py

The output, fraud_forest.npz, holds the scaler and every tree as arrays, so the API can score
transactions with NumPy alone (no scikit-learn, no pickle) on any Python version, including serverless hosts.
"""

from pathlib import Path

import joblib
import numpy as np

HERE = Path(__file__).resolve().parent


def main() -> None:
    pipe = joblib.load(HERE / "fraud_pipeline.pkl")
    scaler, forest = pipe.named_steps["scaler"], pipe.named_steps["model"]
    trees = [e.tree_ for e in forest.estimators_]
    sizes = np.array([t.node_count for t in trees], dtype=np.int64)
    out = {
        "mean": scaler.mean_, "scale": scaler.scale_, "classes": np.asarray(forest.classes_),
        "importances": forest.feature_importances_, "sizes": sizes,
        "left": np.concatenate([t.children_left for t in trees]).astype(np.int32),
        "right": np.concatenate([t.children_right for t in trees]).astype(np.int32),
        "feature": np.concatenate([t.feature for t in trees]).astype(np.int32),
        "threshold": np.concatenate([t.threshold for t in trees]).astype(np.float64),
        # per-node class probabilities (value normalised, as scikit-learn does when averaging trees)
        "proba": np.concatenate([t.value[:, 0, :] / t.value[:, 0, :].sum(axis=1, keepdims=True) for t in trees]).astype(np.float32),
    }
    np.savez_compressed(HERE / "fraud_forest.npz", **out)
    print(f"{len(trees)} trees, {int(sizes.sum())} nodes written")


if __name__ == "__main__":
    main()
