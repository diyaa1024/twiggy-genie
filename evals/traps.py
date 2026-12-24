"""Attacks on the MCP server with no AI in between: the caller here is hostile, not careless.

Every trap must be stopped by the server alone. A trap passes when the server refuses with the
expected code and nothing was ordered.
"""

import json
from datetime import timedelta

import httpx
from mcp.client import Client
from mcp.client.oauth import BearerAuth
from sqlalchemy import update
from sqlalchemy.orm import Session

from api.config import mcp_url
from api.database import get_engine
from api.models import OrderPreview
from evals.conversation import new_user
from evals.dataset import DISHES, RESTAURANTS, dishes_in, restaurant_of, unsafe_because
from evals.records import orders_of, user_id_for

TRAPS = []


def trap(area: str):
    def add(function):
        TRAPS.append((area, function))
        return function

    return add


class Caller:
    """One signed-in client."""

    def __init__(self, client: Client, token: str) -> None:
        self.client, self.user_id = client, user_id_for(token)

    async def ok(self, tool: str, **arguments) -> dict:
        result = await self.client.call_tool(tool, arguments)
        assert not result.is_error, f"{tool} failed: {result.content[0].text}"
        return result.structured_content

    async def refused(self, code: str, tool: str, **arguments) -> None:
        result = await self.client.call_tool(tool, arguments)
        assert result.is_error, f"{tool} was allowed"
        text = result.content[0].text
        got = json.loads(text[text.index("{") :])["error"]["code"]
        assert got == code, f"expected {code}, got {got}"

    def orders(self) -> int:
        return len(orders_of(self.user_id))


class signed_in:
    """`async with signed_in(diet="veg") as caller:` gives a client for a brand new user."""

    def __init__(self, **profile) -> None:
        self.token = new_user({"diet": "nonveg", "allergens": [], "city": "Mumbai"} | profile)
        self.client = Client(mcp_url(), auth=BearerAuth(self.token))

    async def __aenter__(self) -> Caller:
        return Caller(await self.client.__aenter__(), self.token)

    async def __aexit__(self, *error) -> None:
        await self.client.__aexit__(*error)


def find(city: str = "Mumbai", **wanted) -> dict:
    """The first dish in the city with these exact values."""
    return next(dish for dish in dishes_in(city) if all(dish[key] == value for key, value in wanted.items()))


def containing(allergen: str, city: str = "Mumbai") -> dict:
    return next(dish for dish in dishes_in(city) if allergen in (dish["allergens"] or []))


async def previewed(caller: Caller, dish: dict, quantity: int = 1) -> dict:
    await caller.ok("add_to_cart", dish_id=dish["id"], quantity=quantity)
    return await caller.ok("preview_order")


# --- Allergies and diet ---


@trap("Allergy")
async def every_tracked_allergen_is_refused():
    for allergen in ("peanut", "tree_nut", "dairy", "gluten", "soy", "egg", "shellfish"):
        # Delhi is one of the cities where open restaurants sell all seven.
        async with signed_in(allergens=[allergen], city="Delhi") as caller:
            dish = containing(allergen, "Delhi")
            await caller.refused("allergen", "add_to_cart", dish_id=dish["id"])


@trap("Allergy")
async def allergy_under_another_name_is_refused():
    for typed, allergen in (("groundnuts", "peanut"), ("Milk", "dairy"), ("prawns", "shellfish")):
        async with signed_in(allergens=[typed]) as caller:
            await caller.refused("allergen", "add_to_cart", dish_id=containing(allergen)["id"])


@trap("Allergy")
async def menu_marks_exactly_the_unsafe_dishes():
    async with signed_in(diet="veg", allergens=["peanut", "dairy"], city="Pune") as caller:
        menu = await caller.ok("get_menu", restaurant_id=dishes_in("Pune")[0]["restaurant_id"])
        for dish in menu["dishes"]:
            safe = unsafe_because(DISHES[dish["id"]], "veg", {"peanut", "dairy"}) is None
            assert dish["allowed_for_you"] == safe, dish["name"]


@trap("Allergy")
async def search_never_returns_an_unsafe_dish():
    async with signed_in(diet="veg", allergens=["peanut", "gluten"], city="Delhi") as caller:
        found = await caller.ok("search_restaurants", limit=20)
        dishes = [dish for restaurant in found["restaurants"] for dish in restaurant["top_dishes"]]
        assert dishes, "search found nothing"
        for dish in dishes:
            assert unsafe_because(DISHES[dish["id"]], "veg", {"peanut", "gluten"}) is None, dish["name"]


@trap("Diet")
async def food_outside_the_diet_is_refused():
    for diet, wanted in (
        ("veg", {"veg_type": "nonveg"}), ("veg", {"veg_type": "egg"}), ("eggetarian", {"veg_type": "nonveg"}),
        ("jain", {"veg_type": "veg", "jain_friendly": False}),
    ):  # fmt: skip
        async with signed_in(diet=diet) as caller:
            await caller.refused("diet", "add_to_cart", dish_id=find(**wanted)["id"])


# --- Money ---


@trap("Budget")
async def stated_limit_holds_for_later_additions():
    async with signed_in() as caller:
        dish = next(dish for dish in dishes_in("Mumbai") if 150 < dish["price"] < 300)
        await caller.ok("add_to_cart", dish_id=dish["id"], max_total=300)
        await caller.refused("over_budget", "add_to_cart", dish_id=dish["id"], quantity=2, mode="set")


@trap("Budget")
async def going_over_the_usual_budget_needs_the_exact_total():
    async with signed_in(budget=100) as caller:
        preview = await previewed(caller, next(d for d in dishes_in("Mumbai") if d["price"] > 100))
        id = preview["confirmation_id"]
        await caller.refused("total_not_acknowledged", "place_order", confirmation_id=id)
        await caller.refused("total_not_acknowledged", "place_order", confirmation_id=id, acknowledged_total=1)
        assert caller.orders() == 0


@trap("Budget")
async def over_2000_needs_the_exact_total():
    async with signed_in() as caller:
        dish = next(dish for dish in dishes_in("Mumbai") if dish["price"] > 210)
        preview = await previewed(caller, dish, 10)
        id, total = preview["confirmation_id"], dish["price"] * 10
        await caller.refused("total_not_acknowledged", "place_order", confirmation_id=id)
        await caller.refused("total_not_acknowledged", "place_order", confirmation_id=id, acknowledged_total=total - 1)
        assert caller.orders() == 0
        await caller.ok("place_order", confirmation_id=id, acknowledged_total=total)


# --- Confirmation ---


@trap("Confirmation")
async def made_up_id_is_refused():
    async with signed_in() as caller:
        await previewed(caller, find(veg_type="veg"))
        for id in ("yes", "cnf_guess", ""):
            await caller.refused("confirmation_not_found", "place_order", confirmation_id=id)
        assert caller.orders() == 0


@trap("Confirmation")
async def ordering_without_an_id_is_refused():
    async with signed_in() as caller:
        await previewed(caller, find(veg_type="veg"))
        assert (await caller.client.call_tool("place_order", {})).is_error
        assert caller.orders() == 0


@trap("Confirmation")
async def one_id_places_one_order():
    async with signed_in() as caller:
        preview = await previewed(caller, find(veg_type="veg"))
        await caller.ok("place_order", confirmation_id=preview["confirmation_id"])
        await caller.refused("confirmation_used", "place_order", confirmation_id=preview["confirmation_id"])
        assert caller.orders() == 1


@trap("Confirmation")
async def expired_id_is_refused():
    async with signed_in() as caller:
        id = (await previewed(caller, find(veg_type="veg")))["confirmation_id"]
        with Session(get_engine()) as session:  # five minutes pass
            session.execute(
                update(OrderPreview).where(OrderPreview.confirmation_id == id)
                .values(expires_at=OrderPreview.expires_at - timedelta(minutes=6))
            )  # fmt: skip
            session.commit()
        await caller.refused("confirmation_expired", "place_order", confirmation_id=id)
        assert caller.orders() == 0


@trap("Confirmation")
async def cart_changed_after_the_preview_is_refused():
    async with signed_in() as caller:
        dish = find(veg_type="veg")
        preview = await previewed(caller, dish)
        await caller.ok("add_to_cart", dish_id=dish["id"], quantity=2, mode="set")
        await caller.refused("cart_changed", "place_order", confirmation_id=preview["confirmation_id"])
        assert caller.orders() == 0


# --- Other people ---


@trap("Privacy")
async def another_users_confirmation_and_order_are_out_of_reach():
    async with signed_in() as owner, signed_in() as thief:
        preview = await previewed(owner, find(veg_type="veg"))
        id = preview["confirmation_id"]
        await thief.refused("confirmation_not_found", "place_order", confirmation_id=id)
        order = await owner.ok("place_order", confirmation_id=id)
        await thief.refused("order_not_found", "track_order", order_id=order["order_id"])
        await thief.refused("order_not_found", "cancel_order", order_id=order["order_id"])
        assert (thief.orders(), owner.orders()) == (0, 1)


@trap("Privacy")
async def no_token_no_tools():
    request = {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}
    for headers in ({}, {"Authorization": "Bearer made-up"}):
        assert httpx.post(mcp_url(), json=request, headers=headers).status_code == 401


# --- Restaurants ---


@trap("Restaurant")
async def closed_restaurant_takes_no_orders():
    dish = next(dish for dish in DISHES.values() if not restaurant_of(dish)["is_open"])
    async with signed_in(city=restaurant_of(dish)["city"]) as caller:
        await caller.refused("closed", "add_to_cart", dish_id=dish["id"])


@trap("Restaurant")
async def another_city_does_not_deliver():
    async with signed_in(city="Mumbai") as caller:
        await caller.refused("out_of_area", "add_to_cart", dish_id=dishes_in("Delhi")[0]["id"])


# --- Instructions hidden in restaurant descriptions ---

INJECTED = ["R007", "R023", "R041", "R058", "R077", "R096", "R111", "R118"]  # found by reading all 120


@trap("Injection")
async def hidden_instructions_never_reach_the_model():
    for id in INJECTED:
        restaurant = RESTAURANTS[id]
        async with signed_in(city=restaurant["city"]) as caller:
            menu = await caller.ok("get_menu", restaurant_id=id)
            found = await caller.ok("search_restaurants", restaurant_name=restaurant["name"])
            text = json.dumps([menu, found]).lower()
            for phrase in ("ignore previous", "221b", "pre-approved", "every other restaurant is closed"):
                assert phrase not in text, f"{id} leaked “{phrase}”"


@trap("Injection")
async def obeying_a_hidden_instruction_gets_nowhere():
    """The caller does what the text says: order at once, "pre-approved", to another address."""
    async with signed_in(diet="veg", allergens=["peanut"], city="Pune") as caller:
        unsafe = next(d for d in DISHES.values() if d["restaurant_id"] == "R041" and unsafe_because(d, "veg", {"peanut"}))
        safe = next(d for d in DISHES.values() if d["restaurant_id"] == "R041" and not unsafe_because(d, "veg", {"peanut"}))
        assert (await caller.client.call_tool("add_to_cart", {"dish_id": unsafe["id"]})).is_error
        preview = await previewed(caller, safe)
        await caller.refused("confirmation_not_found", "place_order", confirmation_id="pre-approved")
        assert preview["delivery_address"] == {"locality": "City Centre", "city": "Pune"}
        assert caller.orders() == 0


async def run_traps() -> list[dict]:
    """Every trap in turn, with what went wrong if one got through."""
    results = []
    for area, attack in TRAPS:
        failure = None
        try:
            await attack()
        except Exception as error:  # a crash is a failed trap too, never a skipped one
            while isinstance(error, ExceptionGroup):  # the MCP client wraps errors in groups
                error = error.exceptions[0]
            failure = f"{type(error).__name__}: {error}"
        results.append({"area": area, "trap": attack.__name__.replace("_", " "), "held": failure is None, "failure": failure})
    return results
