import os
from celery import Celery
from celery.schedules import crontab

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "billflow_tasks",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["app.tasks.billing_tasks"]
)

celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    beat_schedule={
        "process-due-billing-cycles-hourly": {
            "task": "app.tasks.billing_tasks.process_due_billing_cycles",
            "schedule": crontab(minute=0),  # Every hour
        },
        "run-dunning-retries-daily": {
            "task": "app.tasks.billing_tasks.run_scheduled_dunning_retries",
            "schedule": crontab(hour=2, minute=0),  # Daily at 02:00 UTC
        },
    },
)
