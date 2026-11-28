"""Pick the few official products a receipt line could be, before asking the AI.

Plain code, no AI: normalise both names (case, Latin/Cyrillic, punctuation),
pull out the package size, and score word overlap where receipt abbreviations
count as prefixes ("КР." matches "Краве"). The AI then only chooses among
these candidates (suggest_match), and KBPozharliev23's rules decide.
"""

import re
from dataclasses import dataclass
from difflib import SequenceMatcher

from .receipt_models import MatchCandidate

_LAT2CYR = str.maketrans({
    "A": "А", "B": "Б", "C": "Ц", "D": "Д", "E": "Е", "F": "Ф", "G": "Г", "H": "Х",
    "I": "И", "J": "Й", "K": "К", "L": "Л", "M": "М", "N": "Н", "O": "О", "P": "П",
    "Q": "К", "R": "Р", "S": "С", "T": "Т", "U": "У", "V": "В", "W": "В", "X": "КС",
    "Y": "И", "Z": "З",
})
_SIZE = re.compile(r"(\d+(?:[.,]\d+)?)\s*(КГ|ГР|Г|МЛ|Л|БР)(?![А-Я])")
_UNIT_FACTOR = {"КГ": ("Г", 1000), "ГР": ("Г", 1), "Г": ("Г", 1), "Л": ("МЛ", 1000), "МЛ": ("МЛ", 1), "БР": ("БР", 1)}
_STOP = {"И", "С", "ЗА", "ОТ", "НА", "В", "SB", "СБ", "ЗНП", "БДС"}
_VARIANT = re.compile(r"\b(?:БИО|БЕЗ|ЛАЙТ|ЛАЦТОСЕ|ЛАКТОЗА|ЗНП|БДС|ПЪЛНОЗЪРНЕСТ\w*)\b")
_NUMBER = re.compile(r"\d+(?:[.,]\d+)?\s*%?")
_PERCENT = re.compile(r"\d+(?:[.,]\d+)?\s*%")
_PER_KG = re.compile(r"\b(?:КГ|KG)\.?\s*$", re.IGNORECASE)


@dataclass(frozen=True)
class Normalised:
    words: tuple[str, ...]
    size: tuple[str, int] | None  # ("Г", 125) / ("МЛ", 1000) / ("БР", 6)
    attributes: tuple[str, ...]


def normalise(name: str) -> Normalised:
    upper = name.upper().replace("PRESIDENT", "ПРЕЗИДЕНТ").replace("LIGHT", "ЛАЙТ")
    upper = upper.replace("SH", "Ш").replace("CH", "Ч").replace("Ё", "Е").translate(_LAT2CYR)
    size = None
    m = _SIZE.search(upper)
    if m:
        unit, factor = _UNIT_FACTOR[m.group(2)]
        size = (unit, round(float(m.group(1).replace(",", ".")) * factor))
    text = _SIZE.sub(" ", upper)
    # Percentages are attributes, not words: "9 %", "9%" and "9,0%" are the same fat.
    words = tuple(
        w for w in re.split(r"[^0-9А-Я%]+", _PERCENT.sub(" ", text))
        if w and w not in _STOP and not w.isdigit() and w != "%"
    )
    attributes = (*_VARIANT.findall(text), *(_number(n) for n in _NUMBER.findall(text)))
    return Normalised(words, size, tuple(sorted(attributes)))


def _number(raw: str) -> str:
    """"9,0 %" -> "9%", "3.5%" -> "3.5%", "500" -> "500"."""
    value = raw.replace(" ", "").replace(",", ".")
    percent = value.endswith("%")
    number = value.rstrip("%")
    if "." in number:
        number = number.rstrip("0").rstrip(".")
    return number + ("%" if percent else "")


def verifiable_candidates(
    name: str, unit: str, candidates: list[MatchCandidate],
) -> list[tuple[MatchCandidate, bool]]:
    """Return plausible identities and whether their names can be checked without AI."""
    receipt = normalise(name)
    receipt_words = {word for word in receipt.words if any(c.isalpha() for c in word)} - {"КГ"}
    # One word is enough only for produce sold by the kg ("БАНАНИ НА КГ"): the
    # official name must then also be per kg and identical (checked below).
    has_percent = any(a.endswith("%") for a in receipt.attributes)
    if len(receipt_words) < (1 if unit == "kg" or has_percent else 2):
        return []
    if unit == "pcs" and receipt.size is None:
        # Some chains (Lidl) print the same short name as the official file, with no
        # package size on either side. Accept only a name identical word for word,
        # and only when exactly one product in the store has it.
        identical = [
            candidate for candidate in candidates
            if candidate.category is not None and 1 <= candidate.category <= 101
            and (official := normalise(candidate.name)).size is None
            and official.attributes == receipt.attributes
            and {w for w in official.words if any(c.isalpha() for c in w)} - {"КГ"} == receipt_words
        ]
        return [(identical[0], True)] if len(identical) == 1 else []

    matches = []
    for candidate in candidates:
        if candidate.category is None or not 1 <= candidate.category <= 101:
            continue
        official = normalise(candidate.name)
        if unit == "kg" and (official.size is not None or not _PER_KG.search(candidate.name)):
            continue
        if receipt.size != official.size or receipt.attributes != official.attributes:
            continue
        exact = receipt_words.intersection(official.words)
        if not exact or any(
            len(word) < 2 or not any(full.startswith(word) for full in official.words)
            for word in receipt_words - exact
        ):
            continue
        if len(receipt_words) == 1 and exact != {w for w in official.words if any(c.isalpha() for c in w)} - {"КГ"}:
            continue  # a one-word name must be the whole official name, not part of it
        matches.append((candidate, exact == receipt_words))
    return matches


def _word_score(receipt_word: str, official_words: tuple[str, ...]) -> float:
    best = 0.0
    for w in official_words:
        if w == receipt_word:
            return 1.0
        # Receipts abbreviate: "КР" for "КРАВЕ", "ПРЕЗ" for "ПРЕЗИДЕНТ".
        if len(receipt_word) >= 2 and w.startswith(receipt_word):
            best = max(best, 0.8)
        elif len(w) >= 3 and receipt_word.startswith(w):
            best = max(best, 0.6)
        # Transliteration differences: "PRESIDENT" -> ПРЕСИДЕНТ vs ПРЕЗИДЕНТ.
        elif len(receipt_word) >= 5 and SequenceMatcher(None, receipt_word, w).ratio() >= 0.8:
            best = max(best, 0.7)
    return best


def score(receipt_name: str, official_name: str) -> float:
    r, o = normalise(receipt_name), normalise(official_name)
    if not r.words:
        return 0.0
    words = sum(_word_score(w, o.words) for w in r.words) / len(r.words)
    r_pct = {a for a in r.attributes if a.endswith("%")}
    o_pct = {a for a in o.attributes if a.endswith("%")}
    if r_pct and o_pct:
        # Fat or alcohol percentage: same is a strong hint, different is a different product.
        words = words + 0.3 if r_pct == o_pct else words * 0.5
    if r.size and o.size:
        # Different package size is a different product (team doc, section 5).
        return words + 0.5 if r.size == o.size else words * 0.3
    return words


def shortlist(receipt_name: str, candidates: list[MatchCandidate], limit: int = 15, min_score: float = 0.3) -> list[MatchCandidate]:
    scored = [(score(receipt_name, c.name), c) for c in candidates]
    scored = [sc for sc in scored if sc[0] >= min_score]
    scored.sort(key=lambda sc: sc[0], reverse=True)
    return [c for _, c in scored[:limit]]
