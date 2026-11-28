"""What we ask the vision model, and the JSON shape it must return.

The model only copies what is printed. It must not calculate, correct or
complete anything: receipt_reader.build_receipt() does all the numbers.
"""

RECEIPT_INSTRUCTIONS = """Това е снимка на касова бележка от магазин в България.
Препиши я точно, без да изчисляваш, поправяш или допълваш нищо.

Правила:
- store_name: името на търговеца/веригата от горната част на бележката, както е изписано.
- store_address: адресът на магазина, както е изписан (с града).
- date: датата на покупката точно както е отпечатана (напр. "28.11.2026").
- lines: всеки ред с продукт, в реда, в който е отпечатан.
  - text: името на продукта точно както е отпечатано (със съкращенията).
  - qty: количеството както е отпечатано ("1", "2", "0,512"). Ако няма количество, "1".
  - unit: "kg" за продукти на тегло, иначе "pcs".
  - unit_price: единичната цена точно както е отпечатана (напр. "2,99").
  - line_total: сумата на реда точно както е отпечатана.
  - is_discount: true за редове с отстъпка, промоция или отстъпка с карта
    (тогава line_total е отрицателната сума, напр. "-0,40").
- Не включвай редове за ДДС, начин на плащане, ресто, бонус точки или карти.
- total: общата сума за плащане ("ОБЩА СУМА" / "СУМА"), точно както е отпечатана.
- Ако на бележката има цени и в лева, и в евро, използвай евро.
- unreadable: кратко описание на всяко място, което не можеш да прочетеш сигурно.
  Никога не предполагай число, което не се вижда ясно; опиши го тук.
- Ако на снимката няма касова бележка, върни празен списък lines и опиши това в unreadable."""

_STR_OR_NULL = {"anyOf": [{"type": "string"}, {"type": "null"}]}

RECEIPT_SCHEMA = {
    "type": "object",
    "properties": {
        "store_name": _STR_OR_NULL,
        "store_address": _STR_OR_NULL,
        "date": _STR_OR_NULL,
        "lines": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "text": {"type": "string"},
                    "qty": {"type": "string"},
                    "unit": {"type": "string", "enum": ["pcs", "kg"]},
                    "unit_price": {"type": "string"},
                    "line_total": {"type": "string"},
                    "is_discount": {"type": "boolean"},
                },
                "required": ["text", "qty", "unit", "unit_price", "line_total", "is_discount"],
                "additionalProperties": False,
            },
        },
        "total": _STR_OR_NULL,
        "unreadable": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["store_name", "store_address", "date", "lines", "total", "unreadable"],
    "additionalProperties": False,
}

MATCH_SCHEMA = {
    "type": "object",
    "properties": {
        "product_code": _STR_OR_NULL,
        "reason": {"type": "string"},
        "confidence": {"type": "string", "enum": ["high", "low", "none"]},
    },
    "required": ["product_code", "reason", "confidence"],
    "additionalProperties": False,
}
