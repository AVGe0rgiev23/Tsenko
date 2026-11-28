"""The receipt pipeline: photo -> AI transcription -> Receipt -> validation -> comparison.

Pure business logic; the HTTP details live in api/receipt.py.
"""

from collections.abc import Callable
from datetime import date
from typing import Any

from .ai_client import AIClient, AIUnavailable, parse_json_reply
from .receipt_models import Receipt
from .receipt_reader import RAW_SCHEMA_EXAMPLE, build_receipt
from .receipt_validation import validate_receipt

# compare_receipt(receipt) -> dict in the shape of contract 3 (team doc, section 17).
Comparer = Callable[[Receipt], dict[str, Any]]


class ReceiptUnreadable(Exception):
    pass


def read_receipt(image: bytes, mime: str, ai: AIClient) -> Receipt:
    try:
        raw = parse_json_reply(ai.transcribe_receipt(image, mime))
    except AIUnavailable:
        raise
    except ValueError as exc:
        raise ReceiptUnreadable(str(exc)) from exc
    return build_receipt(raw)


def not_compared(receipt: Receipt) -> dict[str, Any]:
    """Stand-in for KBPozharliev23's compare_receipt(): every line is not_found."""
    return {
        "store": None,
        "date": receipt.date.isoformat() if receipt.date else None,
        "lines": [
            {
                "line_no": line.line_no,
                "status": "not_found",
                "paid_cents": line.paid_cents,
                "reported_cents": None,
                "product_code": None,
                "match_level": None,
                "source_file": None,
                "source_date": None,
            }
            for line in receipt.lines
        ],
        "summary": {"checked": 0, "mismatched": 0, "difference_cents": 0, "not_found": len(receipt.lines)},
    }


def _eur(cents: int | None) -> float | None:
    return None if cents is None else round(cents / 100, 2)


def to_response(receipt: Receipt, compared: dict[str, Any] | None) -> dict[str, Any]:
    """Build the ReceiptResponse shape of frontend/src/lib/api/types.ts, plus needs_review."""
    by_no = {line["line_no"]: line for line in (compared or {}).get("lines", [])}
    lines = []
    for line in receipt.lines:
        c = by_no.get(line.line_no, {})
        qty = int(line.qty) if line.unit == "pcs" and line.qty == int(line.qty) else float(line.qty)
        unit_paid_cents = round(line.paid_cents / line.qty) if line.unit == "pcs" else line.unit_price_cents
        reported = c.get("reported_cents")
        status = c.get("status", "not_found")
        counted = status != "not_found" and reported is not None
        lines.append(
            {
                "text": line.name_raw,
                "quantity": qty,
                "paid_unit_price": _eur(int(unit_paid_cents)),
                "reported_price": _eur(reported),
                "difference": _eur(int(unit_paid_cents) - reported) if counted else None,
                "status": status,
                "match_level": c.get("match_level"),
                "source": (
                    {
                        "file": c["source_file"],
                        "date": c["source_date"],
                        **({"row": c["source_row"]} if c.get("source_row") is not None else {}),
                    }
                    if c.get("source_file") else None
                ),
            }
        )
    summary = (compared or {}).get("summary") or {}
    store = (compared or {}).get("store")
    return {
        "store": store,
        "date": receipt.date.isoformat() if receipt.date else None,
        "lines": lines,
        "summary": {
            "checked": summary.get("checked", 0),
            "mismatched": summary.get("mismatched", 0),
            "total_difference": _eur(summary.get("difference_cents", 0)),
        },
        "needs_review": [
            {"line_no": item.line_no, "reason": item.reason} for item in receipt.needs_review
        ],
    }


def check_receipt(
    image: bytes,
    mime: str,
    ai: AIClient,
    compare: Comparer,
    data_range: tuple[date, date] | None,
) -> dict[str, Any]:
    receipt = validate_receipt(read_receipt(image, mime, ai), data_range)
    if not receipt.lines:
        raise ReceiptUnreadable("no product lines")
    compared = compare(receipt) if receipt.is_valid else None
    return to_response(receipt, compared)


__all__ = ["RAW_SCHEMA_EXAMPLE", "ReceiptUnreadable", "check_receipt", "not_compared", "read_receipt"]
