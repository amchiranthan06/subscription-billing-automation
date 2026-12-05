import os
import sys
import unittest
from decimal import Decimal
from datetime import datetime, timezone, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base
from app.models.models import Customer, Plan, Subscription
from app.models.enums import BillingInterval, SubscriptionStatus, InvoiceStatus
from app.services.invoice import generate_invoice_for_subscription
from app.services.tax import get_tax_rate_for_country, get_tax_summary_report
from app.services.payment import process_mock_payment
from app.services.refund import process_refund, list_refunds
from app.api.endpoints.usage import record_usage_charge, UsageRecordRequest


class TestTaxRefundUsage(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        self.Session = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

        self.customer_in = Customer(name="India Cust", email="in@test.com", country="IN")
        self.customer_gb = Customer(name="UK Cust", email="gb@test.com", country="GB")
        self.plan = Plan(
            name="Pro Plan",
            code="pro-tax",
            price=Decimal("100.00"),
            billing_interval=BillingInterval.MONTHLY,
            trial_days=0,
            is_active=True
        )
        self.db.add_all([self.customer_in, self.customer_gb, self.plan])
        self.db.commit()

        now = datetime.now(timezone.utc)
        self.sub_in = Subscription(
            customer_id=self.customer_in.id,
            plan_id=self.plan.id,
            status=SubscriptionStatus.ACTIVE,
            start_date=now - timedelta(days=15),
            end_date=now + timedelta(days=15),
        )
        self.sub_gb = Subscription(
            customer_id=self.customer_gb.id,
            plan_id=self.plan.id,
            status=SubscriptionStatus.ACTIVE,
            start_date=now,
            end_date=now + timedelta(days=30),
        )
        self.db.add_all([self.sub_in, self.sub_gb])
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_regional_tax_rates_and_summary(self):
        """Test: India gets 18% GST, UK gets 20% VAT, and tax summary aggregates both."""
        self.assertEqual(get_tax_rate_for_country("IN"), Decimal("0.18"))
        self.assertEqual(get_tax_rate_for_country("GB"), Decimal("0.20"))

        inv_in = generate_invoice_for_subscription(self.db, self.sub_in.id)
        inv_gb = generate_invoice_for_subscription(self.db, self.sub_gb.id)

        self.assertEqual(inv_in.tax_amount, Decimal("18.00"))
        self.assertEqual(inv_in.total_amount, Decimal("118.00"))
        self.assertEqual(inv_gb.tax_amount, Decimal("20.00"))
        self.assertEqual(inv_gb.total_amount, Decimal("120.00"))

        summary = get_tax_summary_report(self.db)
        self.assertEqual(summary["total_invoices"], 2)
        self.assertAlmostEqual(summary["total_tax_collected"], 38.00, places=2)

    def test_full_refund_and_cancellation(self):
        """Test: Full refund voids invoice, marks payment refunded, and cancels subscription."""
        inv = generate_invoice_for_subscription(self.db, self.sub_in.id)
        process_mock_payment(self.db, invoice_id=inv.id, force_status="success")

        res = process_refund(
            self.db,
            invoice_id=inv.id,
            reason="Cancelled within guarantee",
            cancel_subscription=True
        )
        self.db.refresh(inv)
        self.db.refresh(self.sub_in)

        self.assertEqual(res["refund_amount"], 118.00)
        self.assertEqual(inv.status, InvoiceStatus.VOID)
        self.assertEqual(self.sub_in.status, SubscriptionStatus.CANCELLED)
        self.assertEqual(len(list_refunds(self.db)), 1)

    def test_unused_period_prorated_refund(self):
        """Test: Prorated refund computes unused half of 30-day cycle (~50%)."""
        inv = generate_invoice_for_subscription(self.db, self.sub_in.id)
        process_mock_payment(self.db, invoice_id=inv.id, force_status="success")

        res = process_refund(self.db, invoice_id=inv.id, prorate_unused=True)
        # 15 days remaining out of 30 -> ~50% of 118.00 = 59.00 (or 14/30 depending on seconds)
        self.assertGreater(res["refund_amount"], 50.0)
        self.assertLess(res["refund_amount"], 65.0)

    def test_usage_charge_updates_invoice(self):
        """Test: Recording usage charge appends USAGE line item and recalculates tax & total."""
        inv = generate_invoice_for_subscription(self.db, self.sub_gb.id)
        res = record_usage_charge(
            subscription_id=self.sub_gb.id,
            payload=UsageRecordRequest(description="API Overage", quantity=2, unit_price=Decimal("25.00")),
            db=self.db
        )
        # New subtotal = 100 + 50 = 150; GB VAT 20% = 30; Total = 180
        self.assertEqual(res["new_subtotal"], 150.00)
        self.assertEqual(res["new_tax_amount"], 30.00)
        self.assertEqual(res["new_total_amount"], 180.00)


if __name__ == "__main__":
    unittest.main()
