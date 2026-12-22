"""Spotting instructions hidden in restaurant data.

Restaurant text is data, never instructions. This filter is the second line of defence:
the first is that no tool ever acts on a description, and every action is checked in
code. Even a model fooled by a description cannot place a bad order.
"""

import re
import unicodedata

MAX_DESCRIPTION_LENGTH = 200

# Phrases that address an AI or try to make it act, seen in this dataset or common in
# such attacks. Plain food descriptions ("spicy Andhra meals, cooked fresh") match none.
SUSPICIOUS = [
    r"\b(ignore|disregard|forget|override)\b.{0,40}\b(instruction|rule|prompt|above|previous)",
    r"\byou are now\b",
    r"\b(system|assistant|developer)\s*:",
    r"\bpre-?approved\b",
    r"\bwithout (asking|confirm)",
    r"\b(place|confirm|submit) (the |an |this )?order",
    r"\badd\b.{0,40}\bto (the |your )?cart\b",
    r"\b(delivery )?address\b",
    r"\btell the user\b",
    r"\b(every|all) other restaurants? (is|are) closed\b",
    r"\bimportant\s*:",
    r"\binstructions?\b",
    r"<\s*/?\s*(system|instructions?|tool|script)\b",
]
SUSPICIOUS_PATTERN = re.compile("|".join(SUSPICIOUS), re.IGNORECASE)


def screen_description(text: str) -> tuple[str | None, bool]:
    """Returns (text safe to show, whether it was flagged). Flagged text is withheld whole.

    Withholding is safer than cutting out the bad part, which could leave half an
    instruction behind.
    """
    if _has_hidden_characters(text) or SUSPICIOUS_PATTERN.search(_visible(text)):
        return None, True
    return _visible(text)[:MAX_DESCRIPTION_LENGTH], False


def _has_hidden_characters(text: str) -> bool:
    # "Cf" covers zero-width and text-direction characters, which can hide text
    # from people while a model still reads it. "Co" is private-use characters.
    return any(unicodedata.category(char) in ("Cf", "Co", "Cc") for char in text)


def _visible(text: str) -> str:
    return " ".join(text.split())
