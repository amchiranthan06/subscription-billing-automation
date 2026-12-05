"""
Demo Data Seeder for BillFlow Mentor Presentation.
Populates realistic plans, multi-country customers, subscriptions across all
lifecycle states (active, trial, past_due, cancelled, paused), invoices,
payments, dunning queue items, and refunds into the active database.

Run from backend/:
    python seed_demo_data.py
"""
import os
import sys
import random
from datetime import datetime, timezone, timedelta
from decimal import Decimal

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.core.database import SessionLocal, engine, Base
from app.models.models import Plan, Customer, Subscription
from app.models.enums import BillingInterval, SubscriptionStatus
from app.services.invoice import generate_invoice_for_subscription
from app.services.payment import process_mock_payment
from app.services.refund import process_refund
from app.services.audit import create_audit_log


def seed_demo():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    now = datetime.now(timezone.utc)

    try:
        # 1. Ensure rich Plans exist
        plan_specs = [
            {"name": "Starter Plan", "code": "starter-mo", "price": Decimal("19.00"), "interval": BillingInterval.MONTHLY, "trial": 14, "desc": "For solo founders & small teams"},
            {"name": "Professional Plan", "code": "pro-mo", "price": Decimal("49.00"), "interval": BillingInterval.MONTHLY, "trial": 14, "desc": "For growing SaaS businesses"},
            {"name": "Business Scale", "code": "biz-mo", "price": Decimal("129.00"), "interval": BillingInterval.MONTHLY, "trial": 7, "desc": "Advanced analytics & priority dunning"},
            {"name": "Enterprise Tier", "code": "ent-yr", "price": Decimal("2400.00"), "interval": BillingInterval.ANNUAL, "trial": 30, "desc": "Custom SLA & dedicated support"},
        ]

        plans = {}
        for spec in plan_specs:
            p = db.query(Plan).filter(Plan.name == spec["name"]).first()
            if not p:
                p = Plan(
                    name=spec["name"],
                    code=spec["code"],
                    price=spec["price"],
                    billing_interval=spec["interval"],
                    trial_days=spec["trial"],
                    description=spec["desc"],
                    is_active=True
                )
                db.add(p)
                db.flush()
            plans[spec["name"]] = p
        db.commit()

        # 2. Seed 12 Realistic Customers across countries
        cust_specs = [
            ("Apex FinTech", "billing@apexfintech.com", "Apex FinTech Inc.", "US"),
            ("NovaCloud India", "accounts@novacloud.in", "NovaCloud Pvt Ltd", "IN"),
            ("Thames Analytics", "finance@thamesdata.co.uk", "Thames Data Ltd", "GB"),
            ("Berlin Robotics", "pay@berlinrobotics.de", "Berlin Robotics GmbH", "DE"),
            ("Maple Leaf SaaS", "billing@mapleleaf.ca", "Maple Leaf Tech", "CA"),
            ("LionCity AI", "ops@lioncity.sg", "LionCity AI Pte Ltd", "SG"),
            ("Vanguard Retail", "ap@vanguardretail.com", "Vanguard Retail", "US"),
            ("Deccan Logistics", "finance@deccanlog.in", "Deccan Logistics", "IN"),
            ("BrightPath Edu", "billing@brightpath.co.uk", "BrightPath UK", "GB"),
            ("Summit Health", "accounts@summithealth.com", "Summit Health", "US"),
            ("Kaveri Systems", "billing@kaverisys.in", "Kaveri Systems", "IN"),
            ("Pacific Ventures", "finance@pacificv.com", "Pacific Ventures", "US"),
        ]

        created_customers = []
        for name, email, company, country in cust_specs:
            existing = db.query(Customer).filter(Customer.email == email).first()
            if not existing:
                c = Customer(name=name, email=email, company_name=company, country=country, currency="USD")
                db.add(c)
                db.flush()
                created_customers.append(c)
        db.commit()

        if not created_customers:
            print("Demo customers already seeded. Skipping duplicate creation.")
            return

        # 3. Create Subscriptions across all states
        plan_list = [
            plans["Starter Plan"],
            plans["Professional Plan"],
            plans["Business Scale"],
            plans["Enterprise Tier"],
        ]

        sub_configs = [
            # Active (converted from trial) -> boosts Trial Conversion + MRR
            (created_customers[0], plans["Business Scale"], SubscriptionStatus.ACTIVE, True),
            (created_customers[1], plans["Enterprise Tier"], SubscriptionStatus.ACTIVE, True),
            (created_customers[2], plans["Professional Plan"], SubscriptionStatus.ACTIVE, True),
            (created_customers[3], plans["Business Scale"], SubscriptionStatus.ACTIVE, False),
            (created_customers[4], plans["Professional Plan"], SubscriptionStatus.ACTIVE, True),
            (created_customers[5], plans["Starter Plan"], SubscriptionStatus.ACTIVE, False),
            # Trial
            (created_customers[6], plans["Professional Plan"], SubscriptionStatus.TRIAL, True),
            (created_customers[7], plans["Starter Plan"], SubscriptionStatus.TRIAL, True),
            # Active -> will fail payment -> becomes PAST_DUE (for Dunning demo!)
            (created_customers[8], plans["Business Scale"], SubscriptionStatus.ACTIVE, False),
            (created_customers[9], plans["Professional Plan"], SubscriptionStatus.ACTIVE, False),
            # Cancelled (for Churn Rate)
            (created_customers[10], plans["Starter Plan"], SubscriptionStatus.CANCELLED, False),
            # Paused
            (created_customers[11], plans["Starter Plan"], SubscriptionStatus.PAUSED, False),
        ]

        subs = []
        for cust, plan, status, had_trial in sub_configs:
            sub = Subscription(
                customer_id=cust.id,
                plan_id=plan.id,
                status=status,
                start_date=now - timedelta(days=20),
                end_date=now + timedelta(days=10),
                trial_start=(now - timedelta(days=34)) if had_trial else None,
                trial_end=(now - timedelta(days=20)) if had_trial else None,
                cancelled_at=now if status == SubscriptionStatus.CANCELLED else None,
                paused_at=now if status == SubscriptionStatus.PAUSED else None,
            )
            db.add(sub)
            db.flush()
            subs.append((sub, status))
            create_audit_log(
                db=db,
                entity_type="subscription",
                entity_id=sub.id,
                action="subscription_created",
                new_value={"plan": plan.name, "status": status.value},
                performed_by="demo_seeder",
                customer_id=cust.id,
                subscription_id=sub.id
            )
        db.commit()

        # 4. Generate Invoices & Payments (including Paid, Failed/Past Due, and 1 Refund)
        # Paid invoices for first 5 active subs
        paid_invoices = []
        for sub, _ in subs[:5]:
            inv = generate_invoice_for_subscription(db, sub.id)
            process_mock_payment(db, invoice_id=inv.id, force_status="success")
            paid_invoices.append(inv)

        # Failed payments for subs[8] & subs[9] -> puts them in PAST_DUE + Dunning Queue!
        for sub, _ in subs[8:10]:
            inv = generate_invoice_for_subscription(db, sub.id)
            process_mock_payment(db, invoice_id=inv.id, force_status="failed")

        # 1 Refunded invoice for demo in Refunds tab
        if paid_invoices:
            refund_inv = generate_invoice_for_subscription(db, subs[5][0].id)
            process_mock_payment(db, invoice_id=refund_inv.id, force_status="success")
            process_refund(db, invoice_id=refund_inv.id, reason="Duplicate charge refund (Demo)")

        print("Demo data seeded successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo()
