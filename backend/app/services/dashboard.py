"""
Dashboard service: calculates all subscription business metrics.
Covers: Total Customers, MRR, Churn Rate, Trial Conversion Rate,
        Revenue by Plan, and Subscription Status Counts.
"""
from decimal import Decimal
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.models import Customer, Subscription, Plan, Payment, Invoice
from app.models.enums import SubscriptionStatus, BillingInterval, PaymentStatus


# ─────────────────────────────────────────────
# 1. Total Customers
# ─────────────────────────────────────────────
def get_total_customers(db: Session) -> int:
    """Count all customer records."""
    return db.query(func.count(Customer.id)).scalar() or 0


# ─────────────────────────────────────────────
# 2. Subscription Status Counts
# ─────────────────────────────────────────────
def get_subscription_status_counts(db: Session) -> Dict[str, int]:
    """
    Count subscriptions grouped by status.
    Returns: { trial, active, past_due, cancelled, paused }
    """
    rows = (
        db.query(Subscription.status, func.count(Subscription.id))
        .group_by(Subscription.status)
        .all()
    )
    counts = {
        "trial": 0,
        "active": 0,
        "past_due": 0,
        "cancelled": 0,
        "paused": 0,
    }
    for status, count in rows:
        key = status.value if hasattr(status, "value") else str(status)
        counts[key] = count
    return counts


# ─────────────────────────────────────────────
# 3. MRR — Monthly Recurring Revenue
# ─────────────────────────────────────────────
def get_mrr(db: Session) -> Decimal:
    """
    Sum monthly-equivalent plan prices for all active/trial/past_due subscriptions.
    - Monthly plans: plan.price counted directly.
    - Annual plans: plan.price / 12 (annualized to monthly).
    """
    active_statuses = [
        SubscriptionStatus.ACTIVE,
        SubscriptionStatus.TRIAL,
        SubscriptionStatus.PAST_DUE,
    ]

    rows = (
        db.query(Plan.price, Plan.billing_interval, func.count(Subscription.id))
        .join(Subscription, Subscription.plan_id == Plan.id)
        .filter(Subscription.status.in_(active_statuses))
        .group_by(Plan.id, Plan.price, Plan.billing_interval)
        .all()
    )

    mrr = Decimal("0.00")
    for price, interval, count in rows:
        plan_price = Decimal(str(price))
        if interval == BillingInterval.ANNUAL:
            mrr += round(plan_price / 12, 2) * count
        else:
            mrr += plan_price * count

    return round(mrr, 2)


# ─────────────────────────────────────────────
# 4. Revenue by Plan
# ─────────────────────────────────────────────
def get_revenue_by_plan(db: Session) -> List[Dict[str, Any]]:
    """
    Group active/trial/past_due subscriptions by plan and return
    plan name + total monthly revenue contribution.
    """
    active_statuses = [
        SubscriptionStatus.ACTIVE,
        SubscriptionStatus.TRIAL,
        SubscriptionStatus.PAST_DUE,
    ]

    rows = (
        db.query(Plan.name, Plan.price, Plan.billing_interval, func.count(Subscription.id))
        .join(Subscription, Subscription.plan_id == Plan.id)
        .filter(Subscription.status.in_(active_statuses))
        .group_by(Plan.id, Plan.name, Plan.price, Plan.billing_interval)
        .all()
    )

    result = []
    for plan_name, price, interval, count in rows:
        plan_price = Decimal(str(price))
        monthly = round(plan_price / 12, 2) if interval == BillingInterval.ANNUAL else plan_price
        revenue = round(monthly * count, 2)
        result.append({
            "plan": plan_name,
            "subscriber_count": count,
            "revenue": float(revenue),
            "billing_interval": interval.value if hasattr(interval, "value") else str(interval),
        })

    # Sort by revenue descending
    result.sort(key=lambda x: x["revenue"], reverse=True)
    return result


# ─────────────────────────────────────────────
# 5. Churn Rate
# ─────────────────────────────────────────────
def get_churn_rate(db: Session) -> Dict[str, Any]:
    """
    Churn Rate = (Cancelled Subscriptions / Total Subscriptions) × 100
    """
    total = db.query(func.count(Subscription.id)).scalar() or 0
    cancelled = (
        db.query(func.count(Subscription.id))
        .filter(Subscription.status == SubscriptionStatus.CANCELLED)
        .scalar() or 0
    )
    rate = round((cancelled / total * 100), 2) if total > 0 else 0.0
    return {
        "total_subscriptions": total,
        "cancelled_subscriptions": cancelled,
        "churn_rate_percent": rate,
    }


# ─────────────────────────────────────────────
# 6. Trial Conversion Rate
# ─────────────────────────────────────────────
def get_trial_conversion_rate(db: Session) -> Dict[str, Any]:
    """
    Trial Conversion Rate = (Subscriptions that moved from trial → active) / Total trial starters × 100.
    Approximated as: active subs with trial_start set = converted trials.
    Total trials = active-with-trial + currently-in-trial.
    """
    # Subscriptions that started on trial (had a trial_start set)
    total_trial_starters = (
        db.query(func.count(Subscription.id))
        .filter(Subscription.trial_start.isnot(None))
        .scalar() or 0
    )

    # Converted = had trial, now active
    converted = (
        db.query(func.count(Subscription.id))
        .filter(
            Subscription.trial_start.isnot(None),
            Subscription.status == SubscriptionStatus.ACTIVE
        )
        .scalar() or 0
    )

    rate = round((converted / total_trial_starters * 100), 2) if total_trial_starters > 0 else 0.0

    return {
        "total_trial_starters": total_trial_starters,
        "converted_to_paid": converted,
        "conversion_rate_percent": rate,
    }


# ─────────────────────────────────────────────
# 7. Dashboard Summary (all-in-one)
# ─────────────────────────────────────────────
def get_dashboard_summary(db: Session) -> Dict[str, Any]:
    """
    Returns a single consolidated summary object for the dashboard overview card.
    """
    status_counts = get_subscription_status_counts(db)
    churn = get_churn_rate(db)
    trial_conv = get_trial_conversion_rate(db)
    mrr = get_mrr(db)

    return {
        "total_customers": get_total_customers(db),
        "active_subscriptions": status_counts.get("active", 0),
        "trial_subscriptions": status_counts.get("trial", 0),
        "past_due_subscriptions": status_counts.get("past_due", 0),
        "cancelled_subscriptions": status_counts.get("cancelled", 0),
        "paused_subscriptions": status_counts.get("paused", 0),
        "mrr": float(mrr),
        "churn_rate_percent": churn["churn_rate_percent"],
        "trial_conversion_rate_percent": trial_conv["conversion_rate_percent"],
        "total_subscriptions": churn["total_subscriptions"],
    }


# ─────────────────────────────────────────────
# 8. Subscription Metrics (detailed)
# ─────────────────────────────────────────────
def get_subscription_metrics(db: Session) -> Dict[str, Any]:
    """
    Returns detailed subscription breakdown used for charts and status panels.
    """
    status_counts = get_subscription_status_counts(db)
    total = sum(status_counts.values())

    def pct(val):
        return round(val / total * 100, 1) if total > 0 else 0.0

    return {
        "status_breakdown": [
            {"status": "Active", "count": status_counts["active"], "percent": pct(status_counts["active"]), "color": "#10B981"},
            {"status": "Trial", "count": status_counts["trial"], "percent": pct(status_counts["trial"]), "color": "#6366F1"},
            {"status": "Past Due", "count": status_counts["past_due"], "percent": pct(status_counts["past_due"]), "color": "#F59E0B"},
            {"status": "Cancelled", "count": status_counts["cancelled"], "percent": pct(status_counts["cancelled"]), "color": "#EF4444"},
            {"status": "Paused", "count": status_counts["paused"], "percent": pct(status_counts["paused"]), "color": "#94A3B8"},
        ],
        "total_subscriptions": total,
        "churn_rate": get_churn_rate(db),
        "trial_conversion": get_trial_conversion_rate(db),
    }
