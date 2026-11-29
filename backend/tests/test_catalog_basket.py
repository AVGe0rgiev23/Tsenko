import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import duckdb

from backend.app.api.basket import BasketRequest, basket, products
from backend.app.repositories import prices
from data.database import SCHEMA, initialize_database


class CatalogBasketTests(unittest.TestCase):
    def test_both_routes_use_one_city_date_and_keep_partial_stores(self):
        with TemporaryDirectory() as directory:
            database = Path(directory) / "prices.duckdb"
            with duckdb.connect(str(database), config={"threads": 4}) as connection:
                connection.execute(SCHEMA)
                connection.execute("INSERT INTO settlements VALUES ('07079', 'Бургас')")
                connection.executemany(
                    "INSERT INTO prices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        (date(2026, 11, 27), "Billa", "Billa A", "38105295", "07079",
                         "Président 125 г", 12, 434, 429, 429, False, "billa.csv", 42),
                        (date(2026, 11, 27), "Kaufland", "Kaufland A", "00600181", "07079",
                         "Président 125 г", 12, 299, None, 299, False, "kaufland.csv", 44),
                        (date(2026, 11, 27), "Lidl", "Lidl A", "7201073", "07079",
                         "Devin 1,5 л", 73, 100, None, 100, False, "lidl.csv", 45),
                        (date(2026, 11, 26), "Kaufland", "Kaufland A", "00600181", "07079",
                         "Président 125 г", 12, 250, None, 250, False, "older.csv", 40),
                        (date(2026, 11, 28), "Kaufland", "Kaufland A", "00600181", "68134",
                         "Président 125 г", 12, 200, None, 200, False, "sofia.csv", 41),
                    ],
                )

                initialize_database(connection)
                initialize_database(connection)
                product_count, retailer_count = connection.execute("""
                    SELECT count(*), sum(len(retailer_codes)) FROM staple_products
                """).fetchone()
                self.assertEqual((product_count, retailer_count), (100, 205))

            product_id = "president-butter-125g"
            request = BasketRequest(city="07079", items=[{"product_id": product_id, "quantity": 2}])
            with patch.object(prices, "DATABASE_PATH", database):
                catalog = products("07079")
                result = basket(request)

        self.assertEqual(catalog["city"], {"code": "07079", "name": "Бургас"})
        self.assertEqual(catalog["date"], "2026-11-27")
        self.assertEqual(result["date"], catalog["date"])
        butter = next(product for product in catalog["products"] if product["id"] == product_id)
        billa, kaufland = butter["prices"]
        self.assertEqual((billa["regular_price"], billa["promo_price"], billa["effective_price"]),
                         (4.34, 4.29, 4.29))
        self.assertEqual(kaufland["source"], {"file": "kaufland.csv", "date": "2026-11-27", "row": 44})
        self.assertEqual(result["cheapest_store_id"], kaufland["store"]["id"])
        self.assertEqual((result["min_total"], result["max_total"]), (5.98, 8.58))
        self.assertEqual(result["stores"][0]["overpay_vs_cheapest"], 2.60)
        lidl = next(store for store in result["stores"] if store["store"]["chain"] == "Lidl")
        self.assertEqual(lidl["missing_product_ids"], (product_id,))
        self.assertEqual(lidl["coverage"], 0)
        self.assertIsNone(lidl["overpay_vs_cheapest"])
