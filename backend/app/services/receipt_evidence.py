import io
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


WIDTH = 960
MARGIN = 40
CONTENT_WIDTH = WIDTH - 2 * MARGIN
FONT_PATH = Path(__file__).resolve().parents[1] / "assets" / "NotoSans.ttf"
MAX_CARD_HEIGHT = 12000


class EvidenceUnavailable(Exception):
    pass


@lru_cache(maxsize=3)
def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_PATH), size)


def wrap(text: str, face: ImageFont.FreeTypeFont) -> list[str]:
    lines = []
    remaining = " ".join(text.split())
    while remaining:
        if face.getlength(remaining) <= CONTENT_WIDTH:
            lines.append(remaining)
            break
        end = 1
        while face.getlength(remaining[:end + 1]) <= CONTENT_WIDTH:
            end += 1
        space = remaining.rfind(" ", 0, end + 1)
        end = space if space > 0 else end
        lines.append(remaining[:end])
        remaining = remaining[end:].lstrip()
    return lines


def eur(value: float) -> str:
    return f"{value:.2f}".replace(".", ",") + " €"


def render_evidence(photo: bytes, result: dict) -> bytes:
    rows = [
        line for line in result["lines"]
        if line["status"] in {"match", "rounding", "higher", "lower"}
        and line["match_level"] in {"EXACT", "HIGH"}
        and line["reported_price"] is not None
        and line["source"] and line["source"].get("file") and line["source"].get("date")
    ]
    if result["needs_review"] or not rows or not result.get("date"):
        raise EvidenceUnavailable("Няма потвърдени съвпадения с източник за споделяне.")

    with Image.open(io.BytesIO(photo)) as image:
        receipt = image.convert("RGB")
        receipt.thumbnail((CONTENT_WIDTH, 1700), Image.Resampling.LANCZOS)

    title, product, detail = font(44), font(27), font(22)
    header = wrap(f"Дата на бележката: {result['date']}", product)
    store = (result.get("store") or {}).get("name")
    if store:
        header.extend(wrap(store, product))

    blocks = []
    for line in rows:
        source = line["source"]
        provenance = f"КЗП · {source['date']} · {source['file']}"
        if source.get("row") is not None:
            provenance += f" · ред {source['row']}"
        amounts = f"Платено: {eur(line['paid_unit_price'])}  ·  Обявено: {eur(line['reported_price'])}"
        blocks.append((wrap(line["text"], product), wrap(amounts, detail), wrap(provenance, detail)))

    height = 210 + 37 * len(header) + receipt.height
    height += sum(36 * len(names) + 31 * (len(amounts) + len(sources)) + 30
                  for names, amounts, sources in blocks)
    if height > MAX_CARD_HEIGHT:
        raise EvidenceUnavailable("Бележката е твърде дълга за една карта за споделяне.")

    card = Image.new("RGB", (WIDTH, height), "#faf7ee")
    draw = ImageDraw.Draw(card)
    draw.text((MARGIN, MARGIN), "Ценко · Проверена бележка", font=title, fill="#16352d")
    y = 105
    for item in header:
        draw.text((MARGIN, y), item, font=product, fill="#233c34")
        y += 37
    card.paste(receipt, ((WIDTH - receipt.width) // 2, y + 10))
    y += receipt.height + 32
    draw.text((MARGIN, y), "Сравнение на единични цени", font=product, fill="#16352d")
    y += 45
    for names, amounts, sources in blocks:
        draw.line((MARGIN, y, WIDTH - MARGIN, y), fill="#c3cdc0", width=2)
        y += 12
        for item in names:
            draw.text((MARGIN, y), item, font=product, fill="#16352d")
            y += 36
        for item in amounts + sources:
            draw.text((MARGIN, y), item, font=detail, fill="#364c42")
            y += 31
        y += 18

    out = io.BytesIO()
    card.save(out, format="PNG")
    return out.getvalue()
