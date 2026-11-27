from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Body, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.schemas import (
    DunningQueueItem,
    DunningRetryRequest,
    DunningRetryResponse,
    DunningBatchResponse
)
from app.services.dunning import (
    get_dunning_queue,
    retry_invoice_payment,
    run_dunning_batch
)

router = APIRouter(prefix="/dunning", tags=["Dunning & Retries (Milestone 2 - Task 4)"])


@router.get("/queue", response_model=list[DunningQueueItem])
def list_dunning_queue(db: Session = Depends(get_db)):
    """
    List all unpaid invoices in the dunning queue (past_due subscriptions or
    invoices with failed payment attempts), including retry counts and eligibility.
    """
    return get_dunning_queue(db)


@router.post("/retry/{invoice_id}", response_model=DunningRetryResponse, status_code=status.HTTP_200_OK)
def retry_invoice(
    invoice_id: str,
    payload: Optional[DunningRetryRequest] = Body(default=None),
    db: Session = Depends(get_db)
):
    """
    Retry payment for a specific unpaid invoice in dunning.
    - Success: Marks invoice paid and transitions subscription past_due -> active.
    - Failure: Increments retry count; cancels subscription on max retries (3).
    """
    force_status = payload.force_status if payload else None
    try:
        return retry_invoice_payment(
            db=db,
            invoice_id=invoice_id,
            force_status=force_status
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Dunning retry failed: {str(e)}"
        )


@router.post("/process-all", response_model=DunningBatchResponse, status_code=status.HTTP_200_OK)
def process_dunning_batch(
    payload: Optional[DunningRetryRequest] = Body(default=None),
    db: Session = Depends(get_db)
):
    """
    Run automated dunning retry batch across all eligible unpaid invoices.
    """
    force_status = payload.force_status if payload else None
    try:
        return run_dunning_batch(db=db, force_status=force_status)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Dunning batch failed: {str(e)}"
        )
