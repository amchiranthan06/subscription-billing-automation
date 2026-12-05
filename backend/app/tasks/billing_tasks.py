"""
Celery Beat scheduled tasks for automated billing cycle renewals,
invoice generation, and dunning payment retries.
"""
from datetime import datetime, timezone
from app.core.database import SessionLocal
from app.models.models import Subscription
from app.models.enums import SubscriptionStatus
from app.services.billing_cycle import generate_billing_cycle
from app.services.invoice import generate_invoice_for_subscription
from app.services.dunning import run_dunning_batch
from app.tasks.celery_app import celery_app


@celery_app.task(name="app.tasks.billing_tasks.process_due_billing_cycles")
def process_due_billing_cycles():
    """
    Find active subscriptions whose current period end_date has passed,
    generate the next billing cycle, and trigger invoice generation.
    """
    db = SessionLocal()
    processed = 0
    try:
        now = datetime.now(timezone.utc)
        due_subs = (
            db.query(Subscription)
            .filter(
                Subscription.status == SubscriptionStatus.ACTIVE,
                Subscription.end_date <= now
            )
            .all()
        )
        for sub in due_subs:
            cycle = generate_billing_cycle(db, sub.id)
            generate_invoice_for_subscription(db, sub.id, billing_cycle_id=cycle.id)
            processed += 1
        return {"processed_subscriptions": processed}
    finally:
        db.close()


@celery_app.task(name="app.tasks.billing_tasks.run_scheduled_dunning_retries")
def run_scheduled_dunning_retries():
    """Run automated dunning retry batch across past-due unpaid invoices."""
    db = SessionLocal()
    try:
        return run_dunning_batch(db)
    finally:
        db.close()
