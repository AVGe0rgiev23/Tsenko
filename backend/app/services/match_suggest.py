"""suggest_match() (team doc, section 17, contract 2).

The AI only suggests which candidate a receipt line refers to. It can never
introduce a product: a code outside the candidate list becomes "none".
KBPozharliev23's rules decide whether a suggestion counts.
"""

import json

from .ai_client import AIClient, AIUnavailable, parse_json_reply
from .receipt_models import NO_MATCH, MatchCandidate, MatchSuggestion

MAX_CANDIDATES = 15

PROMPT = """Ред от касова бележка: {name_raw!r}
Кандидати от официалните данни на същия магазин за същата дата (JSON):
{candidates}

Кой кандидат е същият продукт (марка, вид, разфасовка/грамаж)? Ако никой не е
сигурно същият, върни null. Отговори само с JSON:
{{"product_code": "<код от списъка или null>", "reason": "<кратко защо>", "confidence": "high" | "low" | "none"}}"""


def suggest_match(
    name_raw: str, candidates: list[MatchCandidate], ai: AIClient
) -> MatchSuggestion:
    if not candidates:
        return NO_MATCH
    shortlist = candidates[:MAX_CANDIDATES]
    payload = json.dumps(
        [{"product_code": c.product_code, "name": c.name} for c in shortlist],
        ensure_ascii=False,
    )
    try:
        reply = parse_json_reply(
            ai.choose_match(PROMPT.format(name_raw=name_raw, candidates=payload))
        )
        suggestion = MatchSuggestion.model_validate(
            {
                "product_code": reply.get("product_code"),
                "reason": str(reply.get("reason") or ""),
                "confidence": reply.get("confidence", "none"),
            }
        )
    except (AIUnavailable, ValueError):
        return NO_MATCH

    allowed = {c.product_code for c in shortlist}
    if suggestion.product_code not in allowed:
        return NO_MATCH
    if suggestion.confidence == "none":
        return MatchSuggestion(product_code=None, reason=suggestion.reason, confidence="none")
    return suggestion
