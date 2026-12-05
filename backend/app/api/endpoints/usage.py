from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import Subscription, Invoice, InvoiceLineItem
from app.models.enums import InvoiceStatus, LineItemType
from app.services.invoice import calculate_invoice_financials, generate_invoice_for_subscription
from app.services.tax import get_tax_rate_for_country
from app.services.audit import create_audit_log

router = APIRouter(prefix="/subscriptions", tags=["Usage Tracking"])


class UsageRecordRequest(BaseModel):
    description: str = Field(..., example="API Calls Overage (10,000 requests)")
    quantity: int = Field(default=1, ge=1)
    unit_price: Decimal = Field(..., gt=0)


@router.post("/{subscription_id}/usage", status_code=status.HTTP_201_CREATED)
def record_usage_charge(
    subscription_id: str,
    payload: UsageRecordRequest,
    db: Session = Depends(get_db)
):
    """
    Record a metered usage charge against a subscription's latest unpaid invoice
    (or generate a new invoice if none exists), recalculating tax and total.
    """
    sub = db.query(Subscription).filter(Subscription.id == subscription_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail=f"Subscription '{subscription_id}' not found.")

    usage_amount = round(Decimal(str(payload.unit_price)) * payload.quantity, 2)

    # Find latest unpaid invoice or create one
    invoice = (
        db.query(Invoice)
        .filter(Invoice.subscription_id == subscription_id, Invoice.status == InvoiceStatus.UNPAID)
        .order_by(Invoice.created_at.desc())
        .first()
    )
    if not invoice:
        invoice = generate_invoice_for_subscription(db=db, subscription_id=subscription_id)

    line_item = InvoiceLineItem(
        invoice_id=invoice.id,
        description=f"Usage: {payload.description} (x{payload.quantity})",
        amount=usage_amount,
        line_item_type=LineItemType.USAGE,
        metadata_json={"quantity": payload.quantity, "unit_price": float(payload.unit_price)}
    )
    db.add(line_item)

    new_subtotal = Decimal(str(invoice.subtotal)) + usage_amount
    tax_rate = get_tax_rate_for_country(sub.customer.country if sub.customer else None)
    sub_val, tax_val, tot_val = calculate_invoice_financials(new_subtotal, tax_rate=tax_rate)

    invoice.subtotal = sub_val
    invoice.tax_amount = tax_val
    invoice.total_amount = tot_val
    invoice.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(invoice)

    create_audit_log(
        db=db,
        entity_type="invoice",
        entity_id=invoice.id,
        action="usage_recorded",
        old_value=None,
        new_value={
            "invoice_number": invoice.invoice_number,
            "usage_amount": float(usage_amount),
            "new_total": float(invoice.total_amount),
            "description": payload.description
        },
        performed_by="usage_tracker",
        customer_id=invoice.customer_id,
        subscription_id=subscription_id
    )

    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "usage_amount": float(usage_amount),
        "new_subtotal": float(invoice.subtotal),
        "new_tax_amount": float(invoice.tax_amount),
        "new_total_amount": float(invoice.total_amount),
    }
