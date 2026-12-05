"""
Regional Tax Calculation & Tax Summary Report service.
Maps customer country codes to applicable tax rates (GST/VAT/Sales Tax)
and generates tax summary reports across invoices.
"""
from decimal import Decimal
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from app.models.models import Invoice, Customer
from app.models.enums import InvoiceStatus

COUNTRY_TAX_RATES: Dict[str, Dict[str, Any]] = {
    "IN": {"rate": Decimal("0.18"), "label": "GST (18%)"},
    "GB": {"rate": Decimal("0.20"), "label": "UK VAT (20%)"},
    "UK": {"rate": Decimal("0.20"), "label": "UK VAT (20%)"},
    "DE": {"rate": Decimal("0.19"), "label": "EU VAT (19%)"},
    "FR": {"rate": Decimal("0.20"), "label": "EU VAT (20%)"},
    "EU": {"rate": Decimal("0.20"), "label": "EU VAT (20%)"},
    "CA": {"rate": Decimal("0.13"), "label": "HST (13%)"},
    "SG": {"rate": Decimal("0.09"), "label": "GST (9%)"},
    "AU": {"rate": Decimal("0.10"), "label": "GST (10%)"},
    "US": {"rate": Decimal("0.10"), "label": "Sales Tax (10%)"},
}

DEFAULT_TAX_CONFIG = {"rate": Decimal("0.10"), "label": "Standard Tax (10%)"}


def get_tax_config_for_country(country: Optional[str]) -> Dict[str, Any]:
    """Return tax rate and label for a given ISO country code."""
    if not country:
        return DEFAULT_TAX_CONFIG
    return COUNTRY_TAX_RATES.get(country.strip().upper(), DEFAULT_TAX_CONFIG)


def get_tax_rate_for_country(country: Optional[str]) -> Decimal:
    """Return Decimal tax rate for a given ISO country code."""
    return get_tax_config_for_country(country)["rate"]


def get_tax_summary_report(db: Session) -> Dict[str, Any]:
    """
    Aggregate subtotal, tax collected, and total billed grouped by customer country
    (excluding void invoices).
    """
    invoices = (
        db.query(Invoice)
        .filter(Invoice.status != InvoiceStatus.VOID)
        .all()
    )

    by_country: Dict[str, Dict[str, Any]] = {}
    total_tax = Decimal("0.00")
    total_subtotal = Decimal("0.00")

    for inv in invoices:
        country = (inv.customer.country if inv.customer and inv.customer.country else "US").upper()
        cfg = get_tax_config_for_country(country)

        if country not in by_country:
            by_country[country] = {
                "country": country,
                "tax_label": cfg["label"],
                "tax_rate_percent": float(cfg["rate"] * 100),
                "invoice_count": 0,
                "subtotal": Decimal("0.00"),
                "tax_amount": Decimal("0.00"),
                "total_amount": Decimal("0.00"),
            }

        sub = Decimal(str(inv.subtotal or 0))
        tax = Decimal(str(inv.tax_amount or 0))
        tot = Decimal(str(inv.total_amount or 0))

        by_country[country]["invoice_count"] += 1
        by_country[country]["subtotal"] += sub
        by_country[country]["tax_amount"] += tax
        by_country[country]["total_amount"] += tot

        total_subtotal += sub
        total_tax += tax

    breakdown: List[Dict[str, Any]] = []
    for entry in by_country.values():
        breakdown.append({
            "country": entry["country"],
            "tax_label": entry["tax_label"],
            "tax_rate_percent": entry["tax_rate_percent"],
            "invoice_count": entry["invoice_count"],
            "subtotal": float(round(entry["subtotal"], 2)),
            "tax_amount": float(round(entry["tax_amount"], 2)),
            "total_amount": float(round(entry["total_amount"], 2)),
        })

    breakdown.sort(key=lambda x: x["tax_amount"], reverse=True)

    return {
        "total_invoices": len(invoices),
        "total_subtotal": float(round(total_subtotal, 2)),
        "total_tax_collected": float(round(total_tax, 2)),
        "by_country": breakdown,
    }
