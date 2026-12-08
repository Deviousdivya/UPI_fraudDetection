"""Turns a transaction into the 13 numbers the model was trained on.

The order and the formulas are exactly those of the training notebook (notebook/upi-fraud-detection.ipynb).
"""

from datetime import datetime
from zoneinfo import ZoneInfo

import numpy as np

from .schemas import TransactionIn, TxType

FEATURE_ORDER = [
    "amount",
    "oldbalanceOrg",
    "newbalanceOrig",
    "oldbalanceDest",
    "newbalanceDest",
    "hour",
    "is_night",
    "amount_ratio",
    "sender_balance_change",
    "receiver_balance_change",
    "orig_balance_zero",
    "dest_balance_zero",
    "type_TRANSFER",
]

# Plain-language names used in the "why" section
FEATURE_LABELS = {
    "amount": "Amount",
    "oldbalanceOrg": "Sender balance before",
    "newbalanceOrig": "Sender balance after",
    "oldbalanceDest": "Receiver balance before",
    "newbalanceDest": "Receiver balance after",
    "hour": "Hour of the day",
    "is_night": "Late-night transaction",
    "amount_ratio": "Share of the balance being sent",
    "sender_balance_change": "Money leaving the sender",
    "receiver_balance_change": "Money reaching the receiver",
    "orig_balance_zero": "Sender had an empty account",
    "dest_balance_zero": "Receiver had an empty account",
    "type_TRANSFER": "Transfer to a person",
}

IST = ZoneInfo("Asia/Kolkata")


def current_hour_india() -> int:
    return datetime.now(IST).hour


def build_features(tx: TransactionIn) -> tuple[np.ndarray, dict[str, float | int | str]]:
    """Returns the model input (1 x 13) and a dict with every computed value."""
    hour = tx.hour if tx.hour is not None else current_hour_india()
    sender_change = tx.oldbalanceOrg - tx.newbalanceOrig
    receiver_change = tx.newbalanceDest - tx.oldbalanceDest

    values: dict[str, float | int | str] = {
        "tx_type": tx.type.value,
        "amount": tx.amount,
        "oldbalanceOrg": tx.oldbalanceOrg,
        "newbalanceOrig": tx.newbalanceOrig,
        "oldbalanceDest": tx.oldbalanceDest,
        "newbalanceDest": tx.newbalanceDest,
        "hour": hour,
        "is_night": 1 if hour < 6 else 0,
        "amount_ratio": tx.amount / (tx.oldbalanceOrg + 1.0),
        "sender_balance_change": sender_change,
        "receiver_balance_change": receiver_change,
        "orig_balance_zero": 1 if tx.oldbalanceOrg == 0 else 0,
        "dest_balance_zero": 1 if tx.oldbalanceDest == 0 else 0,
        "type_TRANSFER": 1 if tx.type is TxType.TRANSFER else 0,
    }
    x = np.array([[values[name] for name in FEATURE_ORDER]], dtype=float)
    return x, values
