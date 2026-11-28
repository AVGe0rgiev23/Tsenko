from dataclasses import dataclass
from datetime import date
from hashlib import sha256

from backend.app.repositories.prices import get_catalog_prices, list_staple_products
from backend.app.services.basket import Offer


@dataclass(frozen=True)
class StorePrice:
    regular_cents: int
    promo_cents: int | None
    offer: Offer


@dataclass(frozen=True)
class CatalogSnapshot:
    city: dict[str, str]
    date: date
    products: dict[str, dict]
    stores: dict[str, dict[str, str]]
    prices_by_store: dict[str, dict[str, StorePrice]]


def load_catalog_snapshot(city: str) -> CatalogSnapshot | None:
    rows = get_catalog_prices(city)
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
        product_id = row["product_id"]
        if product_id is None:
            continue
        prices[product_id] = StorePrice(
            regular_cents=row["regular_cents"],
            promo_cents=row["promo_cents"],
            offer=Offer(
                effective_price_cents=row["effective_cents"],
                confidence=row["match_level"],
                source_file=row["source_file"],
                source_date=day,
                source_row=row["source_row"],
            ),
        )

    return CatalogSnapshot(
        city={"code": city, "name": rows[0]["city_name"]},
        date=day,
        products={product["id"]: product for product in list_staple_products()},
        stores=stores,
        prices_by_store=prices_by_store,
    )
