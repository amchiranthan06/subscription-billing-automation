import os
import sys
import unittest
from decimal import Decimal
from datetime import datetime, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base
from app.models.models import Customer, Plan
from app.models.enums import BillingInterval
from app.schemas.schemas import SubscriptionCreate
from app.api.endpoints.subscriptions import create_subscription, get_subscription_plan_history
from app.api.endpoints.payments import list_failed_payments
from app.api.endpoints.customers import get_customer_billing_history, get_customer_activity_summary
from app.api.endpoints.audit_logs import list_audit_logs
from app.services.invoice import generate_invoice_for_subscription
from app.services.payment import process_mock_payment
from app.services.proration import apply_plan_change_with_proration
from app.services.refund import process_refund


class TestM3Tasks2And3(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        self.Session = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

        self.customer = Customer(name="ABC Company", email="abc@test.com", country="US")
        self.basic = Plan(name="Basic", code="m3-basic", price=Decimal("50.00"),
                          billing_interval=BillingInterval.MONTHLY, trial_days=0, is_active=True)
        self.pro = Plan(name="Pro", code="m3-pro", price=Decimal("100.00"),
                        billing_interval=BillingInterval.MONTHLY, trial_days=0, is_active=True)
        self.db.add_all([self.customer, self.basic, self.pro])
        self.db.commit()

        self.sub = create_subscription(
            sub_in=SubscriptionCreate(customer_id=self.customer.id, plan_id=self.basic.id, start_with_trial=False),
            db=self.db
        )

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_failed_payments_queue_endpoint(self):
        """M3-T2: GET /payments/failed returns failed payments with retry_count & next_retry_at."""
        inv = generate_invoice_for_subscription(self.db, self.sub.id)
        process_mock_payment(self.db, invoice_id=inv.id, force_status="failed")

        failed = list_failed_payments(db=self.db)
        self.assertEqual(len(failed), 1)
        self.assertEqual(failed[0]["invoice_id"], inv.id)
        self.assertEqual(failed[0]["retry_count"], 1)
        self.assertIsNotNone(failed[0]["next_retry_at"])

    def test_customer_billing_history_and_activity_summary(self):
        """M3-T3: Customer timeline & activity summary aggregate invoices, payments, plan changes & refunds."""
        inv1 = generate_invoice_for_subscription(self.db, self.sub.id)
        process_mock_payment(self.db, invoice_id=inv1.id, force_status="success")

        apply_plan_change_with_proration(self.db, self.sub.id, self.pro.id)

        inv2 = generate_invoice_for_subscription(self.db, self.sub.id)
        process_mock_payment(self.db, invoice_id=inv2.id, force_status="failed")

        process_refund(self.db, invoice_id=inv1.id, reason="Test refund")

        timeline = get_customer_billing_history(self.customer.id, db=self.db)
        titles = [e["title"] for e in timeline["events"]]
        self.assertIn("Subscription Created", titles)
        self.assertIn("Invoice Generated", titles)
        self.assertIn("Refund Issued", titles)
        self.assertIn("Payment Failed", titles)

        summary = get_customer_activity_summary(self.customer.id, db=self.db)
        self.assertEqual(summary["total_invoices"], 3)  # inv1 + proration inv + inv2
        self.assertEqual(summary["failed_payments"], 1)
        self.assertEqual(summary["refunds"], 1)

    def test_audit_logs_date_and_customer_filters(self):
        """M3-T3: GET /audit-logs filters by customer_id and date range."""
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        logs = list_audit_logs(
            customer_id=self.customer.id,
            start_date=today,
            end_date=today,
            db=self.db
        )
        self.assertGreaterEqual(len(logs), 1)

        future_logs = list_audit_logs(
            customer_id=self.customer.id,
            start_date="2099-01-01",
            end_date="2099-12-31",
            db=self.db
        )
        self.assertEqual(len(future_logs), 0)

    def test_subscription_history_alias(self):
        """M3-T3: GET /subscriptions/{id}/history returns plan change history."""
        apply_plan_change_with_proration(self.db, self.sub.id, self.pro.id)
        history = get_subscription_plan_history(self.sub.id, db=self.db)
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["from_plan"], "Basic")
        self.assertEqual(history[0]["to_plan"], "Pro")


if __name__ == "__main__":
    unittest.main()
