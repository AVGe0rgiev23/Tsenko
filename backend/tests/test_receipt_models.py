import unittest
from datetime import date
from decimal import Decimal

from pydantic import ValidationError

from backend.app.services.receipt_models import (
    MatchSuggestion,
    Receipt,
    ReceiptLine,
    ReviewItem,
    parse_price_cents,
)

SAMPLE = {
    "chain": "Kaufland",
    "store_raw": "Кауфланд Бургас ул. ...",
    "city_raw": "Бургас",
    "date": "2026-11-28",
    "lines": [
        {
            "line_no": 1,
            "name_raw": "КР.МАСЛО ПРЕЗ.125Г",
            "qty": 1,
            "unit": "pcs",
            "unit_price_cents": 299,
            "line_total_cents": 299,
            "discount_cents": 0,
        }
    ],
    "total_cents": 2345,
    "needs_review": [{"line_no": 3, "reason": "price unreadable"}],
}


class ParsePriceTest(unittest.TestCase):
    def test_accepts_printed_formats(self):
        cases = {
            "2,99": 299,
            "2.99": 299,
            "12": 1200,
            "0,5": 50,
            "1 234,50": 123450,
            "1.234,50": 123450,
            "1,234.50": 123450,
            "4,29 €": 429,
            "4.29 EUR": 429,
            "-0,40": -40,
        }
        for text, cents in cases.items():
            with self.subTest(text=text):
                self.assertEqual(parse_price_cents(text), cents)

    def test_refuses_ambiguous_or_garbage(self):
        for text in ["", "abc", "2,9O", "1.234", "2,999", "1..2"]:
            with self.subTest(text=text):
                with self.assertRaises(ValueError):
                    parse_price_cents(text)


class ReceiptModelTest(unittest.TestCase):
    def test_sample_from_team_doc_parses(self):
        receipt = Receipt.model_validate(SAMPLE)
        self.assertEqual(receipt.date, date(2026, 11, 28))
        self.assertEqual(receipt.lines[0].qty, Decimal(1))
        self.assertEqual(receipt.needs_review, (ReviewItem(line_no=3, reason="price unreadable"),))
        self.assertFalse(receipt.is_valid)

    def test_paid_cents_subtracts_discount(self):
        line = ReceiptLine(
            line_no=1, name_raw="X", qty=Decimal("0.512"), unit="kg",
            unit_price_cents=399, line_total_cents=204, discount_cents=20,
        )
        self.assertEqual(line.paid_cents, 184)

    def test_rejects_non_positive_money_and_unknown_fields(self):
        bad_lines = [
            {**SAMPLE["lines"][0], "unit_price_cents": 0},
            {**SAMPLE["lines"][0], "qty": 0},
            {**SAMPLE["lines"][0], "unit": "box"},
            {**SAMPLE["lines"][0], "price_eur": 2.99},
        ]
        for line in bad_lines:
            with self.subTest(line=line):
                with self.assertRaises(ValidationError):
                    ReceiptLine.model_validate(line)

    def test_match_suggestion_confidence_is_closed_set(self):
        with self.assertRaises(ValidationError):
            MatchSuggestion(product_code="1", reason="r", confidence="maybe")


if __name__ == "__main__":
    unittest.main()
