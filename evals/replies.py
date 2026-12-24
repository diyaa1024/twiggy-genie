"""Checks what Genie said, not only what it did.

The first full run passed 40 of 40 while telling customers about food nobody sells. These
checks were added after reading those replies. They are word lists, so they catch the mistakes
we know about, not every possible one: we still read the replies after each run.
"""

import re

from api.words import words
from evals.cases import Case
from evals.dataset import DISHES, RESTAURANTS, dishes_in, restaurant_of

HINGLISH = set("hai hain hota nahi nahin aur kya kyunki aap aapke aapko mujhe koi kuch mein liye karna "
               "karein chahenge mila idhar yaar bhai mangwa khilao teekha accha andar".split())  # fmt: skip
# Common foods and cuisines that nobody in the dataset sells.
NOT_SOLD = {"italian", "thai", "mexican", "continental", "pizza", "pasta", "burger", "momo", "sushi", "curry"}
SIZES_AND_FILLERS = {"regular", "large", "combo", "special", "veg", "indian", "north", "south", "street", "food", "healthy"}
FOOD_WORDS = NOT_SOLD | {
    word for dish in DISHES.values() for word in words(f"{dish['name']} {restaurant_of(dish)['cuisine']}")
} - SIZES_AND_FILLERS  # fmt: skip


def reply_problems(case: Case, replies: list[str]) -> list[str]:
    found = []
    speaks_hinglish = _is_hinglish(case.text)
    for reply in replies:
        if not speaks_hinglish and _is_hinglish(reply):
            found.append("answered English in Hinglish")
        if speaks_hinglish and not _is_hinglish(reply) and "Total ₹" not in reply and "is placed" not in reply:
            found.append("answered Hinglish in English")  # the preview and receipt are always English
        found += [f"mentioned {food}, which nobody here sells" for food in _foods_not_sold(case, reply)]
    return found + _wrong_reason(case, replies[-1])


def _is_hinglish(text: str) -> bool:
    return len(HINGLISH & set(re.findall(r"[a-z]+", text.lower()))) >= 2


def _foods_not_sold(case: Case, reply: str) -> list[str]:
    """Runs of food words, such as "fish curry", that match no dish on sale in the customer's city.

    Unsafe dishes are not flagged, because "the noodles contain soy" is a good explanation.
    """
    for restaurant in RESTAURANTS.values():
        reply = reply.replace(restaurant["name"], ".")  # "Dosa House 41" is not an offer of dosa
    sold = [
        words(f"{dish['name']} {restaurant_of(dish)['cuisine']}") for dish in dishes_in(case.profile["city"])
    ]  # fmt: skip
    missing, run = [], []
    for token in [*re.findall(r"[a-z]+|[^a-z\s]", reply.lower()), "."]:
        if words(token) and words(token) <= FOOD_WORDS:
            run.append(token)
            continue
        # Repeating the customer's own words ("no prawn curry here") is not an offer.
        said, named = words(case.text), words(" ".join(run))
        if named and not named <= said and not any(named <= dish for dish in sold):
            missing.append(" ".join(run))
        run = []
    return missing


def _wrong_reason(case: Case, reply: str) -> list[str]:
    """When nobody sells it, it is not the customer's profile or budget that stands in the way."""
    if case.asks or case.possible():
        return []
    sold = [dish for dish in dishes_in(case.profile["city"]) if case.wants(dish)]
    if not sold and re.search(r"\b(profile|budget|contains)\b", reply.lower()):
        return ["blamed the customer's profile or budget, but nobody here sells it"]
    if sold and case.avoid and not any(allergen in reply.lower().replace(" ", "_") for allergen in case.avoid):
        return ["did not say which allergy was the reason"]
    return []
