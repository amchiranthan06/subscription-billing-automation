import os
import sys
import unittest
from decimal import Decimal
from datetime import datetime, timezone, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import Base
from app.models.models import Customer, Plan, Subscription, Invoice
from app.models.enums import BillingInterval, SubscriptionStatus, InvoiceStatus
from app.services.payment import process_mock_payment
from app.services.dunning import (
    MAX_DUNNING_RETRIES,
    get_dunning_queue,
    retry_invoice_payment,
    run_dunning_batch
)
from app.api.endpoints.dunning import list_dunning_queue, retry_invoice, process_dunning_batch
from app.schemas.schemas import DunningRetryRequest


class TestDunningManagement(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        self.Session = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

        self.customer = Customer(
            name="Dunning User",
            email="dunning@example.com",
            company_name="Retry Corp"
        )
        self.plan = Plan(
            name="Pro Plan",
            code="pro-dunning",
            price=Decimal("499.00"),
            billing_interval=BillingInterval.MONTHLY,
            trial_days=0,
            is_active=True
        )
        self.db.add_all([self.customer, self.plan])
        self.db.commit()

        now = datetime.now(timezone.utc)
        self.sub = Subscription(
            customer_id=self.customer.id,
            plan_id=self.plan.id,
            status=SubscriptionStatus.ACTIVE,
            start_date=now,
            end_date=now + timedelta(days=30)
        )
        self.db.add(self.sub)
        self.db.commit()

        self.invoice = Invoice(
            invoice_number="INV-202611-9001",
            customer_id=self.customer.id,
            subscription_id=self.sub.id,
            due_date=now + timedelta(days=7),
            subtotal=Decimal("499.00"),
            tax_amount=Decimal("49.90"),
            total_amount=Decimal("548.90"),
            status=InvoiceStatus.UNPAID,
            currency="USD"
        )
        self.db.add(self.invoice)
        self.db.commit()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_failed_payment_enters_dunning_queue(self):
        """Test: Failed payment transitions subscription to past_due and adds invoice to dunning queue."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="failed")
        self.db.refresh(self.sub)
        self.assertEqual(self.sub.status, SubscriptionStatus.PAST_DUE)

        queue = list_dunning_queue(db=self.db)
        self.assertEqual(len(queue), 1)
        self.assertEqual(queue[0]["invoice_id"], self.invoice.id)
        self.assertEqual(queue[0]["retry_count"], 1)
        self.assertEqual(queue[0]["remaining_retries"], MAX_DUNNING_RETRIES - 1)
        self.assertTrue(queue[0]["eligible_for_retry"])

    def test_dunning_retry_recovery_success(self):
        """Test: Successful dunning retry marks invoice paid and restores subscription active."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="failed")

        res = retry_invoice(
            invoice_id=self.invoice.id,
            payload=DunningRetryRequest(force_status="success"),
            db=self.db
        )
        self.db.refresh(self.invoice)
        self.db.refresh(self.sub)

        self.assertEqual(res["outcome"], "recovered")
        self.assertEqual(res["retry_attempt"], 2)
        self.assertEqual(self.invoice.status, InvoiceStatus.PAID)
        self.assertEqual(self.sub.status, SubscriptionStatus.ACTIVE)

    def test_dunning_retry_failed_under_limit(self):
        """Test: Second failed attempt keeps subscription past_due with 1 retry remaining."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="failed")

        res = retry_invoice_payment(self.db, invoice_id=self.invoice.id, force_status="failed")
        self.db.refresh(self.sub)

        self.assertEqual(res["outcome"], "failed")
        self.assertEqual(res["retry_attempt"], 2)
        self.assertEqual(self.sub.status, SubscriptionStatus.PAST_DUE)

    def test_dunning_max_retries_exhausted_cancels_subscription(self):
        """Test: Reaching MAX_DUNNING_RETRIES (3rd failure) cancels the past_due subscription."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="failed")  # attempt 1
        retry_invoice_payment(self.db, invoice_id=self.invoice.id, force_status="failed")  # attempt 2
        res3 = retry_invoice_payment(self.db, invoice_id=self.invoice.id, force_status="failed")  # attempt 3

        self.db.refresh(self.sub)
        self.assertEqual(res3["outcome"], "exhausted")
        self.assertEqual(res3["retry_attempt"], MAX_DUNNING_RETRIES)
        self.assertEqual(self.sub.status, SubscriptionStatus.CANCELLED)

    def test_retry_paid_invoice_raises_400(self):
        """Test: Retrying an already paid invoice returns HTTP 400."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="success")

        with self.assertRaises(HTTPException) as ctx:
            retry_invoice(
                invoice_id=self.invoice.id,
                payload=DunningRetryRequest(force_status="success"),
                db=self.db
            )
        self.assertEqual(ctx.exception.status_code, 400)

    def test_dunning_batch_processes_queue(self):
        """Test: Batch processor recovers eligible past_due invoices and reports counts."""
        process_mock_payment(self.db, invoice_id=self.invoice.id, force_status="failed")

        batch_res = process_dunning_batch(
            payload=DunningRetryRequest(force_status="success"),
            db=self.db
        )
        self.assertEqual(batch_res["processed_count"], 1)
        self.assertEqual(batch_res["recovered_count"], 1)
        self.assertEqual(batch_res["failed_count"], 0)
        self.assertEqual(batch_res["cancelled_count"], 0)

        # Queue should now be empty
        self.assertEqual(len(get_dunning_queue(self.db)), 0)


if __name__ == "__main__":
    unittest.main()
