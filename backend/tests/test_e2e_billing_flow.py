import os
import sys
import unittest
from decimal import Decimal
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base
from app.models.models import Customer, Plan, AuditLog
from app.models.enums import BillingInterval, SubscriptionStatus, InvoiceStatus
from app.schemas.schemas import SubscriptionCreate
from app.api.endpoints.subscriptions import create_subscription
from app.services.billing_cycle import generate_billing_cycle
from app.services.invoice import generate_invoice_for_subscription
from app.services.payment import process_mock_payment
from app.services.dunning import retry_invoice_payment
from app.services.proration import apply_plan_change_with_proration
from app.services.dashboard import get_dashboard_summary
from app.services.refund import process_refund


class TestEndToEndBillingFlow(unittest.TestCase):
    """
    Week 7-8 End-to-End Integration Test across all modules:
    Customer & Plan -> Subscription (Trial) -> Billing Cycle -> Regional Tax Invoice & PDF ->
    Failed Payment Webhook (Active/Trial -> Past Due) -> Dunning Retry Recovery (Past Due -> Active) ->
    Mid-Cycle Plan Upgrade with Proration -> Dashboard Metrics -> Refund & Audit Trail.
    """

    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        self.Session = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_complete_subscription_billing_lifecycle(self):
        # 1. Seed Customer (India 18% GST) & Two Plans
        customer = Customer(name="E2E Corp", email="e2e@corp.in", country="IN", currency="USD")
        basic = Plan(name="Basic", code="e2e-basic", price=Decimal("100.00"),
                     billing_interval=BillingInterval.MONTHLY, trial_days=0, is_active=True)
        pro = Plan(name="Pro", code="e2e-pro", price=Decimal("200.00"),
                   billing_interval=BillingInterval.MONTHLY, trial_days=0, is_active=True)
        self.db.add_all([customer, basic, pro])
        self.db.commit()

        # 2. Create Active Subscription
        sub = create_subscription(
            sub_in=SubscriptionCreate(customer_id=customer.id, plan_id=basic.id, start_with_trial=False),
            db=self.db
        )
        self.assertEqual(sub.status, SubscriptionStatus.ACTIVE)

        # 3. Generate Billing Cycle & Regional Tax Invoice + PDF
        cycle = generate_billing_cycle(self.db, sub.id)
        invoice = generate_invoice_for_subscription(self.db, sub.id, billing_cycle_id=cycle.id)
        self.assertEqual(invoice.tax_amount, Decimal("18.00"))
        self.assertEqual(invoice.total_amount, Decimal("118.00"))
        self.assertTrue(os.path.exists(invoice.pdf_path))

        # 4. Simulate Payment Failure -> Subscription becomes PAST_DUE
        fail_res = process_mock_payment(self.db, invoice_id=invoice.id, force_status="failed")
        self.assertEqual(fail_res["status"], "failed")
        self.db.refresh(sub)
        self.assertEqual(sub.status, SubscriptionStatus.PAST_DUE)

        # 5. Dunning Retry Succeeds -> Invoice PAID, Subscription ACTIVE
        retry_res = retry_invoice_payment(self.db, invoice_id=invoice.id, force_status="success")
        self.assertEqual(retry_res["outcome"], "recovered")
        self.db.refresh(invoice)
        self.db.refresh(sub)
        self.assertEqual(invoice.status, InvoiceStatus.PAID)
        self.assertEqual(sub.status, SubscriptionStatus.ACTIVE)

        # 6. Mid-Cycle Upgrade Basic -> Pro with Proration
        apply_plan_change_with_proration(self.db, sub.id, pro.id)
        self.db.refresh(sub)
        self.assertEqual(sub.plan_id, pro.id)

        # 7. Dashboard Summary reflects live MRR ($200) & 1 Active Sub
        summary = get_dashboard_summary(self.db)
        self.assertEqual(summary["total_customers"], 1)
        self.assertEqual(summary["active_subscriptions"], 1)
        self.assertEqual(summary["mrr"], 200.0)

        # 8. Refund & Cancel Subscription
        refund_res = process_refund(self.db, invoice_id=invoice.id, cancel_subscription=True)
        self.assertEqual(refund_res["invoice_status"], "void")
        self.db.refresh(sub)
        self.assertEqual(sub.status, SubscriptionStatus.CANCELLED)

        # 9. Verify Audit Trail recorded events across lifecycle
        logs = self.db.query(AuditLog).filter(AuditLog.customer_id == customer.id).all()
        actions = {log.action for log in logs}
        self.assertIn("subscription_created", actions)
        self.assertIn("invoice_generated", actions)
        self.assertIn("dunning_recovery_success", actions)
        self.assertIn("plan_changed", actions)
        self.assertIn("refund_issued", actions)


if __name__ == "__main__":
    unittest.main()
