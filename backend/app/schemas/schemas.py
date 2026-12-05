from datetime import datetime
from decimal import Decimal
from typing import Optional, Any
from pydantic import BaseModel, Field
from app.models.enums import (
    SubscriptionStatus, BillingInterval, InvoiceStatus,
    PaymentStatus, CancellationTiming, LineItemType
)

# ----------------- 0. USER / AUTH SCHEMAS (TASK 3) -----------------
class UserSignup(BaseModel):
    name: str = Field(..., example="John Doe")
    email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", example="john@example.com")
    password: str = Field(..., min_length=6, example="SecretPassword123!")

class UserSignin(BaseModel):
    email: str = Field(..., example="john@example.com")
    password: str = Field(..., example="SecretPassword123!")

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# ----------------- CUSTOMER SCHEMAS -----------------
class CustomerBase(BaseModel):
    name: str = Field(..., example="Acme Corp")
    email: str = Field(..., pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", example="billing@acmecorp.com")
    company_name: Optional[str] = Field(default=None, example="Acme Inc.")
    country: str = Field(default="US", example="US")
    currency: str = Field(default="USD", example="USD")

class CustomerCreate(CustomerBase):
    payment_method_id: Optional[str] = "pm_mock_card_valid"

class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = Field(default=None, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    company_name: Optional[str] = None
    country: Optional[str] = None
    currency: Optional[str] = None
    payment_method_id: Optional[str] = None

class CustomerResponse(CustomerBase):
    id: str
    payment_method_id: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ----------------- 1. PLAN SCHEMAS (TASK 2 & TASK 5) -----------------
class PlanBase(BaseModel):
    name: str = Field(..., example="Pro Plan")
    code: Optional[str] = Field(default=None, example="pro")
    description: Optional[str] = "For growing teams and scaling startups"
    price: Decimal = Field(..., gt=0, example=29.00)
    currency: str = Field(default="USD")
    billing_interval: BillingInterval = BillingInterval.MONTHLY
    trial_days: int = Field(default=14, ge=0)
    features: Optional[dict[str, Any]] = Field(default_factory=dict)

class PlanCreate(PlanBase):
    pass

class PlanUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[Decimal] = None
    billing_interval: Optional[BillingInterval] = None
    trial_days: Optional[int] = None
    features: Optional[dict[str, Any]] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None

class PlanResponse(PlanBase):
    id: str
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ----------------- SUBSCRIPTION SCHEMAS -----------------
class SubscriptionCreate(BaseModel):
    customer_id: str
    plan_id: str
    start_with_trial: bool = True
    custom_trial_days: Optional[int] = None

class SubscriptionChangePlan(BaseModel):
    new_plan_id: str
    prorate: bool = True

class ProrationPreviewRequest(BaseModel):
    new_plan_id: str

class ProrationDetail(BaseModel):
    total_days: int
    remaining_days: int
    remaining_ratio: float
    unused_credit: Decimal
    new_charge: Decimal
    net_amount_due: Decimal
    is_upgrade: bool
    is_downgrade: bool

class PlanSummary(BaseModel):
    id: str
    name: str
    price: Decimal
    billing_interval: Optional[str] = "monthly"

class ProrationPreviewResponse(BaseModel):
    subscription_id: str
    current_plan: PlanSummary
    new_plan: PlanSummary
    cycle_start_date: datetime
    cycle_end_date: datetime
    proration: ProrationDetail

class PlanChangeHistoryItem(BaseModel):
    date: datetime
    from_plan: str
    to_plan: str
    unused_credit: Optional[Decimal] = Decimal("0.00")
    new_charge: Optional[Decimal] = Decimal("0.00")
    net_adjustment: Optional[Decimal] = Decimal("0.00")
    invoice_number: Optional[str] = None

class SubscriptionCancel(BaseModel):
    timing: CancellationTiming = CancellationTiming.IMMEDIATE
    reason: Optional[str] = "Customer requested cancellation"

class SubscriptionStatusTransition(BaseModel):
    target_status: SubscriptionStatus
    reason: Optional[str] = Field(default="Status transition requested", example="Payment succeeded on trial end")

class SubscriptionResponse(BaseModel):
    id: str
    customer_id: str
    plan_id: str
    status: SubscriptionStatus
    start_date: datetime
    end_date: datetime
    trial_start: Optional[datetime] = None
    trial_end: Optional[datetime] = None
    cancel_at_period_end: bool = False
    cancelled_at: Optional[datetime] = None
    paused_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    plan: Optional[PlanResponse] = None

    class Config:
        from_attributes = True

# ----------------- BILLING CYCLE SCHEMAS -----------------
class BillingCycleResponse(BaseModel):
    id: str
    subscription_id: str
    cycle_start_date: datetime
    cycle_end_date: datetime
    renewal_date: datetime
    status: str
    cycle_index: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ----------------- INVOICE & LINE ITEM SCHEMAS -----------------
class InvoiceGenerateRequest(BaseModel):
    subscription_id: str
    billing_cycle_id: Optional[str] = None
    tax_rate: Optional[Decimal] = Field(default=Decimal("0.10"), ge=0, le=1)

class InvoiceLineItemResponse(BaseModel):
    id: str
    description: str
    amount: Decimal
    line_item_type: LineItemType
    created_at: datetime

    class Config:
        from_attributes = True

class InvoiceResponse(BaseModel):
    id: str
    invoice_number: str
    subscription_id: Optional[str] = None
    customer_id: str
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    plan_name: Optional[str] = None
    invoice_date: datetime
    due_date: datetime
    subtotal: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    status: InvoiceStatus
    currency: str = "USD"
    paid_at: Optional[datetime] = None
    pdf_path: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    line_items: list[InvoiceLineItemResponse] = []

    class Config:
        from_attributes = True

# ----------------- PAYMENT SCHEMAS -----------------
class PaymentProcessRequest(BaseModel):
    invoice_id: str
    amount: Optional[Decimal] = None
    payment_method: Optional[str] = "credit_card"
    force_status: Optional[str] = None  # "success" or "failed"

class PaymentWebhookPayload(BaseModel):
    event: str  # "payment_success", "payment_failed", "payment_refunded"
    invoice_id: str
    payment_reference: Optional[str] = None
    amount: Optional[Decimal] = None
    failure_reason: Optional[str] = None

class PaymentProcessResponse(BaseModel):
    payment_id: str
    payment_reference: str
    invoice_id: str
    invoice_number: str
    amount: Decimal
    status: PaymentStatus
    payment_date: Optional[datetime] = None
    failure_reason: Optional[str] = None
    webhook_outcome: Optional[dict[str, Any]] = None

class PaymentListItem(BaseModel):
    id: str
    payment_reference: str
    invoice_id: str
    invoice_number: Optional[str] = None
    customer_name: Optional[str] = None
    amount: Decimal
    payment_method: str
    status: PaymentStatus
    payment_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PaymentResponse(BaseModel):
    id: str
    invoice_id: str
    payment_reference: Optional[str] = None
    amount: Decimal
    payment_method: str
    status: PaymentStatus
    payment_date: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ----------------- DUNNING & RETRY SCHEMAS (MILESTONE 2 - TASK 4) -----------------
class DunningRetryRequest(BaseModel):
    force_status: Optional[str] = None  # "success" | "failed" | None (80/20 random)

class DunningQueueItem(BaseModel):
    invoice_id: str
    invoice_number: str
    customer_id: str
    customer_name: Optional[str] = None
    subscription_id: Optional[str] = None
    subscription_status: Optional[str] = None
    amount_due: Decimal
    currency: str
    retry_count: int
    max_retries: int
    remaining_retries: int
    eligible_for_retry: bool
    last_failure_reason: Optional[str] = None
    next_retry_at: Optional[datetime] = None

class DunningRetryResponse(BaseModel):
    invoice_id: str
    invoice_number: str
    outcome: str  # "recovered" | "failed" | "exhausted"
    retry_attempt: int
    max_retries: int
    payment_reference: Optional[str] = None
    invoice_status: str
    subscription_status: Optional[str] = None
    message: str

class DunningBatchResponse(BaseModel):
    processed_count: int
    recovered_count: int
    failed_count: int
    cancelled_count: int
    results: list[DunningRetryResponse]

# ----------------- DASHBOARD SCHEMAS (MILESTONE 3 - TASK 1) -----------------
class DashboardSummary(BaseModel):
    total_customers: int
    active_subscriptions: int
    trial_subscriptions: int
    past_due_subscriptions: int
    cancelled_subscriptions: int
    paused_subscriptions: int
    mrr: float
    churn_rate_percent: float
    trial_conversion_rate_percent: float
    total_subscriptions: int

class RevenuePlanItem(BaseModel):
    plan: str
    subscriber_count: int
    revenue: float
    billing_interval: str

class StatusBreakdownItem(BaseModel):
    status: str
    count: int
    percent: float
    color: str

class ChurnRateResponse(BaseModel):
    total_subscriptions: int
    cancelled_subscriptions: int
    churn_rate_percent: float

class TrialConversionResponse(BaseModel):
    total_trial_starters: int
    converted_to_paid: int
    conversion_rate_percent: float

class SubscriptionMetrics(BaseModel):
    status_breakdown: list[StatusBreakdownItem]
    total_subscriptions: int
    churn_rate: ChurnRateResponse
    trial_conversion: TrialConversionResponse

# ----------------- AUDIT LOG SCHEMAS -----------------
class AuditLogResponse(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    action: str
    old_value: Optional[dict[str, Any]] = None
    new_value: Optional[dict[str, Any]] = None
    performed_by: str
    created_at: datetime

    class Config:
        from_attributes = True
