"""GET /audit: anomalies in the official data (team doc, sections 2 and 17).

Returns the AuditResponse shape of frontend/src/lib/api/types.ts, built from
the anomalies table of the newest loaded day (RFHristova23's data layer). If
no data is loaded yet, it serves a few real rows from the 27.11.2026 archive.
"""

from collections.abc import Callable
from typing import Any

from fastapi import APIRouter, Depends, Query

from ..repositories import prices
from .errors import ApiError

AUDIT_KINDS = (
    "zero_price",
    "non_numeric_price",
    "promo_above_regular",
    "promo_equals_regular",
    "duplicate_row",
    "broken_header",
    "invalid_category",
    "chain_not_reported",
)

# Real rows from https://kolkostruva.bg/opendata_files/2026-11-27.zip
SAMPLE_ANOMALIES: list[dict[str, Any]] = [
    {
        "kind": "zero_price",
        "chain": "Кауфланд България",
        "store_name": "Кауфланд София-Младост -  rp.София,ул. Филип Аврамов 3",
        "product_name": "Ябълки Йонапринс кг",
        "details": "Цена на дребно 0, цена в промоция 0.79",
        "source": {"file": "Кауфланд България_131129282.csv", "date": "2026-11-27"},
    },
    {
        "kind": "promo_above_regular",
        "chain": "HIT-MAX (ХИТ ХИПЕРМАРКЕТ ЕООД)",
        "store_name": "ОНЛАЙН МАГАЗИН ГЛАДЕН.БГ - СОФИЯ, ЖК МЛАДОСТ 2",
        "product_name": "КРАВЕ СИРЕНЕ САЯНА",
        "details": "Цена на дребно 6.59, „промоция“ 6.89",
        "source": {"file": "HIT-MAX (ХИТ ХИПЕРМАРКЕТ ЕООД)_131016929.csv", "date": "2026-11-27"},
    },
    {
        "kind": "broken_header",
        "chain": "ОГАФАРМ (ЕВАРОС ЕООД)",
        "store_name": None,
        "product_name": None,
        "details": "Заглавният ред и стойностите съдържат интервал преди кавичките",
        "source": {"file": "ОГАФАРМ (ЕВАРОС ЕООД)_106609436.csv", "date": "2026-11-27"},
    },
]

ListAnomalies = Callable[..., list[dict[str, Any]]]

router = APIRouter()


def sample_anomalies(kind: str | None = None, chain: str | None = None, **_: Any) -> list[dict[str, Any]]:
    return [
        a for a in SAMPLE_ANOMALIES
        if (kind is None or a["kind"] == kind) and (chain is None or chain in a["chain"])
    ]


_DETAILS = {
    "zero_price": "Цена на дребно 0",
    "non_numeric_price": "Цената не е число: {value}",
    "promo_above_regular": "„Промоция“ {value} е по-висока от редовната цена",
    "promo_equals_regular": "„Промоция“ {value}, равна на редовната цена",
    "duplicate_row": "Продукт {value} е подаден повече от веднъж за този обект",
    "broken_header": "Повреден заглавен ред на файла",
    "invalid_category": "Невалидна категория: {value}",
    "chain_not_reported": "Веригата не е подала данни за този ден",
}


_SEVERITY = {kind: rank for rank, kind in enumerate((
    "promo_above_regular", "zero_price", "non_numeric_price", "chain_not_reported",
    "invalid_category", "broken_header", "promo_equals_regular", "duplicate_row",
))}


def to_audit_item(row: dict[str, Any]) -> dict[str, Any]:
    """Map a row of RFHristova23's anomalies table to the frontend AuditItem shape."""
    kind = row["type"]
    details = _DETAILS.get(kind, kind).format(value=row.get("value") or "")
    source: dict[str, Any] = {"file": row.get("source_file") or "", "date": str(row.get("source_date") or row.get("date"))}
    if row.get("source_row"):
        source["row"] = row["source_row"]
    return {
        "kind": kind,
        "chain": row["chain"],
        "store_name": row.get("store"),
        "product_name": row.get("product"),
        "details": details,
        "source": source,
    }


def database_anomalies(kind: str | None = None, chain: str | None = None, **_: Any) -> list[dict[str, Any]]:
    """Anomalies of the newest loaded day from the database, or the samples if it is empty."""
    _, last = prices.loaded_date_range()
    if last is None:
        return sample_anomalies(kind=kind, chain=chain)
    rows = prices.list_anomalies(type=kind, chain=chain, date=last)
    # Most telling first: what misleads a shopper, then broken data, then noise.
    rows.sort(key=lambda r: _SEVERITY.get(r["type"], len(_SEVERITY)))
    return [to_audit_item(r) for r in rows]


def get_list_anomalies() -> ListAnomalies:
    return database_anomalies


@router.get("/audit")
def get_audit(
    kind: str | None = Query(default=None),
    chain: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=200, ge=1, le=1000),
    list_anomalies: ListAnomalies = Depends(get_list_anomalies),
):
    if kind is not None and kind not in AUDIT_KINDS:
        raise ApiError("bad_request", "Непознат вид аномалия.")
    items = list_anomalies(kind=kind, chain=chain)[:limit]
    latest = max((i["source"]["date"] for i in items), default=None)
    return {"date": latest, "items": items}
