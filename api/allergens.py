"""The fixed allergen vocabulary, and mapping what users type onto it."""

# The only allergens the dataset declares, so the only ones we can check.
TRACKED = frozenset({"dairy", "gluten", "soy", "peanut", "tree_nut", "egg", "shellfish"})

# Allergies the dataset does not track, where one word covers another.
FISH = "fish"

# Keys are lowercase, singular, with spaces as underscores (see `_clean`).
SYNONYMS: dict[str, set[str]] = {
    "groundnut": {"peanut"},
    "mungfali": {"peanut"},
    "moongphali": {"peanut"},
    "milk": {"dairy"},
    "lactose": {"dairy"},
    "cheese": {"dairy"},
    "paneer": {"dairy"},
    "butter": {"dairy"},
    "ghee": {"dairy"},
    "curd": {"dairy"},
    "doodh": {"dairy"},
    "wheat": {"gluten"},
    "maida": {"gluten"},
    "atta": {"gluten"},
    "soya": {"soy"},
    "soybean": {"soy"},
    "tofu": {"soy"},
    "treenut": {"tree_nut"},
    "cashew": {"tree_nut"},
    "kaju": {"tree_nut"},
    "almond": {"tree_nut"},
    "badam": {"tree_nut"},
    "walnut": {"tree_nut"},
    "pistachio": {"tree_nut"},
    "anda": {"egg"},
    "prawn": {"shellfish"},
    "shrimp": {"shellfish"},
    "crab": {"shellfish"},
    "lobster": {"shellfish"},
    "shell_fish": {"shellfish"},
    # Unclear words map to everything they could mean, because blocking a safe
    # dish is a smaller mistake than allowing a dangerous one.
    "nut": {"peanut", "tree_nut"},
    "seafood": {"shellfish", FISH},
}


def split_allergens(words: list[str]) -> tuple[list[str], list[str]]:
    """Turn typed allergies into (ones we can check, ones we cannot)."""
    found: set[str] = set()
    for typed in words:
        found |= _meanings(typed)
    return sorted(found & TRACKED), sorted(found - TRACKED)


def _meanings(typed: str) -> set[str]:
    phrase = _clean(typed)
    if not phrase:
        return set()
    if _is_known(phrase):
        return SYNONYMS.get(phrase, {phrase})

    # Not a phrase we know, so look inside it: "peanut butter" must still find peanut.
    parts = [_clean(part) for part in phrase.split("_")]
    known = [part for part in parts if _is_known(part)]
    found = set().union(*(SYNONYMS.get(part, {part}) for part in known))
    if len(known) < len(parts):
        # Part of it is a mystery ("peanut and sesame"), so keep the whole phrase
        # as unverified rather than silently dropping something.
        found.add(phrase)
    return found


def _is_known(word: str) -> bool:
    return word in TRACKED or word in SYNONYMS


def _clean(word: str) -> str:
    cleaned = "_".join(word.lower().replace("-", " ").replace("_", " ").split())
    singular = cleaned.removesuffix("s")
    # Only drop the "s" when that gives a word we know: "eggs" -> "egg".
    # Otherwise keep the word as typed ("citrus" must not become "citru").
    return singular if _is_known(singular) else cleaned
