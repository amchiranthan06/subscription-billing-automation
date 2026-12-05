"""
Refund Processing Engine:
Calculates unused-period refunds on cancellations, records refund line items
against the relevant invoice, updates payment status to REFUNDED, and logs audit trail.
"""
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session

from app.models.models import Invoice, InvoiceLineItem, Payment, Subscription
from app.models.enums import InvoiceStatus, PaymentStatus, LineItemType, SubscriptionStatus
from app.services.audit import create_audit_log
from app.services.state_machine import transition_subscription, InvalidStateTransitionError


def calculate_unused_period_refund(
    subscription: Subscription,
    total_paid: Decimal,
    reference_date: Optional[datetime] = None
) -> Dict[str, Any]:
    """Calculate prorated unused-period refund for a subscription."""
    now = reference_date or datetime.now(timezone.utc)
    start_dt = subscription.start_date
    end_dt = subscription.end_date

    if start_dt.tzinfo is None:
        start_dt = start_dt.replace(tzinfo=timezone.utc)
    if end_dt.tzinfo is None:
        end_dt = end_dt.replace(tzinfo=timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)

    total_days = max(1, (end_dt - start_dt).days)
    remaining_days = max(0, (end_dt - now).days)
    ratio = Decimal(remaining_days) / Decimal(total_days)
    refund_amount = round(Decimal(str(total_paid)) * ratio, 2)

    return {
        "total_days": total_days,
        "remaining_days": remaining_days,
        "refund_amount": refund_amount,
    }


def process_refund(
    db: Session,
    invoice_id: str,
    amount: Optional[Decimal] = None,
    reason: str = "Customer cancellation refund",
    prorate_unused: bool = False,
    cancel_subscription: bool = False,
    performed_by: str = "refund_service"
) -> Dict[str, Any]:
    """
    Process a refund for a paid invoice:
    - Computes full or unused-period prorated refund amount.
    - Records a negative refund line item on the invoice.
    - Updates associated Payment status -> REFUNDED.
    - Marks Invoice -> VOID on full refund.
    - Optionally cancels the linked subscription.
    """
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise ValueError(f"Invoice '{invoice_id}' not found.")

    if invoice.status == InvoiceStatus.VOID:
        raise ValueError(f"Invoice '{invoice.invoice_number}' is already void/refunded.")
    if invoice.status != InvoiceStatus.PAID:
        raise ValueError(f"Only PAID invoices can be refunded (current status: '{invoice.status.value}').")

    invoice_total = Decimal(str(invoice.total_amount))
    subscription = invoice.subscription

    if amount is not None:
        refund_amount = round(Decimal(str(amount)), 2)
    elif prorate_unused and subscription is not None:
        calc = calculate_unused_period_refund(subscription, invoice_total)
        refund_amount = calc["refund_amount"]
    else:
        refund_amount = invoice_total

    if refund_amount <= 0:
        raise ValueError("Refund amount must be greater than 0.")
    if refund_amount > invoice_total:
        raise ValueError(f"Refund amount ({refund_amount}) cannot exceed invoice total ({invoice_total}).")

    now = datetime.now(timezone.utc)

    # Record refund line item on invoice
    refund_item = InvoiceLineItem(
        invoice_id=invoice.id,
        description=f"Refund: {reason}",
        amount=-refund_amount,
        line_item_type=LineItemType.PRORATION_CREDIT,
        metadata_json={"reason": reason, "refunded_at": now.isoformat()}
    )
    db.add(refund_item)

    # Update latest successful payment
    payment = (
        db.query(Payment)
        .filter(Payment.invoice_id == invoice.id, Payment.status == PaymentStatus.SUCCESS)
        .order_by(Payment.created_at.desc())
        .first()
    )
    if payment:
        payment.status = PaymentStatus.REFUNDED
        payment.updated_at = now

    # Mark invoice void if full refund
    is_full = refund_amount >= invoice_total
    if is_full:
        invoice.status = InvoiceStatus.VOID
    invoice.updated_at = now

    # Optionally cancel subscription
    if cancel_subscription and subscription and subscription.status != SubscriptionStatus.CANCELLED:
        try:
            transition_subscription(
                db=db,
                subscription=subscription,
                target_status=SubscriptionStatus.CANCELLED,
                reason=reason
            )
        except InvalidStateTransitionError:
            subscription.status = SubscriptionStatus.CANCELLED
            subscription.cancelled_at = now

    db.commit()
    db.refresh(invoice)

    create_audit_log(
        db=db,
        entity_type="invoice",
        entity_id=invoice.id,
        action="refund_issued",
        old_value={"invoice_status": "paid", "total_amount": float(invoice_total)},
        new_value={
            "invoice_number": invoice.invoice_number,
            "refund_amount": float(refund_amount),
            "invoice_status": invoice.status.value,
            "reason": reason,
            "payment_reference": payment.payment_reference if payment else None
        },
        performed_by=performed_by,
        customer_id=invoice.customer_id,
        subscription_id=invoice.subscription_id
    )

    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "payment_reference": payment.payment_reference if payment else None,
        "refund_amount": float(refund_amount),
        "invoice_status": invoice.status.value,
        "subscription_status": subscription.status.value if subscription else None,
        "reason": reason,
        "message": f"Refund of ${float(refund_amount):.2f} processed successfully."
    }


def list_refunds(db: Session) -> List[Dict[str, Any]]:
    """List all refunded payments with invoice and customer metadata."""
    refunded_payments = (
        db.query(Payment)
        .filter(Payment.status == PaymentStatus.REFUNDED)
        .order_by(Payment.updated_at.desc())
        .all()
    )

    results = []
    for p in refunded_payments:
        inv = p.invoice
        cust = inv.customer if inv else None
        results.append({
            "id": p.id,
            "payment_reference": p.payment_reference,
            "invoice_id": p.invoice_id,
            "invoice_number": inv.invoice_number if inv else None,
            "customer_name": cust.name if cust else None,
            "amount": float(p.amount),
            "status": p.status.value,
            "refunded_at": p.updated_at or p.created_at,
        })
    return results
