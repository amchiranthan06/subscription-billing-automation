from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.models import Customer, Subscription, Invoice, Payment, AuditLog
from app.models.enums import PaymentStatus
from app.schemas.schemas import CustomerCreate, CustomerUpdate, CustomerResponse

router = APIRouter(prefix="/customers", tags=["Customer Management APIs (Task 6)"])

# 1. CREATE CUSTOMER: POST /customers
@router.post("", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_customer(customer_in: CustomerCreate, db: Session = Depends(get_db)):
    """Registers a new SaaS customer account."""
    existing = db.query(Customer).filter(Customer.email == customer_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Customer with email '{customer_in.email}' already exists."
        )
    
    customer = Customer(
        name=customer_in.name,
        email=customer_in.email,
        company_name=customer_in.company_name,
        country=customer_in.country,
        currency=customer_in.currency
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    audit = AuditLog(
        entity_type="customer",
        entity_id=customer.id,
        action="customer_created",
        old_value=None,
        new_value={"email": customer.email, "name": customer.name, "company_name": customer.company_name},
        performed_by="system",
        customer_id=customer.id
    )
    db.add(audit)
    db.commit()

    return customer

# 2. LIST CUSTOMERS: GET /customers
@router.get("", response_model=list[CustomerResponse])
def list_customers(db: Session = Depends(get_db)):
    """Retrieves all registered customers."""
    return db.query(Customer).order_by(Customer.created_at.desc()).all()

# 3. GET SINGLE CUSTOMER: GET /customers/{id}
@router.get("/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, db: Session = Depends(get_db)):
    """Fetches a single customer by their ID."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    return customer

# 4. UPDATE CUSTOMER: PUT /customers/{id}
@router.put("/{customer_id}", response_model=CustomerResponse)
@router.patch("/{customer_id}", response_model=CustomerResponse, include_in_schema=False)
def update_customer(customer_id: str, customer_update: CustomerUpdate, db: Session = Depends(get_db)):
    """Updates an existing customer profile."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

    # If updating email, check for uniqueness
    if customer_update.email and customer_update.email != customer.email:
        email_taken = db.query(Customer).filter(
            Customer.email == customer_update.email,
            Customer.id != customer_id
        ).first()
        if email_taken:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Email '{customer_update.email}' is already in use by another customer."
            )

    old_data = {
        "name": customer.name,
        "email": customer.email,
        "company_name": customer.company_name
    }

    update_dict = customer_update.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(customer, field, value)

    audit = AuditLog(
        entity_type="customer",
        entity_id=customer.id,
        action="customer_updated",
        old_value=old_data,
        new_value={
            "name": customer.name,
            "email": customer.email,
            "company_name": customer.company_name
        },
        performed_by="system",
        customer_id=customer.id
    )
    db.add(audit)
    db.commit()
    db.refresh(customer)

    return customer


# 5. CUSTOMER BILLING TIMELINE: GET /customers/{id}/billing-history (M3 - Task 3)
@router.get("/{customer_id}/billing-history")
def get_customer_billing_history(customer_id: str, db: Session = Depends(get_db)):
    """
    M3 - Task 3: Chronological billing & lifecycle timeline for a customer
    combining subscriptions, plan changes, invoices, payments, and refunds.
    """
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

    events = []

    # 1. Subscriptions
    subs = db.query(Subscription).filter(Subscription.customer_id == customer_id).all()
    for sub in subs:
        plan_name = sub.plan.name if sub.plan else "Plan"
        events.append({
            "timestamp": sub.created_at,
            "event_type": "subscription",
            "title": "Subscription Created",
            "description": f"Started {plan_name} ({sub.status.value})",
            "amount": float(sub.plan.price) if sub.plan else None,
            "status": sub.status.value,
        })

    # 2. Invoices
    invoices = db.query(Invoice).filter(Invoice.customer_id == customer_id).all()
    for inv in invoices:
        events.append({
            "timestamp": inv.invoice_date or inv.created_at,
            "event_type": "invoice",
            "title": "Invoice Generated",
            "description": f"{inv.invoice_number} (${float(inv.total_amount):.2f})",
            "amount": float(inv.total_amount),
            "status": inv.status.value,
        })

    # 3. Payments & Refunds
    payments = db.query(Payment).filter(Payment.customer_id == customer_id).all()
    for pmt in payments:
        inv_num = pmt.invoice.invoice_number if pmt.invoice else pmt.invoice_id
        if pmt.status == PaymentStatus.REFUNDED:
            title = "Refund Issued"
            etype = "refund"
        elif pmt.status == PaymentStatus.FAILED:
            title = "Payment Failed"
            etype = "payment_failed"
        elif pmt.status == PaymentStatus.SUCCESS:
            title = "Payment Received"
            etype = "payment"
        else:
            title = f"Payment ({pmt.status.value})"
            etype = "payment"

        events.append({
            "timestamp": pmt.payment_date or pmt.updated_at or pmt.created_at,
            "event_type": etype,
            "title": title,
            "description": f"{pmt.payment_reference} for {inv_num}",
            "amount": float(pmt.amount),
            "status": pmt.status.value,
        })

    # 4. Plan changes from Audit Logs
    plan_logs = (
        db.query(AuditLog)
        .filter(AuditLog.customer_id == customer_id, AuditLog.action == "plan_changed")
        .all()
    )
    for log in plan_logs:
        old_p = (log.old_value or {}).get("plan_name") or (log.old_value or {}).get("plan_id", "Previous")
        new_p = (log.new_value or {}).get("plan_name") or (log.new_value or {}).get("plan_id", "New")
        events.append({
            "timestamp": log.created_at,
            "event_type": "plan_change",
            "title": f"Plan Changed: {old_p} → {new_p}",
            "description": f"Performed by {log.performed_by}",
            "amount": (log.new_value or {}).get("net_amount_due"),
            "status": "completed",
        })

    events.sort(key=lambda e: e["timestamp"].isoformat() if e["timestamp"] else "")

    return {
        "customer_id": customer.id,
        "customer_name": customer.name,
        "email": customer.email,
        "company_name": customer.company_name,
        "events": events,
    }


# 6. CUSTOMER ACTIVITY SUMMARY: GET /customers/{id}/activity-summary (M3 - Task 3)
@router.get("/{customer_id}/activity-summary")
def get_customer_activity_summary(customer_id: str, db: Session = Depends(get_db)):
    """
    M3 - Task 3: Aggregated billing activity summary for a customer.
    """
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

    invoices = db.query(Invoice).filter(Invoice.customer_id == customer_id).all()
    payments = db.query(Payment).filter(Payment.customer_id == customer_id).all()

    successful_payments = [p for p in payments if p.status == PaymentStatus.SUCCESS]
    failed_payments = [p for p in payments if p.status == PaymentStatus.FAILED]
    refunded_payments = [p for p in payments if p.status == PaymentStatus.REFUNDED]

    total_paid = round(sum(float(p.amount) for p in successful_payments), 2)

    return {
        "customer_id": customer.id,
        "customer_name": customer.name,
        "total_invoices": len(invoices),
        "total_paid": total_paid,
        "successful_payments": len(successful_payments),
        "failed_payments": len(failed_payments),
        "refunds": len(refunded_payments),
    }
