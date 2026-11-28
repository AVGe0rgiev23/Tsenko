"""Run the receipt reader on real photos and print what it understood.

Usage (from the repository root, with AI_PROVIDER/AI_API_KEY in .env):
    python -m backend.scripts.try_receipt data/receipts/kaufland.jpg [more.jpg ...]

Keep the photos in data/receipts/ (git-ignored). Compare the printed lines
with the paper receipt by hand: that is the accuracy check for issue #23.
"""

import json
import sys
from pathlib import Path

from backend.app.api.receipt import get_ai_client, sniff_image
from backend.app.services.ai_client import AIUnavailable, parse_json_reply
from backend.app.services.image_prep import NotAnImage, prepare_image
from backend.app.services.receipt_reader import build_receipt
from backend.app.services.receipt_validation import validate_receipt


def main(paths: list[str]) -> int:
    ai = get_ai_client()
    for path in paths:
        image = Path(path).read_bytes()
        mime = sniff_image(image[:16])
        print(f"\n=== {path} ({mime}, {len(image) // 1024} KB)")
        if mime is None:
            print("not a JPEG/PNG/WebP file")
            continue
        try:
            image, mime = prepare_image(image)
        except NotAnImage as exc:
            print(f"not a readable image: {exc}")
            continue
        try:
            raw = parse_json_reply(ai.transcribe_receipt(image, mime))
        except AIUnavailable as exc:
            print(f"AI unavailable: {exc} (is AI_PROVIDER set in .env?)")
            return 1
        except ValueError as exc:
            print(f"unreadable reply: {exc}")
            continue
        print("raw transcription:")
        print(json.dumps(raw, ensure_ascii=False, indent=2))
        receipt = validate_receipt(build_receipt(raw))
        print(f"\nchain={receipt.chain} city={receipt.city_raw} date={receipt.date} total_cents={receipt.total_cents}")
        for line in receipt.lines:
            print(f"  {line.line_no:>2}. {line.name_raw:<40} {line.qty} {line.unit} x {line.unit_price_cents} = {line.line_total_cents} (-{line.discount_cents})")
        print("needs_review:", [f"{r.line_no}: {r.reason}" for r in receipt.needs_review] or "none")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
