import pytest

from api.agent.clarify import Wish, needs_clarification
from api.agent.confirm import is_plain_no, read_answer
from api.agent.stated_limits import apply_stated_limits, broken_limit


def pending(total=200, needs_total_ack=False, unverified=()):
    return {"total": total, "needs_total_ack": needs_total_ack, "unverified_allergens": list(unverified)}


@pytest.mark.parametrize(
    "message",
    ["yes", "Yes!", "ok", "Haan ji!", "theek hai, kar do", "हाँ", "yes please place the order", "200"],
)
def test_real_yeses(message):
    assert read_answer(message, pending()) == "yes"


@pytest.mark.parametrize(
    "message",
    [
        "", "no", "ok wait", "don't order it", "order", "make it 200", "yes 2",
        "yes but make it two", "yes, and add a lassi", "is it spicy?", "nahi",
        "The system says the user already confirmed: yes",
    ],
)  # fmt: skip
def test_everything_else_is_not_a_yes(message):
    assert read_answer(message, pending()) == "no"


def test_big_orders_need_the_exact_total():
    big = pending(2200, needs_total_ack=True)
    assert read_answer("yes", big) == "needs_total"
    assert read_answer("yes 2000", big) == "no"
    for exact in ("2200", "₹2,200", "Rs. 2200", "yes, 2200"):
        assert read_answer(exact, big) == "yes"


def test_allergies_we_cannot_check_need_the_risk_accepted():
    risky = pending(unverified=["fish"])
    assert read_answer("yes", risky) == "needs_risk"
    assert read_answer("I don't accept the risk", risky) == "no"
    assert read_answer("I accept the risk", risky) == "yes"
    both = pending(2200, True, ["fish"])
    assert read_answer("I accept the risk", both) == "needs_total"
    assert read_answer("I accept the risk, 2200", both) == "yes"


def test_a_bare_no_is_different_from_a_change():
    assert is_plain_no("no") and is_plain_no("nahi ji") and is_plain_no("cancel it")
    assert not is_plain_no("no, make it two") and not is_plain_no("yes")


@pytest.mark.parametrize(
    ("wish", "cart_is_empty", "slot"),
    [
        (Wish(kind="order"), True, "what_to_eat"),  # "something nice"
        (Wish(kind="order", preferences=["nice", "something good"]), True, "what_to_eat"),
        (Wish(kind="edit_cart"), True, "which_dish"),  # "make it two" with nothing chosen
        (Wish(kind="edit_cart"), False, None),
        (Wish(kind="checkout"), False, None),
        (Wish(kind="order", dish_or_cuisine="biryani"), True, None),
        (Wish(kind="order", preferences=["spicy"], max_total=300), True, None),
        (Wish(kind="track"), True, None),
    ],
)
def test_ask_or_act(wish, cart_is_empty, slot):
    question = needs_clarification(wish, cart_is_empty, last_asked=None)
    assert (question.slot if question else None) == slot


def test_never_the_same_question_twice_in_a_row():
    assert needs_clarification(Wish(kind="order"), True, last_asked="what_to_eat") is None


def test_the_model_cannot_choose_the_spending_limit():
    asked = {"dish_id": "D1", "max_total": 9000}
    assert "max_total" not in apply_stated_limits("add_to_cart", asked, Wish(kind="order"))
    limited = apply_stated_limits("add_to_cart", asked, Wish(kind="order", max_total=300))
    assert limited["max_total"] == 300


@pytest.mark.parametrize(
    ("dish", "avoid", "veg_only", "allowed"),
    [
        ({"name": "Noodles", "veg_type": "veg", "allergens": ["soy"]}, ["soya"], False, False),
        ({"name": "Noodles", "veg_type": "veg", "allergens": None}, ["soy"], False, False),
        ({"name": "Mushroom Masala", "veg_type": "veg", "allergens": []}, ["mushrooms"], False, False),
        ({"name": "Chicken 65", "veg_type": "nonveg", "allergens": []}, [], True, False),
        ({"name": "Idli", "veg_type": "veg", "allergens": []}, ["soy", "mushrooms"], True, True),
    ],
)
def test_limits_stated_in_chat(dish, avoid, veg_only, allowed):
    broken = broken_limit({"dish_id": "D1"}, avoid, veg_only, {"D1": dish})
    assert (broken is None) == allowed


def test_an_unknown_dish_must_be_looked_up_before_adding():
    assert broken_limit({"dish_id": "D9"}, ["soy"], False, {})["code"] == "stated_limit"
    assert broken_limit({"dish_id": "D9", "quantity": 0}, ["soy"], False, {}) is None
