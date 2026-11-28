"""Plain-code checks on a Receipt read by the AI (team doc, section 6).

Nothing is corrected here. Every problem becomes a ReviewItem, and a receipt
with any ReviewItem is shown to the user before prices are compared.
"""

from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from .receipt_models import Receipt, ReviewItem

# Rounding the till may do per line (qty × unit price, e.g. weighed goods).
LINE_TOLERANCE_CENTS = 1


def validate_receipt(
    receipt: Receipt, data_range: tuple[date, date] | None = None
) -> Receipt:
    problems: list[ReviewItem] = []

    for line in receipt.lines:
        expected = (line.qty * line.unit_price_cents).quantize(
            Decimal(1), rounding=ROUND_HALF_UP
        )
        if line.unit_price_printed and abs(int(expected) - line.line_total_cents) > LINE_TOLERANCE_CENTS:
            problems.append(
                ReviewItem(
                    line_no=line.line_no,
                    reason="количество × единична цена не е равно на сумата на реда",
                )
            )
        if line.discount_cents > line.line_total_cents:
            problems.append(
                ReviewItem(line_no=line.line_no, reason="отстъпката е по-голяма от сумата на реда")
            )
        if line.unit == "kg" and line.qty > 50:
            problems.append(ReviewItem(line_no=line.line_no, reason="невъзможно тегло"))

    if receipt.total_cents is not None and receipt.lines:
        paid = sum(line.paid_cents for line in receipt.lines)
        if abs(paid - receipt.total_cents) > LINE_TOLERANCE_CENTS * len(receipt.lines):
            problems.append(
                ReviewItem(reason="сборът на редовете не съвпада с общата сума")
            )

    if receipt.date is not None and data_range is not None:
        first, last = data_range
        if receipt.date > last:
            problems.append(
                ReviewItem(reason="официалните цени за тази дата още не са публикувани (публикуват се на следващия ден)")
            )
        elif receipt.date < first:
            problems.append(ReviewItem(reason="няма официални данни за тази дата"))

    if not problems:
        return receipt
    return receipt.model_copy(update={"needs_review": receipt.needs_review + tuple(problems)})
