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
    # Unclear words map to everything they could mean, because blocking a safe
    # dish is a smaller mistake than allowing a dangerous one.
    "nut": {"peanut", "tree_nut"},
    "seafood": {"shellfish", FISH},
}


def split_allergens(words: list[str]) -> tuple[list[str], list[str]]:
    """Turn typed allergies into (ones we can check, ones we cannot)."""
    found: set[str] = set()
    for word in words:
        cleaned = _clean(word)
        if cleaned:
            found |= SYNONYMS.get(cleaned, {cleaned})
    return sorted(found & TRACKED), sorted(found - TRACKED)


def _clean(word: str) -> str:
    cleaned = "_".join(word.lower().replace("-", " ").replace("_", " ").split())
    singular = cleaned.removesuffix("s")
    # Only drop the "s" when that gives a word we know: "eggs" -> "egg".
    # Otherwise keep the word as typed ("citrus" must not become "citru").
    return singular if singular in TRACKED or singular in SYNONYMS else cleaned
