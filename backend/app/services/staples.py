import json
from dataclasses import dataclass
from datetime import date
from hashlib import sha256

from backend.app.repositories.prices import get_catalog_prices
from backend.app.services.basket import Offer
from data.database import DATA_DIR


_catalog = json.loads((DATA_DIR / "staple_catalog.json").read_text(encoding="utf-8"))
PRODUCTS = {product["id"]: product for product in _catalog["products"]}
_PRODUCT_IDS = {
    (retailer["chain"], retailer["product_code"]): product_id
    for product_id, product in PRODUCTS.items()
    for retailer in product["retailers"]
}


@dataclass(frozen=True)
class StorePrice:
    regular_cents: int
    promo_cents: int | None
    offer: Offer


@dataclass(frozen=True)
class CatalogSnapshot:
    city: dict[str, str]
    date: date
    stores: dict[str, dict[str, str]]
    prices_by_store: dict[str, dict[str, StorePrice]]


def load_catalog_snapshot(city: str) -> CatalogSnapshot | None:
    rows = get_catalog_prices(city, tuple(_PRODUCT_IDS))
    if not rows:
        return None

    day = rows[0]["date"]
    stores = {}
    prices_by_store = {}
    for row in rows:
        chain, store = row["chain"], row["store"]
        if chain is None:
            continue
        store_id = sha256(f"{city}\0{chain}\0{store}".encode()).hexdigest()[:24]
        stores[store_id] = {"id": store_id, "chain": chain, "name": store}
        prices = prices_by_store.setdefault(store_id, {})
        if row["product_code"] is None:
            continue
        product_id = _PRODUCT_IDS[chain, row["product_code"]]
        product = PRODUCTS[product_id]
        if row["category"] != product["category"]:
            continue
        prices[product_id] = StorePrice(
            regular_cents=row["regular_cents"],
            promo_cents=row["promo_cents"],
            offer=Offer(
                effective_price_cents=row["effective_cents"],
                confidence=product["match_level"],
                source_file=row["source_file"],
                source_date=day,
                source_row=row["source_row"],
            ),
        )

    return CatalogSnapshot({"code": city, "name": rows[0]["city_name"]}, day, stores, prices_by_store)
