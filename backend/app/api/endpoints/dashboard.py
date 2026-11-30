from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.schemas import (
    DashboardSummary,
    RevenuePlanItem,
    SubscriptionMetrics,
)
from app.services.dashboard import (
    get_dashboard_summary,
    get_revenue_by_plan,
    get_subscription_metrics,
)

router = APIRouter(prefix="/dashboard", tags=["Admin Dashboard (Milestone 3 - Task 1)"])


@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary(db: Session = Depends(get_db)):
    """
    Admin dashboard summary card.
    Returns: Total Customers, Active/Trial/PastDue/Cancelled subscriptions, MRR, Churn Rate, Trial Conversion Rate.
    """
    return get_dashboard_summary(db)


@router.get("/revenue-by-plan", response_model=list[RevenuePlanItem])
def revenue_by_plan(db: Session = Depends(get_db)):
    """
    Revenue grouped by subscription plan.
    Used for pie/bar charts showing which plans contribute most to MRR.
    """
    return get_revenue_by_plan(db)


@router.get("/subscription-metrics", response_model=SubscriptionMetrics)
def subscription_metrics(db: Session = Depends(get_db)):
    """
    Detailed subscription status breakdown with percentages, churn rate, and trial conversion rate.
    """
    return get_subscription_metrics(db)
