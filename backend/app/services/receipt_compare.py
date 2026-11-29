import re
from decimal import ROUND_HALF_UP, Decimal
from hashlib import sha256
from typing import Any

from ..repositories import prices
from .ai_client import AIClient
from .match_shortlist import verifiable_candidates
from .match_suggest import suggest_match
from .receipt_models import MatchCandidate, Receipt, ReceiptLine


_STREET = re.compile(r"\b(?:ул(?:ица)?|бул(?:евард)?)(?:\.\s*|\s+)([^,;]+)", re.IGNORECASE)
_HOUSE_NUMBER = re.compile(r"(?<!\w)(\d+[а-яa-z]?)(?!\w)", re.IGNORECASE)
_JK = re.compile(r"\bж к\b")
_CITY_PREFIX = re.compile(r"^(?:гр|град|с|село)\s+", re.IGNORECASE)


def _words(text: str) -> str:
    words = " ".join(re.findall(r"[^\W_]+", text.casefold()))
    return _JK.sub("жк", words)  # "ж.к." and "жк." are the same word


def _address(text: str) -> tuple[str, str | None] | None:
    street = _STREET.search(text)
    if street is None:
        return None
    text = street[1]
    number = _HOUSE_NUMBER.search(text)
    return (_words(text[:number.start()]), number[1].casefold()) if number else (_words(text), None)


def _place(store_name: str) -> str | None:
    """The neighbourhood or street after the last "/" in a KZP store name, as words."""
    if "/" not in store_name:
        return None
    place = _words(store_name.rsplit("/", 1)[1])
    return place if len(place.split()) >= 2 else None  # one word ("Бургас") says too little


def _find_store(receipt: Receipt) -> dict[str, str] | None:
    if not receipt.chain or not receipt.city_raw:
        return None
    city_name = _CITY_PREFIX.sub("", _words(receipt.city_raw))
    city_codes = {
        city["code"] for city in prices.list_cities()
        if city_name in (city["code"], _CITY_PREFIX.sub("", _words(city["name"])))
    }
    if len(city_codes) != 1:
        return None

    city_code = next(iter(city_codes))
    candidates = prices.find_stores(receipt.chain, city_code)
    store_raw = receipt.store_raw or ""
    address = _address(store_raw)
    if address is not None:
        candidates = [store for store in candidates if _address(store["name"]) == address]
    elif len(candidates) > 1:
        raw = f" {_words(store_raw)} "
        by_name = [store for store in candidates if f" {_words(store['name'])} " in raw]
        if len(by_name) != 1:
            # KZP names like "244 - Бургас/ж.к. Братя Миладинови" rarely appear whole on the
            # receipt ("Лидл Бургас 0244 ... жк.\"Братя Миладинови\""). Match the part after "/".
            by_name = [store for store in candidates
                       if (place := _place(store["name"])) and f" {place} " in raw]
        candidates = by_name
    if len(candidates) != 1:
        return None

    chain, name = candidates[0]["chain"], candidates[0]["name"]
    store_id = sha256(f"{city_code}\0{chain}\0{name}".encode()).hexdigest()[:24]
    return {"id": store_id, "chain": chain, "name": name}


def _match(line: ReceiptLine, candidates: list[MatchCandidate], ai: AIClient | None) -> str | None:
    matches = verifiable_candidates(line.name_raw, line.unit, candidates)
    if len(matches) != 1:
        return None
    candidate, direct = matches[0]
    if direct:
        return candidate.product_code
    if ai is not None:
        suggestion = suggest_match(line.name_raw, [candidate], ai)
        if suggestion.confidence == "high":
            return suggestion.product_code
    return None


def compare_receipt(receipt: Receipt, *, ai: AIClient | None = None) -> dict[str, Any]:
    """Compare validated receipt lines with official prices on that store's receipt date."""
    store = _find_store(receipt) if receipt.is_valid and receipt.date else None
    rows = prices.get_store_products(store["chain"], store["name"], receipt.date) if store else []
    by_code = {row["product_code"]: row for row in rows if row["effective_cents"] > 0}
    candidates = [
        MatchCandidate(product_code=code, name=row["name"], category=row["category"],
                       price_cents=row["effective_cents"])
        for code, row in by_code.items()
    ]
    summary = {"checked": 0, "mismatched": 0, "difference_cents": 0, "not_found": 0}
    lines = []
    for line in receipt.lines:
        paid = line.paid_unit_cents
        code = _match(line, candidates, ai)
        row = by_code.get(code)
        result: dict[str, Any] = {
            "line_no": line.line_no, "status": "not_found", "paid_cents": paid,
            "reported_cents": None, "product_code": None, "match_level": None,
            "source_file": None, "source_date": None, "source_row": None,
        }
        if row is None:
            summary["not_found"] += 1
        else:
            reported = row["effective_cents"]
            # Two honest readings of what was paid per unit: after the discounts
            # printed under the line (store promotions), or the shelf price before
            # them (loyalty coupons such as Lidl Plus are not in the official file).
            # Compare with the one closer to the reported price.
            if line.unit_price_printed and line.discount_cents:
                paid = min((paid, line.unit_price_cents), key=lambda value: abs(value - reported))
            elif line.unit_price_printed and abs(line.unit_price_cents - reported) < abs(paid - reported):
                paid = line.unit_price_cents  # printed price avoids total / weight rounding
            result["paid_cents"] = paid
            difference = paid - reported
            if difference == 0:
                status = "match"
            elif abs(difference) <= 5:
                status = "rounding"
            else:
                status = "higher" if difference > 0 else "lower"
            summary["checked"] += 1
            if status == "higher":
                official_line_total = int((line.qty * reported).quantize(Decimal(1), rounding=ROUND_HALF_UP))
                summary["mismatched"] += 1
                summary["difference_cents"] += line.paid_cents - official_line_total
            result.update(
                status=status, reported_cents=reported, product_code=code, match_level="HIGH",
                source_file=row["source_file"], source_date=row["source_date"].isoformat(),
                source_row=row["source_row"],
            )
        lines.append(result)
    return {"store": store, "date": receipt.date.isoformat() if receipt.date else None,
            "lines": lines, "summary": summary}
