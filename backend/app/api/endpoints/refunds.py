from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.refund import process_refund, list_refunds

router = APIRouter(prefix="/refunds", tags=["Refunds"])


class RefundRequest(BaseModel):
    invoice_id: str
    amount: Optional[Decimal] = None
    reason: str = "Customer cancellation refund"
    prorate_unused: bool = False
    cancel_subscription: bool = False


@router.get("")
def get_refunds(db: Session = Depends(get_db)):
    """List all refunded transactions."""
    return list_refunds(db)


@router.post("/process", status_code=status.HTTP_200_OK)
def issue_refund(payload: RefundRequest, db: Session = Depends(get_db)):
    """
    Process a full or unused-period prorated refund for a paid invoice.
    """
    try:
        return process_refund(
            db=db,
            invoice_id=payload.invoice_id,
            amount=payload.amount,
            reason=payload.reason,
            prorate_unused=payload.prorate_unused,
            cancel_subscription=payload.cancel_subscription
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Refund processing failed: {str(e)}"
        )
