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
from app.models.enums import BillingInterval, SubscriptionStatus
from app.services.dashboard import (
    get_total_customers,
    get_subscription_status_counts,
    get_mrr,
    get_revenue_by_plan,
    get_churn_rate,
    get_trial_conversion_rate,
    get_dashboard_summary,
    get_subscription_metrics,
)
from app.api.endpoints.dashboard import dashboard_summary, revenue_by_plan, subscription_metrics


class TestAdminDashboard(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        self.Session = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

        now = datetime.now(timezone.utc)

        # Plans
        self.basic = Plan(name="Basic", code="basic", price=Decimal("10.00"),
                          billing_interval=BillingInterval.MONTHLY, is_active=True)
        self.pro   = Plan(name="Pro",   code="pro",   price=Decimal("20.00"),
                          billing_interval=BillingInterval.MONTHLY, is_active=True)
        self.ent   = Plan(name="Enterprise", code="ent", price=Decimal("120.00"),
                          billing_interval=BillingInterval.ANNUAL, is_active=True)
        self.db.add_all([self.basic, self.pro, self.ent])
        self.db.commit()

        # Customers (5 total)
        self.customers = [
            Customer(name=f"Customer {i}", email=f"c{i}@test.com") for i in range(5)
        ]
        self.db.add_all(self.customers)
        self.db.commit()

        def make_sub(customer, plan, status, trial=False):
            return Subscription(
                customer_id=customer.id,
                plan_id=plan.id,
                status=status,
                start_date=now,
                end_date=now + timedelta(days=30),
                trial_start=now if trial else None,
                trial_end=now + timedelta(days=14) if trial else None,
            )

        # 2 active basic, 1 active pro, 1 past_due pro, 1 cancelled ent
        subs = [
            make_sub(self.customers[0], self.basic, SubscriptionStatus.ACTIVE),
            make_sub(self.customers[1], self.basic, SubscriptionStatus.ACTIVE),
            make_sub(self.customers[2], self.pro,   SubscriptionStatus.ACTIVE),
            make_sub(self.customers[3], self.pro,   SubscriptionStatus.PAST_DUE),
            make_sub(self.customers[4], self.ent,   SubscriptionStatus.CANCELLED),
        ]
        # Mark customer 2's sub as converted from trial
        subs[2].trial_start = now - timedelta(days=20)
        subs[2].trial_end   = now - timedelta(days=6)

        self.db.add_all(subs)
        self.db.commit()
        self.subs = subs

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_total_customers(self):
        """Test: Counts all customer rows correctly."""
        self.assertEqual(get_total_customers(self.db), 5)

    def test_subscription_status_counts(self):
        """Test: Status breakdown matches seeded data."""
        counts = get_subscription_status_counts(self.db)
        self.assertEqual(counts["active"], 3)
        self.assertEqual(counts["past_due"], 1)
        self.assertEqual(counts["cancelled"], 1)
        self.assertEqual(counts["trial"], 0)

    def test_mrr_calculation(self):
        """
        Test: MRR = 2×$10 (basic active) + 1×$20 (pro active) + 1×$20 (pro past_due) + $120/12 (ent annual).
        Basic: 2×10=20, Pro active: 20, Pro past_due: 20, Ent annual: 120/12=10 → total = 70.
        But ent is CANCELLED so excluded → 20+20+20 = 60.
        """
        mrr = get_mrr(self.db)
        # 2 basic active=20, 1 pro active=20, 1 pro past_due=20 → $60 (ent is cancelled, excluded)
        self.assertEqual(mrr, Decimal("60.00"))

    def test_revenue_by_plan(self):
        """Test: Revenue by plan groups correctly and sorts by revenue descending."""
        plans = get_revenue_by_plan(self.db)
        plan_names = [p["plan"] for p in plans]
        self.assertIn("Basic", plan_names)
        self.assertIn("Pro", plan_names)
        # Pro has highest revenue (40) → should be first
        self.assertEqual(plans[0]["plan"], "Pro")

    def test_churn_rate(self):
        """Test: Churn rate = 1 cancelled / 5 total = 20%."""
        churn = get_churn_rate(self.db)
        self.assertEqual(churn["total_subscriptions"], 5)
        self.assertEqual(churn["cancelled_subscriptions"], 1)
        self.assertEqual(churn["churn_rate_percent"], 20.0)

    def test_trial_conversion_rate(self):
        """Test: 1 trial starter who is now active → 100% conversion."""
        result = get_trial_conversion_rate(self.db)
        self.assertEqual(result["total_trial_starters"], 1)
        self.assertEqual(result["converted_to_paid"], 1)
        self.assertEqual(result["conversion_rate_percent"], 100.0)

    def test_dashboard_summary_all_fields(self):
        """Test: Dashboard summary returns all required fields with correct types."""
        summary = dashboard_summary(db=self.db)
        self.assertEqual(summary["total_customers"], 5)
        self.assertEqual(summary["active_subscriptions"], 3)
        self.assertEqual(summary["cancelled_subscriptions"], 1)
        self.assertIsInstance(summary["mrr"], float)
        self.assertIsInstance(summary["churn_rate_percent"], float)
        self.assertIsInstance(summary["trial_conversion_rate_percent"], float)

    def test_subscription_metrics_status_breakdown(self):
        """Test: Subscription metrics returns all 5 status categories with percentages."""
        metrics = subscription_metrics(db=self.db)
        statuses = [item["status"] for item in metrics["status_breakdown"]]
        self.assertIn("Active", statuses)
        self.assertIn("Trial", statuses)
        self.assertIn("Past Due", statuses)
        self.assertIn("Cancelled", statuses)
        total_pct = sum(item["percent"] for item in metrics["status_breakdown"])
        self.assertAlmostEqual(total_pct, 100.0, delta=1.0)

    def test_revenue_by_plan_api(self):
        """Test: revenue_by_plan API returns a non-empty list."""
        result = revenue_by_plan(db=self.db)
        self.assertIsInstance(result, list)
        self.assertGreater(len(result), 0)
        self.assertIn("plan", result[0])
        self.assertIn("revenue", result[0])


if __name__ == "__main__":
    unittest.main()
