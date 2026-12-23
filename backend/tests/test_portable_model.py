"""The NumPy-only copy of the model must score exactly like the original scikit-learn pipeline."""

import numpy as np
import pytest

from app.model import MODEL_PATH, PORTABLE_PATH, PortableForest

joblib = pytest.importorskip("joblib")


def _original():
    try:
        return joblib.load(MODEL_PATH)
    except Exception:  # pickled with scikit-learn 1.2.2; other versions cannot read it
        pytest.skip("the original pickle needs scikit-learn 1.2.2")


def test_portable_matches_original():
    pipe = _original()
    portable = PortableForest(PORTABLE_PATH)
    rng = np.random.default_rng(0)
    x = np.abs(rng.normal(size=(300, 13))) * rng.choice([1, 100, 10_000, 1_000_000], size=(300, 13))
    assert np.allclose(pipe.predict_proba(x), portable.predict_proba(x), atol=1e-6)
    assert (pipe.predict(x) == portable.predict(x)).all()
    assert np.allclose(pipe.named_steps["model"].feature_importances_, portable.feature_importances_)


def test_portable_probabilities_are_valid():
    p = PortableForest(PORTABLE_PATH).predict_proba(np.zeros((2, 13)))
    assert p.shape == (2, 2) and np.allclose(p.sum(axis=1), 1)
