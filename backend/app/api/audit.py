"""GET /audit: anomalies in the official data (team doc, sections 2 and 17).

Returns the AuditResponse shape of frontend/src/lib/api/types.ts. Until
RFHristova23's list_anomalies() lands, it serves a few real rows found in the
27.11.2026 archive, so the app can be built against true examples.
"""

from collections.abc import Callable
from typing import Any

from fastapi import APIRouter, Depends, Query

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


def get_list_anomalies() -> ListAnomalies:
    # Replaced by RFHristova23's list_anomalies() when it lands.
    return sample_anomalies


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
