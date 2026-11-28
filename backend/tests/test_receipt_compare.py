import unittest
from datetime import date
from unittest.mock import patch

from backend.app.services.ai_client import FakeAIClient
from backend.app.services.receipt_compare import compare_receipt
from backend.app.services.receipt_models import Receipt


DAY = date(2026, 11, 18)
STORE = "Кауфланд Бургас-Меден рудник - rp.Бургас,ул. Отец Матей Миткалото 45"
ROSHEN = {
    "product_code": "00083389", "name": "Roshen шоколад млечен аеро 80г",
    "category": 69, "effective_cents": 149, "source_file": "Кауфланд България_131129282.csv",
    "source_date": DAY, "source_row": 42,
}


def receipt(lines: list[tuple], address: str | None = "ул.Отец Матей Миткалото 45") -> Receipt:
    return Receipt.model_validate({
        "chain": "Kaufland", "city_raw": "гр. Бургас", "store_raw": address, "date": DAY,
        "total_cents": sum(total - discount for _, _, _, total, discount in lines),
        "lines": [{
            "line_no": index, "name_raw": name, "qty": qty, "unit": "pcs",
            "unit_price_cents": price, "line_total_cents": total, "discount_cents": discount,
        } for index, (name, qty, price, total, discount) in enumerate(lines, start=1)],
    })


class ReceiptCompareTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch("backend.app.repositories.prices.list_cities", return_value=[
            {"code": "07079", "name": "Бургас"},
        ]))
        self.enterContext(patch("backend.app.repositories.prices.find_stores", return_value=[
            {"chain": "Kaufland", "name": STORE},
            {"chain": "Kaufland", "name": "Кауфланд Бургас - ул. Отец Матей Миткалото 46"},
        ]))
        self.lookup = self.enterContext(patch("backend.app.repositories.prices.get_store_products",
                                             return_value=[ROSHEN]))

    def test_receipt_date_discount_tolerance_unmatched_and_line_savings(self):
        name = "РОШЕН ШОКОЛАД 80Г"
        result = compare_receipt(receipt([
            (name, 1, 150, 150, 1),
            (name, 1, 154, 154, 0),
            (name, 2, 170, 340, 4),
            (name, 1, 142, 142, 0),
            ("РОШЕН ШОКОЛАД 90Г", 1, 160, 160, 0),
        ]))
        self.lookup.assert_called_once_with("Kaufland", STORE, DAY)
        self.assertEqual([line["status"] for line in result["lines"]],
                         ["match", "rounding", "higher", "lower", "not_found"])
        self.assertEqual(result["lines"][0]["source_row"], 42)
        self.assertEqual(result["lines"][2]["paid_cents"], 168)
        self.assertEqual(result["summary"], {"checked": 4, "mismatched": 1,
                                            "difference_cents": 38, "not_found": 1})

    def test_multiple_stores_without_an_address_are_never_chosen(self):
        result = compare_receipt(receipt([("РОШЕН ШОКОЛАД 80Г", 1, 149, 149, 0)], address=None))
        self.assertIsNone(result["store"])
        self.assertEqual(result["lines"][0]["status"], "not_found")
        self.lookup.assert_not_called()

    def test_store_found_by_neighbourhood_when_the_receipt_has_no_street(self):
        lidl = "244 - Бургас/ж.к. Братя Миладинови"
        self.enterContext(patch("backend.app.repositories.prices.find_stores", return_value=[
            {"chain": "Lidl", "name": "230 - Бургас/ж.к. Изгрев бл.207"},
            {"chain": "Lidl", "name": lidl},
            {"chain": "Lidl", "name": "123 - Бургас/ул. Транспортна 21"},
        ]))
        r = receipt([("РОШЕН ШОКОЛАД 80Г", 1, 149, 149, 0)],
                    address='Лидл Бургас 0244, Бургас,жк."Братя Миладинови"бл.118,вх.1')
        compare_receipt(r.model_copy(update={"chain": "Lidl"}))
        self.lookup.assert_called_once_with("Lidl", lidl, DAY)

    def test_ambiguous_items_are_never_chosen_even_with_ai_available(self):
        self.lookup.return_value = [ROSHEN, {**ROSHEN, "product_code": "variant",
                                           "name": "Рошен шоколад черен 80г"}]
        ai = FakeAIClient(match={"product_code": "00083389", "confidence": "high"})
        result = compare_receipt(receipt([("РОШЕН ШОКОЛАД 80Г", 1, 149, 149, 0)]), ai=ai)
        self.assertEqual(result["lines"][0]["status"], "not_found")
        self.assertEqual(ai.calls, 0)

    def test_abbreviation_requires_high_confidence_on_the_compatible_candidate(self):
        self.lookup.return_value = [{**ROSHEN, "product_code": "00600181", "category": 12,
                                     "name": "President Краве масло пакет 125 гр.", "effective_cents": 299}]
        input_receipt = receipt([("КР.МАСЛО ПРЕЗ.125Г", 1, 299, 299, 0)])
        for confidence, status in (("low", "not_found"), ("high", "match")):
            with self.subTest(confidence=confidence):
                ai = FakeAIClient(match={"product_code": "00600181", "reason": "same product",
                                        "confidence": confidence})
                result = compare_receipt(input_receipt, ai=ai)
                self.assertEqual(result["lines"][0]["status"], status)

    def test_weighted_line_uses_the_discounted_price_per_kg_and_actual_quantity(self):
        self.lookup.return_value = [
            {**ROSHEN, "product_code": "loose", "category": 50,
             "name": "Домати на клонка кг", "effective_cents": 329},
            {**ROSHEN, "product_code": "packaged", "category": 50,
             "name": "Домати на клонка 1 кг", "effective_cents": 300},
        ]
        input_receipt = receipt([("ДОМАТИ НА КЛОНКА", "0.5", 380, 190, 10)])
        weighted_line = input_receipt.lines[0].model_copy(update={"unit": "kg"})
        result = compare_receipt(input_receipt.model_copy(update={"lines": (weighted_line,)}))
        self.assertEqual(result["lines"][0]["product_code"], "loose")
        self.assertEqual(result["lines"][0]["paid_cents"], 360)
        self.assertEqual(result["summary"]["difference_cents"], 15)
