"""Tests run against the real trained model, so they also guard against the pickle and the code drifting apart."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.features import FEATURE_ORDER, build_features  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas import TransactionIn  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:  # the context manager runs the startup that loads the model
        yield c


def body(**over):
    base = {"type": "TRANSFER", "amount": 5000, "oldbalanceOrg": 50000, "newbalanceOrig": 45000, "oldbalanceDest": 10000, "newbalanceDest": 15000, "hour": 14}
    base.update(over)
    return base


# ---------------------------------------------------------------- features
def test_feature_order_and_formulas_match_the_notebook():
    x, v = build_features(TransactionIn(**body()))
    assert x.shape == (1, 13) and len(FEATURE_ORDER) == 13
    assert x[0][FEATURE_ORDER.index("amount_ratio")] == pytest.approx(5000 / 50001)
    assert v["sender_balance_change"] == 5000 and v["receiver_balance_change"] == 5000
    assert v["is_night"] == 0 and v["type_TRANSFER"] == 1 and v["orig_balance_zero"] == 0


def test_night_flag_and_empty_accounts():
    _, v = build_features(TransactionIn(**body(hour=3, oldbalanceOrg=0, newbalanceOrig=0, oldbalanceDest=0)))
    assert v["is_night"] == 1 and v["orig_balance_zero"] == 1 and v["dest_balance_zero"] == 1


# ---------------------------------------------------------------- predictions
def test_ordinary_transfer_is_safe(client):
    r = client.post("/api/predict", json=body())
    assert r.status_code == 200
    data = r.json()
    assert data["verdict"] == "safe" and data["is_fraud"] is False and data["rules"] == []
    assert 0 <= data["model_probability"] < 0.15 and len(data["signals"]) == 5 and data["advice"]


def test_ordinary_merchant_payment_is_not_flagged(client):
    # merchants have no balance in the data (0 before, 0 after); the old rules wrongly called every payment fraud
    r = client.post("/api/predict", json=body(type="PAYMENT", amount=9839.64, oldbalanceOrg=170136, newbalanceOrig=160296.36, oldbalanceDest=0, newbalanceDest=0))
    assert r.json()["verdict"] == "safe" and r.json()["rules"] == []


def test_classic_account_drain_is_fraud(client):
    # the pattern behind most fraud in the data: the whole balance leaves and nothing arrives
    r = client.post("/api/predict", json=body(amount=181, oldbalanceOrg=181, newbalanceOrig=0, oldbalanceDest=0, newbalanceDest=0))
    data = r.json()
    assert data["verdict"] == "fraud" and data["is_fraud"] is True and data["risk_score"] == 1.0
    assert {h["id"] for h in data["rules"]} >= {"receiver_not_updated"}


def test_amount_over_balance_is_flagged(client):
    r = client.post("/api/predict", json=body(amount=90000))
    ids = {h["id"] for h in r.json()["rules"]}
    assert "amount_exceeds_balance" in ids and r.json()["verdict"] == "fraud"


def test_every_rule_that_fires_is_reported(client):
    r = client.post("/api/predict", json=body(amount=1000, oldbalanceOrg=50000, newbalanceOrig=49900, oldbalanceDest=0, newbalanceDest=5000))
    ids = {h["id"] for h in r.json()["rules"]}
    assert {"sender_balance_mismatch", "receiver_over_credited", "money_movement_inconsistent"} <= ids


def test_signal_shares_are_fractions(client):
    data = client.post("/api/predict", json=body()).json()
    assert all(0 <= s["share"] <= 1 for s in data["signals"]) and sum(s["share"] for s in data["signals"]) <= 1.0001


# ---------------------------------------------------------------- validation
@pytest.mark.parametrize("bad", [
    {"amount": 0},
    {"amount": -5},
    {"oldbalanceOrg": -1},
    {"type": "CASH_OUT"},
    {"hour": 24},
    {"amount": "lots"},
    {"surprise": 1},
])
def test_bad_input_is_rejected(client, bad):
    assert client.post("/api/predict", json=body(**bad)).status_code == 422


def test_missing_fields_are_rejected(client):
    assert client.post("/api/predict", json={"type": "TRANSFER", "amount": 10}).status_code == 422


# ---------------------------------------------------------------- the other endpoints
def test_health_and_model_info(client):
    assert client.get("/api/health").json() == {"status": "ok", "model_loaded": True}
    info = client.get("/api/model").json()
    assert info["n_features"] == 13 and info["n_trees"] == 100
    assert info["dataset"]["total_rows"] == 6362620 and len(info["feature_importance"]) == 13
    assert [m["model"] for m in info["comparison"]][-1] == "Random forest"


def test_api_responses_are_not_cached(client):
    assert client.get("/api/health").headers["cache-control"] == "no-store"
    assert client.get("/api/health").headers["x-content-type-options"] == "nosniff"
