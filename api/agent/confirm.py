"""Decides whether a message is a "yes". Plain word matching, never the LLM.

An LLM could be argued into hearing a yes. This cannot. It is strict on purpose: every
word must be a known yes-word or filler, so "yes but make it two" is not a yes. Missing
a real yes costs one more message; inventing one costs the user money.
"""

import re
from typing import Literal

YES = {
    "yes", "y", "yeah", "yep", "yup", "yess", "ok", "okay", "sure", "confirm", "confirmed",
    "haan", "han", "haa", "haanji", "bilkul", "chalega", "done", "हाँ", "हां", "जी",
}  # fmt: skip
YES_PHRASES = [
    "go ahead", "place it", "place the order", "place order", "order it", "do it",
    "theek hai", "thik hai", "theek h", "thik h", "kar do", "kardo", "sahi hai", "mangwa do",
]  # fmt: skip
FILLER = {"please", "pls", "plz", "ji", "it", "the", "this", "order", "now", "thanks", "thank", "you", "bhai", "that", "s", "right", "total"}  # fmt: skip
ACCEPT_RISK = re.compile(r"\baccept\b.*\brisk\b|\brisk\b.*\b(ok|okay|fine|manzoor)\b")
NEGATIVE = re.compile(r"\b(no|not|dont|don t|cannot|nahi|nahin|mat|cancel|wait|stop)\b")

Answer = Literal["yes", "needs_total", "needs_risk", "no"]


def read_answer(message: str, pending: dict) -> Answer:
    """What the user's reply to a preview means. `pending` describes that preview."""
    text = _normalise(message)
    accepts_risk = bool(ACCEPT_RISK.search(text)) and not NEGATIVE.search(text)
    numbers = [int(number) for number in re.findall(r"\d+", text)]
    typed_total = numbers == [pending["total"]]

    if not (accepts_risk or typed_total and _only_yes_words(text, need_yes=False)):
        if numbers or not is_yes(message):
            return "no"
    if pending["needs_total_ack"] and not typed_total:
        return "needs_total"
    if pending["unverified_allergens"] and not accepts_risk:
        return "needs_risk"
    return "yes"


def is_yes(message: str) -> bool:
    return _only_yes_words(_normalise(message), need_yes=True)


def is_plain_no(message: str) -> bool:
    """A bare refusal, with nothing else asked for: "no", "nahi", "cancel it"."""
    words = _normalise(message).split()
    return any(NEGATIVE.fullmatch(word) for word in words) and all(
        NEGATIVE.fullmatch(word) or word in FILLER for word in words
    )


def _only_yes_words(text: str, need_yes: bool) -> bool:
    found_yes = False
    for phrase in YES_PHRASES:
        text, count = re.subn(rf"\b{phrase}\b", " ", text)
        found_yes = found_yes or count > 0
    words = [word for word in text.split() if not word.isdigit()]
    found_yes = found_yes or any(word in YES for word in words)
    return all(word in YES or word in FILLER for word in words) and (found_yes or not need_yes)


def _normalise(message: str) -> str:
    text = re.sub(r"(?<=\d),(?=\d)", "", message.lower())  # 2,200 -> 2200
    text = re.sub(r"\brs\.?(?=\s*\d)", " ", text)
    # Keep Hindi letters and their vowel signs, which \w alone would drop.
    return " ".join(re.sub(r"[^\w\u0900-\u097F]+", " ", text).split())
