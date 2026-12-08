"""Request and response shapes of the API."""

from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MAX_AMOUNT = 1_000_000_000_000  # one lakh crore: far above any real UPI payment, but keeps the maths finite


class TxType(str, Enum):
    PAYMENT = "PAYMENT"
    TRANSFER = "TRANSFER"


class TransactionIn(BaseModel):
    """One transaction, described by what the sender and receiver balances were before and after."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    type: TxType = Field(default=TxType.PAYMENT, description="PAYMENT to a merchant, or TRANSFER to a person")
    amount: float = Field(gt=0, le=MAX_AMOUNT, description="Amount sent, in rupees")
    oldbalanceOrg: float = Field(ge=0, le=MAX_AMOUNT, description="Sender balance before")
    newbalanceOrig: float = Field(ge=0, le=MAX_AMOUNT, description="Sender balance after")
    oldbalanceDest: float = Field(ge=0, le=MAX_AMOUNT, description="Receiver balance before")
    newbalanceDest: float = Field(ge=0, le=MAX_AMOUNT, description="Receiver balance after")
    hour: int | None = Field(default=None, ge=0, le=23, description="Hour of the day (0-23). Defaults to the current hour in India.")


class RuleHit(BaseModel):
    id: str
    title: str
    detail: str


class Signal(BaseModel):
    feature: str
    label: str
    value: float | int
    share: float = Field(description="Share (0-1) of the total influence among all signals")
    direction: Literal["high", "low", "typical"]
    explanation: str


class PredictionOut(BaseModel):
    verdict: Literal["safe", "review", "fraud"]
    is_fraud: bool
    risk_score: float = Field(ge=0, le=1)
    model_probability: float = Field(ge=0, le=1)
    decision_source: Literal["rules", "model"]
    rules: list[RuleHit]
    signals: list[Signal]
    metrics: dict[str, float | int]
    advice: list[str]
    features: dict[str, float | int | str]
