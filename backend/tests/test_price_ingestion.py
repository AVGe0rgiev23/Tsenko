import csv
import io
import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from zipfile import ZipFile

import duckdb

from backend.app.repositories import prices
from data.ingest import HEADER, main


class PriceIngestionTests(unittest.TestCase):
    def test_historical_import_keeps_first_usable_price_and_source(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            database = root / "prices.duckdb"
            day = date(2025, 12, 15)
            source_file = "Billa_130007884.csv"

            csv_text = io.StringIO()
            writer = csv.writer(csv_text)
            writer.writerow(HEADER)
            writer.writerows([
                ("07079", "Billa Burgas", "Milk", "001", "1", "0", ""),
                ("07079", "Billa Burgas", "Milk", "001", "1", "1,70", "2,00"),
                ("07079", "Billa Burgas", "Milk", "001", "1", "1,80", ""),
            ])
            with ZipFile(root / f"{day}.zip", "w") as archive:
                archive.writestr(source_file, csv_text.getvalue())

            arguments = [
                "data.ingest", str(day), "--local-only", "--raw-dir", str(root),
                "--database", str(database),
            ]
            with patch("sys.argv", arguments), patch("builtins.print"):
                main()
                main()

            with duckdb.connect(str(database), read_only=True, config={"threads": 4}) as connection:
                self.assertEqual(connection.execute("SELECT count(*) FROM prices").fetchone(), (1,))
                category_codes = connection.execute("SELECT code FROM categories ORDER BY code").fetchall()
                self.assertEqual([code for (code,) in category_codes], list(range(1, 102)))
                self.assertEqual(
                    connection.execute("SELECT name FROM categories WHERE code = 12").fetchone(),
                    ("Краве масло от 125 г до 250 г",),
                )

            with patch.object(prices, "DATABASE_PATH", database):
                price = prices.get_price("Billa", "Billa Burgas", "001", day)
                self.assertIsNotNone(price)
                self.assertEqual(price["regular_cents"], 87)
                self.assertEqual(price["effective_cents"], 87)
                self.assertTrue(price["converted"])
                self.assertEqual((price["source_file"], price["source_date"], price["source_row"]),
                                 (source_file, day, 3))
                self.assertEqual(
                    [row["source_row"] for row in prices.list_anomalies(type="duplicate_row", date=day)],
                    [3, 4],
                )
                self.assertEqual(
                    [row["source_row"] for row in prices.list_anomalies(type="zero_price", date=day)],
                    [2],
                )
