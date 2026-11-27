from datetime import datetime, timezone, timedelta
from decimal import Decimal
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session

from app.models.models import Invoice, Payment, Subscription
from app.models.enums import InvoiceStatus, PaymentStatus, SubscriptionStatus
from app.services.audit import create_audit_log
from app.services.payment import process_mock_payment
from app.services.state_machine import transition_subscription, InvalidStateTransitionError

MAX_DUNNING_RETRIES = 3
RETRY_SCHEDULE_DAYS = [1, 3, 7]


def _get_failed_attempts_count(db: Session, invoice_id: str) -> int:
    """Count failed payment attempts for a given invoice."""
    return (
        db.query(Payment)
        .filter(
            Payment.invoice_id == invoice_id,
            Payment.status == PaymentStatus.FAILED
        )
        .count()
    )


def _compute_next_retry_at(failed_attempts: int, last_attempt_at: Optional[datetime]) -> Optional[datetime]:
    """Compute next scheduled retry timestamp based on RETRY_SCHEDULE_DAYS."""
    if failed_attempts >= MAX_DUNNING_RETRIES:
        return None
    base_time = last_attempt_at or datetime.now(timezone.utc)
    day_offset = RETRY_SCHEDULE_DAYS[min(failed_attempts, len(RETRY_SCHEDULE_DAYS) - 1)]
    return base_time + timedelta(days=day_offset)


def get_dunning_queue(db: Session) -> List[Dict[str, Any]]:
    """
    Returns all unpaid invoices that have failed payment attempts or belong to
    past_due subscriptions, enriched with retry counts and dunning eligibility.
    """
    unpaid_invoices = (
        db.query(Invoice)
        .filter(Invoice.status == InvoiceStatus.UNPAID)
        .order_by(Invoice.created_at.desc())
        .all()
    )

    queue: List[Dict[str, Any]] = []
    for inv in unpaid_invoices:
        sub = inv.subscription
        failed_payments = (
            db.query(Payment)
            .filter(
                Payment.invoice_id == inv.id,
                Payment.status == PaymentStatus.FAILED
            )
            .order_by(Payment.created_at.desc())
            .all()
        )
        failed_count = len(failed_payments)
        is_past_due = sub is not None and sub.status == SubscriptionStatus.PAST_DUE

        if failed_count == 0 and not is_past_due:
            continue

        last_failure = failed_payments[0] if failed_payments else None
        remaining = max(0, MAX_DUNNING_RETRIES - failed_count)
        next_retry_at = _compute_next_retry_at(
            failed_count,
            last_failure.created_at if last_failure else inv.updated_at
        )

        queue.append({
            "invoice_id": inv.id,
            "invoice_number": inv.invoice_number,
            "customer_id": inv.customer_id,
            "customer_name": inv.customer.name if inv.customer else None,
            "subscription_id": inv.subscription_id,
            "subscription_status": sub.status.value if sub else None,
            "amount_due": float(inv.total_amount),
            "currency": inv.currency or "USD",
            "retry_count": failed_count,
            "max_retries": MAX_DUNNING_RETRIES,
            "remaining_retries": remaining,
            "eligible_for_retry": remaining > 0 and (sub is None or sub.status != SubscriptionStatus.CANCELLED),
            "last_failure_reason": last_failure.failure_reason if last_failure else None,
            "next_retry_at": next_retry_at,
        })

    return queue


def retry_invoice_payment(
    db: Session,
    invoice_id: str,
    force_status: Optional[str] = None,
    performed_by: str = "dunning_engine"
) -> Dict[str, Any]:
    """
    Executes a dunning payment retry for an unpaid invoice:
    - Validates invoice is UNPAID and subscription is not already CANCELLED.
    - If MAX_DUNNING_RETRIES already exhausted, cancels past_due subscription.
    - Otherwise processes a mock payment attempt and records retry_count.
    - On success: Invoice -> PAID, Subscription (past_due) -> ACTIVE.
    - On failure: Increments retry_count; if this hits MAX_DUNNING_RETRIES,
      transitions Subscription (past_due) -> CANCELLED.
    """
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise ValueError(f"Invoice '{invoice_id}' not found.")

    if invoice.status != InvoiceStatus.UNPAID:
        raise ValueError(
            f"Invoice '{invoice.invoice_number}' has status '{invoice.status.value}' and cannot be retried."
        )

    subscription = invoice.subscription
    if subscription and subscription.status == SubscriptionStatus.CANCELLED:
        raise ValueError(
            f"Subscription '{subscription.id}' is already cancelled; dunning retries stopped."
        )

    existing_failures = _get_failed_attempts_count(db, invoice.id)

    # Check if retries are already exhausted prior to attempt
    if existing_failures >= MAX_DUNNING_RETRIES:
        if subscription and subscription.status == SubscriptionStatus.PAST_DUE:
            try:
                transition_subscription(
                    db=db,
                    subscription=subscription,
                    target_status=SubscriptionStatus.CANCELLED,
                    reason=f"Dunning retries exhausted ({MAX_DUNNING_RETRIES}/{MAX_DUNNING_RETRIES})"
                )
            except InvalidStateTransitionError:
                subscription.status = SubscriptionStatus.CANCELLED
                db.commit()

        create_audit_log(
            db=db,
            entity_type="invoice",
            entity_id=invoice.id,
            action="dunning_exhausted",
            old_value={"retry_count": existing_failures},
            new_value={"subscription_status": subscription.status.value if subscription else None},
            performed_by=performed_by,
            customer_id=invoice.customer_id,
            subscription_id=invoice.subscription_id
        )

        return {
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "outcome": "exhausted",
            "retry_attempt": existing_failures,
            "max_retries": MAX_DUNNING_RETRIES,
            "payment_reference": None,
            "invoice_status": invoice.status.value,
            "subscription_status": subscription.status.value if subscription else None,
            "message": f"Max retries ({MAX_DUNNING_RETRIES}) exhausted. Subscription cancelled."
        }

    attempt_number = existing_failures + 1

    # Process payment attempt via mock gateway
    payment_result = process_mock_payment(
        db=db,
        invoice_id=invoice.id,
        amount=Decimal(str(invoice.total_amount)),
        payment_method="credit_card",
        force_status=force_status
    )

    # Update retry_count on the newly created payment record
    payment = (
        db.query(Payment)
        .filter(Payment.id == payment_result["payment_id"])
        .first()
    )
    if payment:
        payment.retry_count = attempt_number
        db.commit()

    db.refresh(invoice)
    if subscription:
        db.refresh(subscription)

    is_success = payment_result["status"] == PaymentStatus.SUCCESS.value

    if is_success:
        create_audit_log(
            db=db,
            entity_type="payment",
            entity_id=payment_result["payment_id"],
            action="dunning_recovery_success",
            old_value={"retry_attempt": attempt_number - 1},
            new_value={
                "retry_attempt": attempt_number,
                "payment_reference": payment_result["payment_reference"],
                "invoice_status": invoice.status.value,
                "subscription_status": subscription.status.value if subscription else None
            },
            performed_by=performed_by,
            customer_id=invoice.customer_id,
            subscription_id=invoice.subscription_id
        )
        return {
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "outcome": "recovered",
            "retry_attempt": attempt_number,
            "max_retries": MAX_DUNNING_RETRIES,
            "payment_reference": payment_result["payment_reference"],
            "invoice_status": invoice.status.value,
            "subscription_status": subscription.status.value if subscription else None,
            "message": f"Dunning retry #{attempt_number} succeeded. Invoice paid and subscription active."
        }

    # Payment failed again: check if max retries now reached
    sub_cancelled = False
    if attempt_number >= MAX_DUNNING_RETRIES and subscription and subscription.status == SubscriptionStatus.PAST_DUE:
        try:
            transition_subscription(
                db=db,
                subscription=subscription,
                target_status=SubscriptionStatus.CANCELLED,
                reason=f"Dunning failed on final attempt ({attempt_number}/{MAX_DUNNING_RETRIES})"
            )
            sub_cancelled = True
        except InvalidStateTransitionError:
            subscription.status = SubscriptionStatus.CANCELLED
            db.commit()
            sub_cancelled = True
        db.refresh(subscription)

    create_audit_log(
        db=db,
        entity_type="payment",
        entity_id=payment_result["payment_id"],
        action="dunning_retry_failed",
        old_value={"retry_attempt": attempt_number - 1},
        new_value={
            "retry_attempt": attempt_number,
            "max_retries": MAX_DUNNING_RETRIES,
            "subscription_cancelled": sub_cancelled,
            "subscription_status": subscription.status.value if subscription else None
        },
        performed_by=performed_by,
        customer_id=invoice.customer_id,
        subscription_id=invoice.subscription_id
    )

    outcome = "exhausted" if sub_cancelled else "failed"
    msg = (
        f"Final retry #{attempt_number} failed. Max retries reached — subscription cancelled."
        if sub_cancelled
        else f"Dunning retry #{attempt_number} failed. {MAX_DUNNING_RETRIES - attempt_number} retries remaining."
    )

    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "outcome": outcome,
        "retry_attempt": attempt_number,
        "max_retries": MAX_DUNNING_RETRIES,
        "payment_reference": payment_result["payment_reference"],
        "invoice_status": invoice.status.value,
        "subscription_status": subscription.status.value if subscription else None,
        "message": msg
    }


def run_dunning_batch(
    db: Session,
    force_status: Optional[str] = None,
    performed_by: str = "dunning_batch"
) -> Dict[str, Any]:
    """
    Processes all eligible unpaid invoices in the dunning queue.
    """
    queue = get_dunning_queue(db)
    eligible_items = [item for item in queue if item["eligible_for_retry"]]

    results = []
    recovered_count = 0
    failed_count = 0
    cancelled_count = 0

    for item in eligible_items:
        res = retry_invoice_payment(
            db=db,
            invoice_id=item["invoice_id"],
            force_status=force_status,
            performed_by=performed_by
        )
        results.append(res)
        if res["outcome"] == "recovered":
            recovered_count += 1
        elif res["outcome"] == "exhausted":
            cancelled_count += 1
        else:
            failed_count += 1

    return {
        "processed_count": len(results),
        "recovered_count": recovered_count,
        "failed_count": failed_count,
        "cancelled_count": cancelled_count,
        "results": results
    }
