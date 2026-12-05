from fastapi import APIRouter
from app.api.endpoints import (
    auth, plans, customers, subscriptions, audit_logs, billing_cycles,
    invoices, payments, webhooks, dunning, dashboard, refunds, usage
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(plans.router)
api_router.include_router(customers.router)
api_router.include_router(subscriptions.router)
api_router.include_router(billing_cycles.router)
api_router.include_router(audit_logs.router)
api_router.include_router(invoices.router)
api_router.include_router(payments.router)
api_router.include_router(webhooks.router)
api_router.include_router(dunning.router)
api_router.include_router(dashboard.router)
api_router.include_router(refunds.router)
api_router.include_router(usage.router)
