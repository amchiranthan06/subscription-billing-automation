"""
Locust load and stress test script for BillFlow FastAPI backend.
Run with:
    locust -f backend/tests/locustfile.py --host=http://127.0.0.1:8000
"""
from locust import HttpUser, task, between


class BillFlowUser(HttpUser):
    wait_time = between(0.5, 2.0)

    @task(3)
    def get_dashboard_summary(self):
        self.client.get("/api/v1/dashboard/summary")

    @task(2)
    def get_revenue_by_plan(self):
        self.client.get("/api/v1/dashboard/revenue-by-plan")

    @task(2)
    def list_plans(self):
        self.client.get("/api/v1/plans")

    @task(2)
    def list_invoices(self):
        self.client.get("/api/v1/invoices")

    @task(1)
    def get_dunning_queue(self):
        self.client.get("/api/v1/dunning/queue")

    @task(1)
    def get_tax_summary(self):
        self.client.get("/api/v1/invoices/tax-summary")
