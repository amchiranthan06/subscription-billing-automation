from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.models import AuditLog
from app.schemas.schemas import AuditLogResponse

router = APIRouter(prefix="/audit-logs", tags=["Audit Logging (Task 10)"])

@router.get("", response_model=list[AuditLogResponse])
def list_audit_logs(
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    customer_id: Optional[str] = None,
    subscription_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """
    Task 10 / M3-T3 Deliverable:
    View and filter automatically generated audit trail entries by action,
    entity_type, customer_id, subscription_id, and date range (YYYY-MM-DD).
    """
    query = db.query(AuditLog)
    if action:
        query = query.filter(AuditLog.action == action)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if customer_id:
        query = query.filter(AuditLog.customer_id == customer_id)
    if subscription_id:
        query = query.filter(AuditLog.subscription_id == subscription_id)
    if start_date and isinstance(start_date, str):
        try:
            sd = datetime.strptime(start_date.strip(), "%Y-%m-%d")
            query = query.filter(AuditLog.created_at >= sd)
        except ValueError:
            pass
    if end_date and isinstance(end_date, str):
        try:
            ed = datetime.strptime(end_date.strip(), "%Y-%m-%d")
            query = query.filter(AuditLog.created_at <= ed.replace(hour=23, minute=59, second=59))
        except ValueError:
            pass
    return query.order_by(AuditLog.created_at.desc()).limit(limit).all()
