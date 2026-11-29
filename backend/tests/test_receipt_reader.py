import unittest
from datetime import date
from decimal import Decimal

from backend.app.services.receipt_reader import (
    RAW_SCHEMA_EXAMPLE,
    build_receipt,
    detect_chain,
    parse_receipt_date,
)
from backend.app.services.receipt_validation import validate_receipt


def raw(**overrides):
    return {**RAW_SCHEMA_EXAMPLE, "unreadable": [], **overrides}


class BuildReceiptTest(unittest.TestCase):
    def test_example_parses_and_attaches_discount(self):
        receipt = build_receipt(raw())
        self.assertEqual(receipt.chain, "Kaufland")
        self.assertEqual(receipt.city_raw, "Бургас")
        self.assertEqual(receipt.date, date(2026, 11, 28))
        self.assertEqual(len(receipt.lines), 1)
        line = receipt.lines[0]
        self.assertEqual((line.line_total_cents, line.discount_cents, line.paid_cents), (299, 40, 259))
        self.assertEqual(receipt.total_cents, 259)
        self.assertTrue(receipt.is_valid)

    def test_bad_line_goes_to_review_not_guessed(self):
        lines = [
            {"text": "ХЛЯБ", "qty": "1", "unit": "pcs", "unit_price": "1,2O", "line_total": "1,2O"},
            {"text": "МЛЯКО", "qty": "1", "unit": "pcs", "unit_price": "1,99", "line_total": "1,99"},
        ]
        receipt = build_receipt(raw(lines=lines, total="3,19"))
        self.assertEqual([l.line_no for l in receipt.lines], [2])
        self.assertEqual(receipt.needs_review[0].line_no, 1)

    def test_missing_store_date_total_are_reported(self):
        receipt = build_receipt({"lines": []})
        reasons = " | ".join(r.reason for r in receipt.needs_review)
        for word in ("веригата", "датата", "общата сума", "не са намерени"):
            self.assertIn(word, reasons)

    def test_weighed_goods(self):
        lines = [{"text": "ДОМАТИ", "qty": "0,512", "unit": "kg", "unit_price": "3,99", "line_total": "2,04"}]
        receipt = build_receipt(raw(lines=lines, total="2,04"))
        self.assertEqual(receipt.lines[0].qty, Decimal("0.512"))
        self.assertTrue(validate_receipt(receipt).is_valid)


class HelpersTest(unittest.TestCase):
    def test_chain_detection(self):
        self.assertEqual(detect_chain("БИЛЛА БЪЛГАРИЯ ЕООД"), "Billa")
        self.assertEqual(detect_chain("Lidl България ЕООД енд Ко КД"), "Lidl")
        self.assertIsNone(detect_chain("Магазин Иван"))

    def test_dates(self):
        self.assertEqual(parse_receipt_date("28.11.2026 14:03"), date(2026, 11, 28))
        self.assertEqual(parse_receipt_date("28-11-26"), date(2026, 11, 28))
        self.assertEqual(parse_receipt_date("2026-11-28"), date(2026, 11, 28))
        self.assertIsNone(parse_receipt_date("31.02.2026"))
        self.assertIsNone(parse_receipt_date(None))


class ValidationTest(unittest.TestCase):
    def test_sum_mismatch_is_flagged(self):
        receipt = validate_receipt(build_receipt(raw(total="9,99")))
        self.assertIn("сборът", receipt.needs_review[-1].reason)

    def test_qty_times_price_mismatch_is_flagged(self):
        lines = [{"text": "ВОДА", "qty": "2", "unit": "pcs", "unit_price": "0,89", "line_total": "0,89"}]
        receipt = validate_receipt(build_receipt(raw(lines=lines, total="0,89")))
        self.assertEqual(receipt.needs_review[0].line_no, 1)

    def test_date_outside_loaded_data(self):
        receipt = build_receipt(raw())
        later = validate_receipt(receipt, (date(2025, 11, 1), date(2026, 11, 27)))
        self.assertIn("още не са публикувани", later.needs_review[-1].reason)
        inside = validate_receipt(receipt, (date(2025, 11, 1), date(2026, 11, 28)))
        self.assertTrue(inside.is_valid)



class WeighedGoodsTest(unittest.TestCase):
    """Kaufland prints only weight and total for weighed goods (real receipt, 28.11)."""

    def test_missing_unit_price_is_worked_out_and_not_flagged(self):
        lines = [
            {"text": "Краставици (кг)", "qty": "0,292", "unit": "kg", "unit_price": "", "line_total": "0,35"},
            {"text": "Домати (кг)", "qty": "0,496", "unit": "kg", "unit_price": "", "line_total": "1,17"},
            {"text": "Пилешко филе охл.", "qty": "0,434", "unit": "kg", "unit_price": "", "line_total": "3,32"},
        ]
        receipt = validate_receipt(build_receipt(raw(lines=lines, total="4,84")))
        self.assertTrue(receipt.is_valid, receipt.needs_review)
        self.assertEqual([l.unit_price_printed for l in receipt.lines], [False, False, False])
        self.assertEqual(receipt.lines[1].unit_price_cents, 236)   # 1,17 / 0,496
        self.assertEqual(receipt.lines[1].paid_unit_cents, 236)

    def test_printed_unit_price_is_still_checked(self):
        lines = [{"text": "Домати (кг)", "qty": "0,496", "unit": "kg", "unit_price": "9,99", "line_total": "1,17"}]
        receipt = validate_receipt(build_receipt(raw(lines=lines, total="1,17")))
        self.assertEqual(receipt.needs_review[0].line_no, 1)


class LidlQuantityLineTest(unittest.TestCase):
    """Lidl prints "Q x P" above the product. Real reading of Lidl 244, 24.10.2026:
    the model gave several of those lines to the product above."""

    LINES = [
        {"text": "МИНИ КРОАСАН МАСЛО", "qty": "4,000", "unit": "pcs", "unit_price": "0,20", "line_total": "0,80"},
        {"text": "ОТСТЪПКИ", "qty": "1", "unit": "pcs", "unit_price": "-0,08", "line_total": "-0,08", "is_discount": True},
        {"text": "DG КАПУЧИНО XXL", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "10,69"},
        {"text": "ПРЯСНО МЛЯКО 1,5%", "qty": "3,000", "unit": "pcs", "unit_price": "1,99", "line_total": "1,37"},
        {"text": "ГАУДА НАРЯЗАН", "qty": "0,504", "unit": "kg", "unit_price": "9,20", "line_total": "5,97"},
        {"text": "ВАРЕНО-ПУШЕН СВ. БУТ", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "4,64"},
        {"text": "ИЗВАРА 9 %", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "1,63"},
        {"text": "БУТЕРКА С ШОКОЛАД", "qty": "2,000", "unit": "pcs", "unit_price": "0,15", "line_total": "0,51"},
        {"text": "РУСТИК МИНИБАГЕТА", "qty": "0,388", "unit": "kg", "unit_price": "1,89", "line_total": "0,30"},
        {"text": "БАНАНИ НА КГ", "qty": "3,000", "unit": "kg", "unit_price": "0,35", "line_total": "0,73"},
        {"text": "МИНИ ПОНИЧКА", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "1,05"},
    ]

    def test_shifted_quantity_lines_move_to_the_product_below(self):
        receipt = validate_receipt(build_receipt(raw(lines=self.LINES, total="27,61")))
        by_name = {l.name_raw: l for l in receipt.lines}
        self.assertEqual((by_name["ГАУДА НАРЯЗАН"].qty, by_name["ГАУДА НАРЯЗАН"].unit_price_cents), (Decimal("3.000"), 199))
        self.assertEqual((by_name["ВАРЕНО-ПУШЕН СВ. БУТ"].qty, by_name["ВАРЕНО-ПУШЕН СВ. БУТ"].unit), (Decimal("0.504"), "kg"))
        self.assertEqual((by_name["БАНАНИ НА КГ"].qty, by_name["БАНАНИ НА КГ"].unit_price_cents), (Decimal("0.388"), 189))
        self.assertEqual(by_name["БАНАНИ НА КГ"].unit, "kg")
        self.assertEqual((by_name["МИНИ ПОНИЧКА"].qty, by_name["МИНИ ПОНИЧКА"].unit_price_cents), (Decimal("3.000"), 35))
        self.assertEqual((by_name["ПРЯСНО МЛЯКО 1,5%"].qty, by_name["ПРЯСНО МЛЯКО 1,5%"].paid_unit_cents), (Decimal("1"), 137))
        self.assertEqual(by_name["МИНИ КРОАСАН МАСЛО"].qty, Decimal("4.000"))  # already right: untouched
        self.assertFalse([r for r in receipt.needs_review if r.line_no is not None], receipt.needs_review)

    def test_trailing_minus_discount_and_comment_lines(self):
        lines = [
            {"text": "МИНИ КРОАСАН МАСЛО", "qty": "4,000", "unit": "pcs", "unit_price": "0,20", "line_total": "0,80"},
            {"text": "#Lidl Plus купон", "qty": "", "unit": "pcs", "unit_price": "", "line_total": ""},
            {"text": "ОТСТЪПКИ", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "0,08-", "is_discount": True},
        ]
        receipt = validate_receipt(build_receipt(raw(lines=lines, total="0,72")))
        self.assertTrue(receipt.is_valid, receipt.needs_review)
        self.assertEqual(receipt.lines[0].discount_cents, 8)

    def test_nothing_moves_when_the_numbers_do_not_prove_it(self):
        lines = [
            {"text": "А", "qty": "2", "unit": "pcs", "unit_price": "1,00", "line_total": "1,50"},
            {"text": "Б", "qty": "1", "unit": "pcs", "unit_price": "", "line_total": "3,00"},
        ]
        receipt = build_receipt(raw(lines=lines, total="4,50"))
        self.assertEqual(receipt.lines[0].qty, Decimal("2"))
        self.assertEqual(receipt.lines[1].qty, Decimal("1"))

    def test_a_line_below_with_its_own_good_quantity_keeps_it(self):
        lines = [
            {"text": "А", "qty": "2", "unit": "pcs", "unit_price": "1,00", "line_total": "1,50"},
            {"text": "Б", "qty": "1", "unit": "pcs", "unit_price": "2,00", "line_total": "2,00"},
            {"text": "В", "qty": "2", "unit": "pcs", "unit_price": "1,00", "line_total": "2,00"},
        ]
        receipt = build_receipt(raw(lines=lines, total="5,50"))
        self.assertEqual([l.qty for l in receipt.lines], [Decimal("2"), Decimal("1"), Decimal("2")])


if __name__ == "__main__":
    unittest.main()
