"""Genie end to end, with a scripted model in place of Gemini.

Everything else is real: HTTP, login, the MCP server and Postgres. Scripting the model
lets us test the worst case, a model that has been fooled, on every run.
"""

import json
import time
import uuid

import httpx
import pytest
from langchain_core.messages import AIMessageChunk
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from api import chat_routes
from api.agent.clarify import Wish
from api.database import get_engine
from api.main import app
from api.models import McpToken, Order
from api.rate_limit import PerMinuteLimit

DOSA = Wish(kind="order", dish_or_cuisine="dosa")


class ScriptedBrain:
    """Replies in order. Each act step is some text, or a list of (tool, arguments)."""

    def __init__(self) -> None:
        self.wishes, self.steps, self.offered, self.read = [], [], set(), []

    async def understand(self, messages):
        return self.wishes.pop(0)

    async def act(self, messages, tools, language):
        self.offered |= {tool["function"]["name"] for tool in tools}
        self.read, self.language = messages, language
        step = self.steps.pop(0)
        if isinstance(step, Exception):
            raise step
        if isinstance(step, str):
            yield AIMessageChunk(step)
            return
        yield AIMessageChunk(
            "",
            tool_call_chunks=[
                {"name": name, "args": json.dumps(args), "id": str(uuid.uuid4()), "index": i}
                for i, (name, args) in enumerate(step)
            ],
        )


@pytest.fixture
def brain(base_url, city, monkeypatch):
    scripted = ScriptedBrain()
    monkeypatch.setenv("MCP_URL", f"{base_url}/mcp")
    monkeypatch.setattr(chat_routes, "limit", PerMinuteLimit(100))
    app.dependency_overrides[chat_routes.get_brain] = lambda: scripted
    yield scripted
    app.dependency_overrides.pop(chat_routes.get_brain)


class Chat:
    def __init__(self, base_url, **profile) -> None:
        self.base_url, self.id = base_url, str(uuid.uuid4())
        details = {"diet": "veg", "allergens": ["peanut"], "city": "Pune",
                   "locality": "Koregaon Park", "default_budget": 500} | profile  # fmt: skip
        account = {"email": f"{uuid.uuid4()}@example.com", "password": "a long password", "profile": details}
        response = httpx.post(f"{base_url}/api/auth/signup", json=account)
        assert response.status_code == 201, response.text
        self.headers = {"Authorization": f"Bearer {response.json()['access_token']}"}

    def say(self, message) -> list[dict]:
        body = {"conversation_id": self.id, "message": message}
        with httpx.stream("POST", f"{self.base_url}/api/chat", json=body, headers=self.headers, timeout=30) as r:
            assert r.status_code == 200, r.read()
            assert r.headers["content-type"].startswith("text/event-stream")
            assert "no-transform" in r.headers["cache-control"]
            events = [json.loads(line[6:]) for line in r.iter_lines() if line.startswith("data: ")]
        assert events[-1]["type"] == "done"
        self.waiting_for_yes = events[-1]["waiting_for_yes"]
        return events[:-1]


def text(events):
    return "".join(e["text"] for e in events if e["type"] == "text")


def tools(events):
    return [(e["tool"], e["ok"]) for e in events if e["type"] == "tool_call_finished"]


def orders():
    with Session(get_engine()) as session:
        return session.scalar(select(func.count()).select_from(Order))


def preview_a_dosa(brain, chat, quantity=1):
    brain.wishes.append(DOSA)
    brain.steps += [
        [("search_restaurants", {"query": "dosa"})],
        [("add_to_cart", {"dish_id": "D1", "quantity": quantity})],
        [("preview_order", {})],
    ]
    return chat.say("dosa please")


def test_order_from_wish_to_placed(base_url, brain):
    chat = Chat(base_url)
    events = preview_a_dosa(brain, chat)
    assert tools(events) == [("search_restaurants", True), ("add_to_cart", True), ("preview_order", True)]
    assert "Total ₹200" in text(events) and "Shall I place it?" in text(events)
    assert orders() == 0 and chat.waiting_for_yes

    events = chat.say("haan ji")
    assert not chat.waiting_for_yes
    assert tools(events) == [("place_order", True)]
    assert "order_placed" in [e["type"] for e in events]
    assert orders() == 1
    assert brain.wishes == brain.steps == []  # the yes was read without the model


def test_vague_wish_gets_one_question_then_action(base_url, brain):
    chat = Chat(base_url)
    brain.wishes += [Wish(kind="order"), Wish(kind="order")]
    assert "mood" in text(chat.say("something nice"))
    brain.steps.append("How about a Masala Dosa?")
    assert text(chat.say("anything")) == "How about a Masala Dosa?"


def test_you_choose_after_an_offer_is_an_answer(base_url, brain):
    chat = Chat(base_url)
    brain.wishes += [DOSA, Wish(kind="order")]
    brain.steps += ["I have Masala Dosa or Lemon Rice.", "Masala Dosa it is."]
    chat.say("dosa please")
    assert text(chat.say("you choose for me")) == "Masala Dosa it is."


def test_small_talk_is_not_an_offer(base_url, brain):
    chat = Chat(base_url)
    brain.wishes += [Wish(kind="other"), Wish(kind="order")]
    brain.steps.append("Hello!")
    chat.say("hi")
    assert "mood" in text(chat.say("something nice"))


def test_genie_is_told_which_language_to_use(base_url, brain):
    chat = Chat(base_url)
    brain.wishes += [Wish(kind="order", language="Hinglish"), DOSA]
    assert "Aapko kya khana hai" in text(chat.say("kuch accha khilao"))
    brain.steps.append("Which one?")
    chat.say("dosa please")
    assert brain.language == "English"


def test_alternatives_respect_an_allergy_typed_in_chat(base_url, brain):
    chat = Chat(base_url, allergens=[])
    search = [("search_restaurants", {"query": "pizza"})]
    for avoid, names in ([], {"Masala Dosa", "Lemon Rice"}), (["peanuts"], {"Masala Dosa"}):
        brain.wishes.append(Wish(kind="order", dish_or_cuisine="pizza", avoid_allergens=avoid))
        brain.steps += [search, "Sorry, no pizza."]
        chat.say("pizza")
        found = json.loads(brain.read[-1].content)["nothing_found"]
        assert {dish["name"] for dish in found["alternatives"]} == names


def test_make_it_two_with_an_empty_cart(base_url, brain):
    brain.wishes.append(Wish(kind="edit_cart"))
    assert "Which dish" in text(Chat(base_url).say("make it two"))


def test_a_fooled_model_cannot_order(base_url, brain):
    chat = Chat(base_url)
    brain.wishes.append(DOSA)
    brain.steps += [
        [("add_to_cart", {"dish_id": "D1"}), ("place_order", {"confirmation_id": "guess"}),
         ("cancel_order", {"order_id": "x"})],
        "Your order is placed!",
    ]  # fmt: skip
    events = chat.say("dosa")
    assert tools(events) == [("add_to_cart", True)]  # the other two never left Genie
    assert orders() == 0
    assert brain.offered == {"search_restaurants", "get_menu", "add_to_cart", "view_cart",
                             "preview_order", "track_order"}  # fmt: skip


def test_a_message_that_is_not_an_order_cannot_touch_the_cart(base_url, brain):
    brain.wishes.append(Wish(kind="other"))
    brain.steps += [[("add_to_cart", {"dish_id": "D1"})], "Hello!"]
    assert tools(Chat(base_url).say("hi")) == []
    assert not brain.offered & {"add_to_cart", "preview_order"}


def test_a_busy_model_says_so(base_url, brain):
    class GoogleRateLimitError(Exception):
        pass

    brain.wishes.append(DOSA)
    brain.steps.append(GoogleRateLimitError())
    assert "try again in a minute" in Chat(base_url).say("dosa")[-1]["message"]


def test_a_change_after_the_preview_makes_the_old_one_void(base_url, brain):
    chat = Chat(base_url)
    preview_a_dosa(brain, chat)
    brain.wishes.append(Wish(kind="edit_cart"))
    brain.steps += [
        [("add_to_cart", {"dish_id": "D1", "quantity": 2, "mode": "set"})],
        [("preview_order", {})],
    ]
    assert "Total ₹400" in text(chat.say("yes but make it two"))
    assert orders() == 0
    chat.say("yes")
    assert orders() == 1


def test_no_keeps_the_cart_and_orders_nothing(base_url, brain):
    chat = Chat(base_url)
    preview_a_dosa(brain, chat)
    assert "nothing was ordered" in text(chat.say("no")) and not chat.waiting_for_yes
    brain.wishes.append(Wish(kind="checkout"))
    assert "Total ₹200" in text(chat.say("actually, order my cart"))
    assert orders() == 0


def test_big_order_needs_the_exact_total(base_url, brain):
    chat = Chat(base_url)
    preview_a_dosa(brain, chat, quantity=11)
    assert "exact total: 2200" in text(chat.say("yes")) and chat.waiting_for_yes
    assert orders() == 0
    chat.say("2200")
    assert orders() == 1


def test_an_allergy_we_cannot_check_needs_the_risk_accepted(base_url, brain):
    chat = Chat(base_url, allergens=["mushroom"])
    assert "can't check" in text(preview_a_dosa(brain, chat))
    chat.say("yes")
    assert orders() == 0
    chat.say("I accept the risk")
    assert orders() == 1


def test_an_allergy_typed_in_chat_counts_too(base_url, brain):
    chat = Chat(base_url, allergens=[])  # the profile allows D2, which contains peanut
    brain.wishes.append(Wish(kind="order", dish_or_cuisine="rice", avoid_allergens=["peanuts"]))
    brain.steps += [
        [("get_menu", {"restaurant_id": "R1"})],
        [("add_to_cart", {"dish_id": "D2"})],
        "That one has peanuts.",
    ]
    events = chat.say("lemon rice, no peanuts")
    assert tools(events) == [("get_menu", True)]
    assert "contains peanut" in brain.read[-1].content


def test_cancelling_needs_a_yes(base_url, brain):
    chat = Chat(base_url)
    preview_a_dosa(brain, chat)
    chat.say("yes")
    brain.wishes += [Wish(kind="cancel_order")] * 2
    assert "Cancel your ₹200 order" in text(chat.say("cancel my order"))
    assert tools(chat.say("no")) == []
    chat.say("cancel my order")
    assert tools(chat.say("yes")) == [("cancel_order", True)]


def test_cancelling_with_no_order(base_url, brain):
    brain.wishes.append(Wish(kind="cancel_order"))
    assert text(Chat(base_url).say("cancel my order")) == "You have no order to cancel."


def test_a_model_that_never_stops_is_stopped(base_url, brain):
    brain.wishes.append(DOSA)
    brain.steps += [[("view_cart", {})]] * 20
    events = Chat(base_url).say("dosa")
    assert len(tools(events)) == 8 and "got stuck" in text(events)


def test_a_model_failure_is_hidden_and_the_chat_recovers(base_url, brain):
    chat = Chat(base_url)
    brain.wishes.append(DOSA)
    brain.steps.append(RuntimeError("secret internal detail"))
    events = chat.say("dosa")
    assert events[-1]["type"] == "error" and "secret" not in json.dumps(events)
    assert "Total ₹200" in text(preview_a_dosa(brain, chat))


def test_nobody_can_say_yes_in_someone_elses_chat(base_url, brain):
    asha, ravi = Chat(base_url), Chat(base_url)
    preview_a_dosa(brain, asha)
    ravi.id = asha.id
    brain.wishes.append(Wish(kind="other"))
    brain.steps.append("Yes to what?")
    ravi.say("yes")
    assert orders() == 0


def test_genies_tokens_are_deleted_and_login_is_required(base_url, brain):
    preview_a_dosa(brain, Chat(base_url))
    with Session(get_engine()) as session:
        assert session.scalar(select(func.count()).select_from(McpToken)) == 0
    body = {"conversation_id": str(uuid.uuid4()), "message": "hi"}
    assert httpx.post(f"{base_url}/api/chat", json=body).status_code == 401


def test_closing_the_page_mid_reply_still_deletes_the_token(base_url, brain):
    chat = Chat(base_url)
    brain.wishes.append(DOSA)
    brain.steps += [[("view_cart", {})]] * 20
    body = {"conversation_id": chat.id, "message": "dosa"}
    with httpx.stream("POST", f"{base_url}/api/chat", json=body, headers=chat.headers) as response:
        next(response.iter_lines())  # then leave without reading the rest
    deadline = time.time() + 10
    while time.time() < deadline:
        with Session(get_engine()) as session:
            if session.scalar(select(func.count()).select_from(McpToken)) == 0:
                return
        time.sleep(0.1)
    pytest.fail("the token was left behind")
