"""Rule-based checks that run before the model.

These are the checks from the original project. Two changes: every rule that fires is reported (the original stopped at
the first), and the checks that look at the receiver's balance only apply to TRANSFERs. A PAYMENT goes to a merchant, and
in the training data merchants have no balance at all (0 before and 0 after), so those checks would flag every payment.
"""

from .schemas import RuleHit, TxType


def _rs(value: float) -> str:
    return f"₹{value:,.2f}"


def evaluate(v: dict) -> list[RuleHit]:
    amount = v["amount"]
    old_sender = v["oldbalanceOrg"]
    sender_change = v["sender_balance_change"]
    receiver_change = v["receiver_balance_change"]
    is_transfer = v["tx_type"] == TxType.TRANSFER.value
    hits: list[RuleHit] = []

    if amount > old_sender:
        hits.append(RuleHit(
            id="amount_exceeds_balance",
            title="Amount is more than the sender has",
            detail=f"{_rs(amount)} was sent from an account holding {_rs(old_sender)}.",
        ))

    if abs(sender_change - amount) > 0.20 * amount:
        hits.append(RuleHit(
            id="sender_balance_mismatch",
            title="Sender's balance did not change by the amount sent",
            detail=f"The sender's balance fell by {_rs(sender_change)}, but {_rs(amount)} was sent (more than a 20% gap).",
        ))

    if not is_transfer:
        return hits

    if receiver_change > amount:
        hits.append(RuleHit(
            id="receiver_over_credited",
            title="Receiver was credited more than was sent",
            detail=f"The receiver's balance rose by {_rs(receiver_change)}, but only {_rs(amount)} was sent.",
        ))

    if receiver_change == 0:
        hits.append(RuleHit(
            id="receiver_not_updated",
            title="Receiver's balance did not change",
            detail="Money left the sender but nothing arrived in the receiving account.",
        ))
    elif receiver_change < 0.70 * amount:
        hits.append(RuleHit(
            id="receiver_under_credited",
            title="Receiver was credited much less than was sent",
            detail=f"Only {_rs(receiver_change)} reached the receiver out of {_rs(amount)} (less than 70%).",
        ))

    total_movement = sender_change + receiver_change
    expected_total = 2 * amount
    if abs(total_movement - expected_total) > 0.30 * expected_total:
        hits.append(RuleHit(
            id="money_movement_inconsistent",
            title="Money movement does not add up",
            detail=f"The sender lost {_rs(sender_change)} and the receiver gained {_rs(receiver_change)}; "
                   f"a normal transfer moves about {_rs(expected_total)} in total (within 30%).",
        ))
    return hits
