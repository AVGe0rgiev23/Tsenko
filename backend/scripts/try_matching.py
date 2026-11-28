"""Shortlist official products for receipt-style names, from a real archive CSV.

Usage (from the repository root):
    python -m backend.scripts.try_matching "data/extracted/2026-11-27/Кауфланд България_131129282.csv" \\
        "Кауфланд Бургас-Славейков" "САЯНА КР.МАСЛО 82% 125Г" "КИСЕЛОВО КР.СИРЕНЕ 700Г"

Plain code only, no AI call: shows what suggest_match() would choose from.
"""

import csv
import sys

from backend.app.services.match_shortlist import score, shortlist
from backend.app.services.receipt_models import MatchCandidate


def load(path: str, store_prefix: str) -> list[MatchCandidate]:
    out = []
    with open(path, encoding="utf-8-sig", errors="replace") as fh:
        reader = csv.reader(fh)
        next(reader)
        for row in reader:
            row = [v.strip().strip('"') for v in row]
            if len(row) != 7 or not row[1].startswith(store_prefix):
                continue
            try:
                price = round(float(row[5].replace(",", ".")) * 100)
            except ValueError:
                continue
            out.append(MatchCandidate(product_code=row[3], name=row[2], category=None, price_cents=price))
    return out


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        print(__doc__)
        return 2
    path, store, names = argv[0], argv[1], argv[2:]
    candidates = load(path, store)
    print(f"{len(candidates)} official products in stores starting with {store!r}")
    for name in names:
        print(f"\n{name}")
        for c in shortlist(name, candidates, limit=5):
            print(f"  {score(name, c.name):.2f}  {c.product_code:<10} {c.price_cents / 100:>7.2f} €  {c.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
