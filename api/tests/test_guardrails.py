import pytest

from api.guardrails import check_dish
from api.models import Dish, Profile


def dish(name="Paneer Tikka", veg_type="veg", jain_friendly=False, allergens=()):
    return Dish(
        name=name,
        veg_type=veg_type,
        jain_friendly=jain_friendly,
        allergens=None if allergens is None else list(allergens),
    )


def profile(diet="nonveg", allergens=(), unverified=()):
    return Profile(diet=diet, allergens=list(allergens), unverified_allergens=list(unverified))


@pytest.mark.parametrize(
    ("diet", "allowed"),
    [
        ("veg", {"veg", "jain"}),
        ("jain", {"jain"}),
        ("eggetarian", {"veg", "jain", "egg"}),
        ("nonveg", {"veg", "jain", "egg", "nonveg"}),
    ],
)
def test_diets(diet, allowed):
    dishes = {
        "veg": dish(veg_type="veg"),
        "jain": dish(veg_type="veg", jain_friendly=True),
        "egg": dish(veg_type="egg"),
        "nonveg": dish(veg_type="nonveg"),
    }
    assert {name for name, d in dishes.items() if check_dish(d, profile(diet)) is None} == allowed


def test_jain_flag_does_not_excuse_meat():
    assert check_dish(dish(veg_type="nonveg", jain_friendly=True), profile("jain")).rule == "diet"


def test_allergen_is_blocked_with_a_readable_reason():
    block = check_dish(dish(allergens=["dairy", "tree_nut"]), profile(allergens=["tree_nut"]))
    assert (block.rule, block.reason) == ("allergen", "contains tree nut")


def test_unknown_allergens_fail_closed_only_for_people_with_allergies():
    mystery = dish(allergens=None)
    assert check_dish(mystery, profile(allergens=["egg"])).rule == "allergen_unknown"
    assert check_dish(mystery, profile(unverified=["fish"])).rule == "allergen_unknown"
    assert check_dish(mystery, profile()) is None


def test_untracked_allergy_blocks_only_when_the_name_gives_it_away():
    allergic_to_fish = profile(unverified=["fish"])
    assert check_dish(dish(name="Fish Fry (Large)"), allergic_to_fish).rule == "allergen"
    assert check_dish(dish(name="Butter Chicken"), allergic_to_fish) is None
