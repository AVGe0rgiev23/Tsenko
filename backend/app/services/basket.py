from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from typing import Literal


@dataclass(frozen=True)
class Offer:
    effective_price_cents: int
    confidence: Literal["EXACT", "HIGH", "POSSIBLE", "NOT COMPARABLE"]
    source_file: str
    source_date: date
    source_row: int | None = None


@dataclass(frozen=True)
class BasketLine:
    product_id: str
    quantity: int
    offer: Offer

    @property
    def total_cents(self) -> int:
        return self.offer.effective_price_cents * self.quantity


@dataclass(frozen=True)
class StoreBasket:
    store_id: str
    lines: tuple[BasketLine, ...]
    missing_product_ids: tuple[str, ...]
    savings_cents: int | None

    @property
    def total_cents(self) -> int:
        return sum(line.total_cents for line in self.lines)

    @property
    def coverage(self) -> float:
        return len(self.lines) / (len(self.lines) + len(self.missing_product_ids))


@dataclass(frozen=True)
class BasketComparison:
    stores: tuple[StoreBasket, ...]
    cheapest_store_id: str | None


def compare_basket(
    quantities: Mapping[str, int],
    offers_by_store: Mapping[str, Mapping[str, Offer]],
) -> BasketComparison:
    """Compare pre-matched offers for one city and date, using whole packages."""
    if not quantities or any(
        type(quantity) is not int or quantity <= 0 for quantity in quantities.values()
    ):
        raise ValueError("A basket must contain products with positive integer quantities")

    complete_totals = {}
    priced_stores = []
    for store_id, offers in offers_by_store.items():
        lines = []
        missing = []
        for product_id, quantity in quantities.items():
            offer = offers.get(product_id)
            if (
                offer is None
                or offer.confidence not in {"EXACT", "HIGH"}
                or offer.effective_price_cents <= 0
            ):
                missing.append(product_id)
                continue
            lines.append(BasketLine(product_id, quantity, offer))

        if not missing:
            complete_totals[store_id] = sum(line.total_cents for line in lines)
        priced_stores.append((store_id, tuple(lines), tuple(missing)))

    cheapest = min(
        complete_totals,
        key=lambda store_id: (complete_totals[store_id], store_id),
        default=None,
    )
    stores = tuple(
        StoreBasket(
            store_id,
            lines,
            missing,
            complete_totals[store_id] - complete_totals[cheapest]
            if cheapest is not None and not missing
            else None,
        )
        for store_id, lines, missing in priced_stores
    )
    return BasketComparison(stores, cheapest)
