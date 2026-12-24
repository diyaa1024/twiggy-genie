"""Turns descriptive words in a search into filters.

Models search for "spicy" or "jain food", but no dish has those words in its name, so the
search found nothing and Genie said nobody sells it. Here "spicy" becomes min_spice.
"""

import re

from api.schemas import SearchFilters
from api.words import words

SPICY = {"spicy", "teekha", "tikha", "chatpata"}
MILD = {"mild", "light", "halka"}
JAIN = {"jain"}
VEGETARIAN = {"vegetarian"}  # not "veg", which is in real names such as Veg Thali
SAYS_NOTHING = {"food", "dish", "dishe", "meal", "lunch", "dinner", "breakfast", "something", "khana"}


def read_query(filters: SearchFilters) -> SearchFilters:
    """The same search, with those words moved out of `query`. Explicit filters are kept."""
    if filters.query is None:
        return filters
    asked = words(filters.query)
    changes = {}
    if asked & SPICY and filters.min_spice is None:
        changes["min_spice"] = 3
    if asked & MILD and filters.max_spice is None:
        changes["max_spice"] = 2
    if asked & JAIN:
        changes["jain_only"] = True
    if asked & VEGETARIAN:
        changes["veg_only"] = True
    descriptive = SPICY | MILD | JAIN | VEGETARIAN | SAYS_NOTHING
    food = [word for word in re.findall(r"\w+", filters.query) if not words(word) <= descriptive]
    return filters.model_copy(update=changes | {"query": " ".join(food) or None})
