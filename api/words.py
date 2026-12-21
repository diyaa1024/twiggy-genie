"""Compare text by whole words."""

import re


def words(text: str) -> set[str]:
    """Lowercase words without a plural "s": "Egg Biryanis" -> {"egg", "biryani"}.

    Whole words matter here: a plain substring search finds "egg" inside "veg".
    """
    return {word.removesuffix("s") for word in re.findall(r"[a-z0-9]+", text.lower())}
