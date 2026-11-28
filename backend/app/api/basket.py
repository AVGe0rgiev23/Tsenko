from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field, StringConstraints

from backend.app.api.errors import ApiError
from backend.app.services.basket import Offer, compare_basket
from backend.app.services.staples import PRODUCTS, CatalogSnapshot, load_catalog_snapshot


router = APIRouter()
CityCode = Annotated[str, StringConstraints(pattern=r"^[0-9]{5}$")]


class BasketItem(BaseModel):
    product_id: str
    quantity: int = Field(gt=0, strict=True)


class BasketRequest(BaseModel):
    city: CityCode
    items: list[BasketItem] = Field(min_length=1)


def _snapshot(city: str) -> CatalogSnapshot:
    snapshot = load_catalog_snapshot(city)
    if snapshot is None:
        raise ApiError("bad_request", "Няма данни за цените в избрания град.")
    return snapshot


def _euros(cents: int) -> float:
    return cents / 100


def _source(offer: Offer) -> dict[str, str | int]:
    source: dict[str, str | int] = {"file": offer.source_file, "date": offer.source_date.isoformat()}
    if offer.source_row is not None:
        source["row"] = offer.source_row
    return source


@router.get("/products")
def products(city: Annotated[CityCode, Query()]) -> dict:
    snapshot = _snapshot(city)
    items = []
    for product_id, product in PRODUCTS.items():
        prices = []
        for store_id, store_prices in snapshot.prices_by_store.items():
            price = store_prices.get(product_id)
            if price is None:
                continue
            prices.append({
                "store": snapshot.stores[store_id],
                "regular_price": _euros(price.regular_cents),
                "promo_price": _euros(price.promo_cents) if price.promo_cents is not None else None,
                "effective_price": _euros(price.offer.effective_price_cents),
                "match_level": price.offer.confidence,
                "source": _source(price.offer),
            })
        package = product["package"]
        items.append({
            "id": product_id,
            "name": product["name"],
            "category": product["category"],
            "size": package["amount"] * package["count"],
            "unit": package["unit"],
            "prices": prices,
        })
    return {"city": snapshot.city, "date": snapshot.date.isoformat(), "products": items}


@router.post("/basket")
def basket(request: BasketRequest) -> dict:
    quantities = {}
    for item in request.items:
        if item.product_id not in PRODUCTS:
            raise ApiError("bad_request", "Кошницата съдържа продукт извън каталога.")
        quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity

    snapshot = _snapshot(request.city)
    comparison = compare_basket(
        quantities,
        {store_id: {product_id: price.offer for product_id, price in prices.items()}
         for store_id, prices in snapshot.prices_by_store.items()},
    )
    stores = []
    complete_totals = []
    for store in comparison.stores:
        if not store.missing_product_ids:
            complete_totals.append(store.total_cents)
        savings = _euros(store.savings_cents) if store.savings_cents is not None else None
        stores.append({
            "store": snapshot.stores[store.store_id],
            "total": _euros(store.total_cents),
            "coverage": store.coverage,
            "missing_product_ids": store.missing_product_ids,
            "overpay_vs_cheapest": savings,
            "lines": [{
                "product_id": line.product_id,
                "quantity": line.quantity,
                "effective_price": _euros(line.offer.effective_price_cents),
                "line_total": _euros(line.total_cents),
                "match_level": line.offer.confidence,
                "source": _source(line.offer),
            } for line in store.lines],
        })
    return {
        "city": snapshot.city,
        "date": snapshot.date.isoformat(),
        "stores": stores,
        "cheapest_store_id": comparison.cheapest_store_id,
        "min_total": _euros(min(complete_totals)) if complete_totals else None,
        "max_total": _euros(max(complete_totals)) if complete_totals else None,
    }
