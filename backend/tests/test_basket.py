import unittest
from datetime import date

from backend.app.services.basket import Offer, compare_basket


class BasketTests(unittest.TestCase):
    def test_totals_can_compare_only_complete_stores(self):
        source_date = date(2026, 11, 26)
        butter = Offer(299, "EXACT", "test-a.csv", source_date)
        result = compare_basket(
            {"butter": 2, "milk": 1},
            {
                "a": {"butter": butter, "milk": Offer(150, "HIGH", "test-a.csv", source_date)},
                "b": {
                    "butter": Offer(429, "HIGH", "test-b.csv", source_date),
                    "milk": Offer(100, "EXACT", "test-b.csv", source_date),
                },
                "c": {"milk": Offer(75, "EXACT", "test-c.csv", source_date)},
            },
        )

        self.assertEqual(result.cheapest_store_id, "a")
        cheapest, expensive, partial = result.stores
        self.assertEqual((cheapest.total_cents, cheapest.coverage, cheapest.savings_cents), (748, 1, 0))
        self.assertEqual(cheapest.lines[0].offer, butter)
        self.assertEqual((expensive.total_cents, expensive.savings_cents), (958, 210))
        self.assertEqual((partial.total_cents, partial.coverage, partial.savings_cents), (75, 0.5, None))
        self.assertEqual(partial.missing_product_ids, ("butter",))

    def test_low_confidence_and_invalid_prices_do_not_count(self):
        source_date = date(2026, 11, 26)
        result = compare_basket(
            {"milk": 1},
            {
                "a": {"milk": Offer(100, "POSSIBLE", "test-a.csv", source_date)},
                "b": {"milk": Offer(0, "EXACT", "test-b.csv", source_date)},
            },
        )

        self.assertIsNone(result.cheapest_store_id)
        for store in result.stores:
            self.assertEqual(store.missing_product_ids, ("milk",))
            self.assertEqual(store.coverage, 0)
            self.assertIsNone(store.savings_cents)

    def test_equal_totals_have_a_stable_winner(self):
        offer = Offer(199, "EXACT", "test.csv", date(2026, 11, 26))
        result = compare_basket({"milk": 1}, {"z": {"milk": offer}, "a": {"milk": offer}})
        self.assertEqual(result.cheapest_store_id, "a")
        self.assertEqual([store.savings_cents for store in result.stores], [0, 0])

    def test_empty_and_invalid_baskets_are_rejected(self):
        for quantities in ({}, {"milk": 0}, {"milk": -1}, {"milk": True}, {"milk": 1.5}):
            with self.subTest(quantities=quantities), self.assertRaises(ValueError):
                compare_basket(quantities, {})

    def test_city_without_stores_has_no_cheapest_store(self):
        result = compare_basket({"milk": 1}, {})
        self.assertEqual(result.stores, ())
        self.assertIsNone(result.cheapest_store_id)
