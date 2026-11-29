"""Shared receipt contracts (team doc, section 17, contracts 1 and 2).

Money is always integer euro cents. The AI never produces these numbers
directly: it copies prices as printed, and code converts them to cents.
"""

from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class _Frozen(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class ReceiptLine(_Frozen):
    line_no: int = Field(ge=1)
    name_raw: str = Field(min_length=1)
    # Pieces for packaged goods, kilograms for weighed goods.
    qty: Decimal = Field(gt=0)
    unit: Literal["pcs", "kg"]
    unit_price_cents: int = Field(gt=0)
    line_total_cents: int = Field(gt=0)
    # False when the receipt printed no unit price (weighed goods often show only
    # weight and total); unit_price_cents is then line_total / qty, worked out in code.
    unit_price_printed: bool = True
    # Discount printed on the receipt for this line, as a positive number.
    discount_cents: int = Field(default=0, ge=0)

    @property
    def paid_cents(self) -> int:
        """What the customer paid for this line after its discount."""
        return self.line_total_cents - self.discount_cents

    @property
    def paid_unit_cents(self) -> int:
        return int((self.paid_cents / self.qty).quantize(Decimal(1), rounding=ROUND_HALF_UP))


class ReviewItem(_Frozen):
    # None when the problem concerns the whole receipt (date, total, store).
    line_no: int | None = None
    reason: str = Field(min_length=1)


class Receipt(_Frozen):
    chain: str | None
    store_raw: str | None
    city_raw: str | None
    date: date | None
    lines: tuple[ReceiptLine, ...]
    total_cents: int | None
    needs_review: tuple[ReviewItem, ...] = ()

    @property
    def is_valid(self) -> bool:
        return not self.needs_review


class MatchCandidate(_Frozen):
    product_code: str = Field(min_length=1)
    name: str
    category: int | None
    price_cents: int


class MatchSuggestion(_Frozen):
    product_code: str | None
    reason: str
    confidence: Literal["high", "low", "none"]


NO_MATCH = MatchSuggestion(product_code=None, reason="no suitable candidate", confidence="none")


def parse_price_cents(text: str) -> int:
    """Convert a price as printed on a Bulgarian receipt to cents.

    Accepts "2,99", "2.99", "1 234,50", "1.234,50", "1,234.50", "12", a minus
    before or after the number ("-0,08", "0,08-") and an optional trailing currency ("€", "EUR", "лв"). Raises ValueError for anything
    else, so a misread price is never silently turned into a number.
    """
    cleaned = text.strip().replace(" ", " ")
    for suffix in ("€", "EUR", "eur", "лв.", "лв", "BGN"):
        if cleaned.endswith(suffix):
            cleaned = cleaned[: -len(suffix)].strip()
    # Lidl prints discounts with the minus after the number: "0,08-".
    negative = cleaned.startswith("-") or cleaned.endswith("-")
    if negative:
        cleaned = cleaned.strip("-").strip()
    cleaned = cleaned.replace(" ", "")
    if not cleaned or any(ch not in "0123456789.," for ch in cleaned):
        raise ValueError(f"not a price: {text!r}")

    last_sep = max(cleaned.rfind("."), cleaned.rfind(","))
    if last_sep == -1:
        whole, frac = cleaned, ""
    else:
        whole, frac = cleaned[:last_sep], cleaned[last_sep + 1 :]
        # "1.234" could be 1234 or 1.234: refuse rather than guess.
        if len(frac) not in (1, 2):
            raise ValueError(f"ambiguous price: {text!r}")
        # Separators left in the whole part must be thousands groups: 1.234 / 12,345.
        groups = whole.replace(",", ".").split(".")
        if len(groups) > 1 and (
            not 1 <= len(groups[0]) <= 3 or any(len(g) != 3 for g in groups[1:])
        ):
            raise ValueError(f"not a price: {text!r}")
        whole = "".join(groups)
    if not whole:
        whole = "0"
    if not whole.isdigit() or (frac and not frac.isdigit()):
        raise ValueError(f"not a price: {text!r}")

    cents = int(whole) * 100 + int(frac.ljust(2, "0") or 0)
    return -cents if negative else cents
