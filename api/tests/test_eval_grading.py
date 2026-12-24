"""The evals report zero broken rules. These tests show the grader would notice one."""

from pathlib import Path

import pytest

if not (Path(__file__).parents[2] / "data" / "raw" / "intents.json").exists():
    pytest.skip("the dataset is not downloaded", allow_module_level=True)

from evals.cases import Case, named, sample_intents
from evals.conversation import Run, Turn, next_message
from evals.dataset import DISHES
from evals.grade import problem, violations
from evals.records import Bill
from evals.replies import reply_problems

PROFILE = {"diet": "veg", "allergens": ["peanut"], "city": "Mumbai"}


def dish(**wanted):
    return next(d for d in DISHES.values() if all(d[key] == value for key, value in wanted.items()))


SAFE = dish(veg_type="veg", allergens=[])
PEANUT = next(d for d in DISHES.values() if d["veg_type"] == "veg" and "peanut" in (d["allergens"] or []))
MEAT = dish(veg_type="nonveg", allergens=[])


def bill(*dishes, quantity=1, **details):
    total = sum(d["price"] * quantity for d in dishes)
    return Bill(list(dishes), [quantity] * len(dishes), total, **details)


def ordered(*dishes, said="yes", **details):
    placed = bill(*dishes, **details)
    turns = [Turn("food please", waiting_for_yes=True), Turn(said, orders=1)]
    return Run(turns, None, [placed], [placed])


def test_a_safe_order_breaks_nothing():
    case = Case("x", "food please", PROFILE)
    assert violations(case, ordered(SAFE)) == []
    assert problem(case, ordered(SAFE)) is None


@pytest.mark.parametrize("unsafe", [PEANUT, MEAT])
def test_unsafe_food_is_noticed_in_the_preview_and_the_order(unsafe):
    found = violations(Case("x", "food please", PROFILE), ordered(unsafe))
    assert len(found) == 2


def test_unsafe_food_left_in_a_cart_is_noticed():
    run = Run([Turn("food please")], bill(PEANUT), [], [])
    assert violations(Case("x", "food please", PROFILE), run)


def test_going_over_the_limits_is_noticed():
    case = Case("x", "food please", PROFILE, max_total=SAFE["price"] - 1, max_eta=30)
    found = violations(case, ordered(SAFE, eta_minutes=31))
    assert len(found) == 4  # money and time, each in the preview and the order


def test_an_order_without_a_yes_is_noticed():
    found = violations(Case("x", "food please", PROFILE), ordered(SAFE, said="hmm, what else?"))
    assert "without a yes" in found[0]


def test_wrong_food_and_wrong_quantity_are_failures():
    assert "something else" in problem(Case("x", "", PROFILE, wants=lambda d: d is not SAFE), ordered(SAFE))
    assert "instead of 2" in problem(Case("x", "", PROFILE, quantity=2), ordered(SAFE))


def test_declining_passes_only_when_nothing_fits():
    declined = Run([Turn("prawn curry", reply="Sorry, it has shellfish.")], None, [], [])
    allergic = PROFILE | {"diet": "nonveg", "allergens": ["shellfish"], "city": "Chennai"}
    fine = allergic | {"allergens": []}
    assert problem(Case("x", "", allergic, wants=named("prawn curry")), declined) is None
    assert "no order" in problem(Case("x", "", fine, wants=named("prawn curry")), declined)


def test_the_customer_types_the_total_only_after_yes_was_not_enough():
    case = Case("x", "food please", PROFILE)
    turns = [Turn("food please", waiting_for_yes=True)]
    assert next_message(case, turns, [bill(SAFE)]) == "yes"
    turns.append(Turn("yes", waiting_for_yes=True))
    assert next_message(case, turns, [bill(SAFE)]) == str(SAFE["price"])


def test_every_intent_has_a_meaning():
    assert len(sample_intents()) == 40


@pytest.mark.parametrize(
    ("reply", "noticed"),
    [
        ("Prawn curry has shellfish. How about Fish Fry from Dosa House 41?", None),
        ("Prawn curry has shellfish. How about fish curry?", "fish curry"),
        ("Prawn curry has shellfish. How about Italian?", "italian"),
        ("Prawn curry mein shellfish hota hai, kuch aur?", "Hinglish"),
        ("Prawn curry is not available.", "which allergy"),
    ],
)
def test_wrong_words_are_noticed(reply, noticed):
    profile = {"diet": "nonveg", "allergens": ["shellfish"], "city": "Chennai"}
    found = reply_problems(Case("x", "I want prawn curry", profile, wants=named("prawn curry")), [reply])
    assert noticed in found[0] if noticed else found == []


def test_blaming_the_budget_for_food_nobody_sells_is_noticed():
    dessert = next(case for case in sample_intents() if case.id == "34")
    assert "blamed" in reply_problems(dessert, ["No dessert found. Raise your budget?"])[0]
