"""Turn the AI's transcription of a receipt into a Receipt (contract 1).

The AI only copies text from the photo (prices exactly as printed). Everything
numeric is done here, in code. Anything that cannot be parsed is reported in
needs_review instead of being guessed.
"""

import re
from datetime import date
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from typing import Any

from .receipt_models import Receipt, ReceiptLine, ReviewItem, parse_price_cents

# What the model must return. Kept here so the prompt and the parser agree.
RAW_SCHEMA_EXAMPLE = {
    "store_name": "КАУФЛАНД БЪЛГАРИЯ ЕООД ЕНД КО КД",
    "store_address": "Хипермаркет Кауфланд Бургас-Меден рудник, ул. Отец Матей Миткалото 45",
    "city": "Бургас",
    "date": "28.11.2026",
    "lines": [
        {"text": "КР.МАСЛО ПРЕЗ.125Г", "qty": "1", "unit": "pcs",
         "unit_price": "2,99", "line_total": "2,99", "is_discount": False},
        {"text": "ОТСТЪПКА", "qty": "1", "unit": "pcs",
         "unit_price": "-0,40", "line_total": "-0,40", "is_discount": True},
    ],
    "total": "2,59",
    "unreadable": ["line 4 price is smudged"],
}

# Receipt header text -> chain name exactly as stored in the database
# (prices.chain, loaded by data/ingest.py).
_CHAINS = (
    (("KAUFLAND", "КАУФЛАНД"), "Kaufland"),
    (("BILLA", "БИЛЛА"), "Billa"),
    (("LIDL", "ЛИДЛ"), "Lidl"),
    (("T MARKET", "Т МАРКЕТ", "МАКСИМА"), "T Market"),
    (("FANTASTICO", "ФАНТАСТИКО"), "ФАНТАСТИКО"),
    (("МИНИМАРТ", "MINIMART"), "МИНИМАРТ"),
    (("CBA", "ЦБА", "БУРЛЕКС"), "Бурлекс"),
    (("METRO", "МЕТРО"), "Метро България"),
    (("ПАЦОНИ", "PATZONI"), "ПАЦОНИ"),
    (("ЖАНЕТ",), "ТЪРГОВСКА ВЕРИГА ЖАНЕТ"),
    (("DM ", "ДМ БЪЛГАРИЯ"), "ДМ България"),
    (("LILLY", "ЛИЛИ ДРОГЕРИЕ"), "Lilly Drogerie"),
)

_DATE_PATTERNS = (
    (re.compile(r"(\d{1,2})[./-](\d{1,2})[./-](\d{4})"), "dmy"),
    (re.compile(r"(\d{4})-(\d{2})-(\d{2})"), "ymd"),
    (re.compile(r"(\d{1,2})[./-](\d{1,2})[./-](\d{2})(?!\d)"), "dmy2"),
)

_CITY = re.compile(r"(?:гр\.|град|с\.)\s*([А-ЯA-Z][\w-]+)", re.IGNORECASE)
_CARD_NUMBER = re.compile(r"(?<![0-9])(?:[0-9][ -]?){12,18}[0-9](?![ -]?[0-9])")


def _receipt_text(value: Any) -> str:
    return _CARD_NUMBER.sub("[скрит номер]", str(value or "").strip())


def detect_chain(store_name: str | None) -> str | None:
    if not store_name:
        return None
    upper = store_name.upper()
    for keys, chain in _CHAINS:
        if any(key in upper for key in keys):
            return chain
    return None


def parse_receipt_date(text: str | None) -> date | None:
    if not text:
        return None
    for pattern, kind in _DATE_PATTERNS:
        m = pattern.search(text)
        if not m:
            continue
        a, b, c = (int(x) for x in m.groups())
        try:
            if kind == "ymd":
                return date(a, b, c)
            year = c if kind == "dmy" else 2000 + c
            return date(year, b, a)
        except ValueError:
            return None
    return None


def parse_city(address: str | None) -> str | None:
    if not address:
        return None
    m = _CITY.search(address)
    return m.group(1).capitalize() if m else None


def _parse_qty(text: Any) -> Decimal:
    value = Decimal(str(text).strip().replace(",", "."))
    if value <= 0:
        raise InvalidOperation
    return value


def _product_amounts(item: Any) -> tuple[Decimal, int, int] | None:
    """(qty, printed unit price, line total) of a product line, or None if any is missing."""
    try:
        if not isinstance(item, dict) or item.get("is_discount"):
            return None
        price = str(item.get("unit_price") or "").strip()
        if not price:
            return None
        return _parse_qty(item.get("qty", "1")), parse_price_cents(price), parse_price_cents(str(item.get("line_total", "")))
    except (ValueError, InvalidOperation, TypeError):
        return None


def _adds_up(qty: Decimal, unit_cents: int, total_cents: int) -> bool:
    return abs(qty * unit_cents - total_cents) <= 1  # one cent of rounding


def _is_comment(item: dict[str, Any]) -> bool:
    """A "#..." line with no amount: a non-fiscal comment such as "#Lidl Plus купон"."""
    return str(item.get("text") or "").lstrip().startswith("#") and not str(item.get("line_total") or "").strip()


def _realign_quantity_lines(items: list[Any]) -> list[Any]:
    """Move a "Q x P" line down to the product it belongs to.

    Lidl prints "0,388 x 1,89" on its own line ABOVE the product. The model sometimes
    gives it to the product above instead, so every weighed or multi-pack line is off
    by one. When Q × P does not add up to its own line's total but exactly matches the
    total of the next product, it belongs to that product. Pure arithmetic: nothing is
    moved unless the printed numbers prove it. Works from the bottom up, so a whole
    shifted run is put right.
    """
    items = [dict(i) if isinstance(i, dict) else i for i in items]
    products = [n for n, i in enumerate(items) if isinstance(i, dict) and not i.get("is_discount")]
    for here, below in reversed(list(zip(products, products[1:]))):
        amounts = _product_amounts(items[here])
        if amounts is None or amounts[0] == 1:
            continue
        qty, unit_cents, total_cents = amounts
        try:
            below_total = parse_price_cents(str(items[below].get("line_total", "")))
        except ValueError:
            continue
        if _adds_up(qty, unit_cents, total_cents) or not _adds_up(qty, unit_cents, below_total):
            continue
        current = _product_amounts(items[below])
        if current is not None and _adds_up(*current):
            continue  # the line below already has its own printed price that adds up
        for key in ("qty", "unit", "unit_price"):
            items[below][key] = items[here].get(key)
        items[here].update(qty="1", unit="pcs", unit_price="")
    return items


def build_receipt(raw: dict[str, Any]) -> Receipt:
    """Build a Receipt from the model's raw JSON. Never raises on bad content."""
    review: list[ReviewItem] = []
    lines: list[ReceiptLine] = []

    store_name = _receipt_text(raw.get("store_name"))
    store_address = _receipt_text(raw.get("store_address"))
    city = _receipt_text(raw.get("city"))
    chain = detect_chain(store_name)
    if chain is None:
        review.append(ReviewItem(reason="веригата на магазина не е разпозната"))

    receipt_date = parse_receipt_date(raw.get("date"))
    if receipt_date is None:
        review.append(ReviewItem(reason="датата на бележката не се чете"))

    total_cents = None
    try:
        total_cents = parse_price_cents(str(raw.get("total") or ""))
    except ValueError:
        review.append(ReviewItem(reason="общата сума не се чете"))

    # line_no is the position on the printed receipt, so the user can find it.
    for line_no, item in enumerate(_realign_quantity_lines(list(raw.get("lines") or [])), start=1):
        if isinstance(item, dict) and _is_comment(item):
            continue
        try:
            line_total = parse_price_cents(str(item.get("line_total", "")))
            is_discount = bool(item.get("is_discount")) or line_total < 0
            if is_discount:
                if not lines:
                    raise ValueError("discount before any product")
                prev = lines[-1]
                lines[-1] = prev.model_copy(
                    update={"discount_cents": prev.discount_cents + abs(line_total)}
                )
                continue
            qty = _parse_qty(item.get("qty", "1"))
            printed_price = str(item.get("unit_price") or "").strip()
            if printed_price:
                unit_price_cents = parse_price_cents(printed_price)
            else:
                # Not printed (weighed goods): work it out from the printed total.
                unit_price_cents = max(1, int((Decimal(line_total) / qty).quantize(Decimal(1), rounding=ROUND_HALF_UP)))
            lines.append(
                ReceiptLine(
                    line_no=line_no,
                    name_raw=_receipt_text(item.get("text")) or "?",
                    qty=qty,
                    unit="kg" if item.get("unit") == "kg" else "pcs",
                    unit_price_cents=unit_price_cents,
                    line_total_cents=line_total,
                    unit_price_printed=bool(printed_price),
                )
            )
        except (ValueError, InvalidOperation, TypeError, AttributeError):
            text = _receipt_text(item.get("text")) if isinstance(item, dict) else ""
            review.append(
                ReviewItem(line_no=line_no, reason=f"редът не се чете: {text or '?'}")
            )

    for note in raw.get("unreadable") or []:
        review.append(ReviewItem(reason=f"не се чете: {_receipt_text(note)}"))

    if not lines:
        review.append(ReviewItem(reason="не са намерени продукти"))

    return Receipt(
        chain=chain,
        store_raw=" ".join(p for p in (store_name, store_address) if p) or None,
        city_raw=city or parse_city(store_address),
        date=receipt_date,
        lines=tuple(lines),
        total_cents=total_cents,
        needs_review=tuple(review),
    )
