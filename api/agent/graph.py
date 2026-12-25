"""Genie's flow, as a LangGraph graph.

    message ─┬─ a preview is waiting ─> answer ─┬─ yes ──────> place / cancel
             │                                  ├─ no ───────> stop
             │                                  └─ else ─┐
             └─ otherwise ───────────────────────────────┴─> understand ─┬─> ask
                                                                         ├─> show preview
                                                                         ├─> ask to cancel
                                                                         └─> act (model + tools)

The model works only in "understand" and "act", and in "act" it is never given place_order or
cancel_order. Only code calls those, and only after confirm.py has read a real yes.
"""

from dataclasses import dataclass
from typing import Annotated, TypedDict

from langchain_core.messages import (
    AIMessage, AnyMessage, HumanMessage, ToolMessage, message_chunk_to_message, trim_messages,
)  # fmt: skip
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.graph.message import add_messages
from langgraph.runtime import Runtime
from langgraph.types import Command

from api.agent.brain import Brain
from api.agent.clarify import OFFER, Wish, needs_clarification, says_what
from api.agent.confirm import is_plain_no, is_yes, read_answer
from api.agent.mcp_client import ToolResult, TwiggyTools
from api.agent.stated_limits import apply_stated_limits, broken_limit, dishes_in

# What the model may call. place_order and cancel_order are missing on purpose.
MODEL_TOOLS = {
    "search_restaurants", "get_menu", "add_to_cart", "view_cart", "preview_order", "track_order",
}  # fmt: skip
# Enough to answer a question. A message that is not about ordering must not touch the cart.
READ_TOOLS = {"search_restaurants", "get_menu", "view_cart", "track_order"}
MAX_MODEL_CALLS = 8  # per message, so a confused model cannot loop forever
MESSAGES_REMEMBERED = 40


class State(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    wish: dict
    last_asked: str | None  # the question Genie asked last turn, or OFFER, if any
    pending: dict | None  # what a "yes" would do right now
    avoid: list[str]  # allergies stated in this chat; kept until the chat ends
    veg_only: bool  # "veg" said for the current order
    seen: dict  # dishes tools have returned, to check stated limits against


@dataclass
class Tools:
    """What each run needs besides the state. Not saved with the conversation."""

    brain: Brain
    twiggy: TwiggyTools


async def answer(state: State, runtime: Runtime[Tools]) -> Command:
    """A preview is waiting. Did the user just say yes to it?"""
    pending, message = state["pending"], state["messages"][-1].text
    if is_plain_no(message):
        text = "Okay, I won't cancel it." if pending["action"] == "cancel" else (
            "No problem, nothing was ordered. Your cart is still here if you want to change it."
        )  # fmt: skip
        return _say(runtime, text, pending=None)

    if pending["action"] == "cancel":
        if not is_yes(message):
            return Command(goto="understand", update={"pending": None})
        return await _cancel(runtime, pending)

    meaning = read_answer(message, pending)
    if meaning == "yes":
        return await _place(runtime, pending)
    if meaning == "needs_total":
        text = f"This is a bigger order than usual. To confirm, please type the exact total: {pending['total']}"
        return _say(runtime, text)
    if meaning == "needs_risk":
        return _say(runtime, _risk_text(pending["unverified_allergens"]))
    # Anything else is a new request, and the old preview no longer counts.
    return Command(goto="understand", update={"pending": None})


async def understand(state: State, runtime: Runtime[Tools]) -> Command:
    """The model reads the message; the rule in clarify.py decides whether to ask or act."""
    wish = await runtime.context.brain.understand(_spoken(state["messages"])[-6:])
    update = {
        "wish": wish.model_dump(),
        "last_asked": None,
        "avoid": sorted({*state.get("avoid", []), *wish.avoid_allergens}),
        # A new order starts afresh ("veg dinner" today, chicken later). Changes to the same
        # order keep it. The saved profile's diet always applies, whatever is said here.
        "veg_only": wish.veg_only or (wish.kind != "order" and state.get("veg_only", False)),
    }

    cart_is_empty = False
    if wish.kind in ("edit_cart", "checkout"):
        cart = await runtime.context.twiggy.call("view_cart")
        cart_is_empty = cart.ok and not cart.data["items"]
    question = needs_clarification(wish, cart_is_empty, state.get("last_asked"))
    if question:
        return _say(runtime, question.text, **update | {"last_asked": question.slot})

    if wish.kind == "checkout" and not cart_is_empty and not says_what(wish):
        shown = await _preview(runtime)
        return Command(goto=END, update=update | shown)
    if wish.kind == "cancel_order":
        shown = await _ask_to_cancel(runtime)
        return Command(goto=END, update=update | shown)
    return Command(goto="act", update=update)


async def act(state: State, runtime: Runtime[Tools]) -> dict:
    """The model searches and fills the cart, one tool at a time, until it replies or previews."""
    twiggy, brain = runtime.context.twiggy, runtime.context.brain
    wish = Wish(**state["wish"])
    seen = dict(state.get("seen", {}))
    allowed = MODEL_TOOLS if wish.kind in ("order", "edit_cart", "checkout") else READ_TOOLS
    schemas = await twiggy.schemas(allowed)
    new: list[AnyMessage] = []

    for _ in range(MAX_MODEL_CALLS):
        reply = None
        async for chunk in brain.act(_recent(state["messages"]) + new, schemas, wish.language):
            reply = chunk if reply is None else reply + chunk
            if chunk.text:
                runtime.stream_writer({"type": "text", "text": chunk.text})
        if reply is None:
            break
        new.append(message_chunk_to_message(reply))
        if not reply.tool_calls:
            offered = OFFER if allowed is MODEL_TOOLS else None  # not after plain small talk
            return {"messages": new, "seen": seen, "last_asked": offered}

        preview = None
        for call in reply.tool_calls:
            result = await _run_model_call(twiggy, call, allowed, wish, state, seen)
            new.append(ToolMessage(result.for_model(), tool_call_id=call["id"]))
            if result.ok:
                seen |= dishes_in(result.data)
            if call["name"] == "preview_order":
                preview = result.data if result.ok else None
        if preview:
            shown = _show_preview(runtime, preview)
            return {"messages": new + shown["messages"], "pending": shown["pending"], "seen": seen}

    text = "Sorry, I got stuck on that one. Could you say it another way?"
    runtime.stream_writer({"type": "text", "text": text})
    return {"messages": [*new, AIMessage(text)], "seen": seen}


async def _run_model_call(
    twiggy: TwiggyTools, call: dict, allowed: set[str], wish: Wish, state: State, seen: dict
) -> ToolResult:
    name = call["name"]
    if name not in allowed:
        # The model was never offered this tool, but models sometimes invent calls.
        return ToolResult(False, {"code": "not_available", "message": f"You cannot call {name}."})
    arguments = apply_stated_limits(name, call["args"], wish)
    if name == "add_to_cart":
        broken = broken_limit(arguments, state.get("avoid", []), state.get("veg_only", False), seen)
        if broken:
            return ToolResult(False, broken)
    result = await twiggy.call(name, **arguments)
    if result.ok and result.data.get("nothing_found"):
        # The server checked these against the profile. Check what was said in this chat too.
        found = result.data["nothing_found"]
        found["alternatives"] = [
            dish for dish in found["alternatives"]
            if not broken_limit(
                {"dish_id": dish["id"]}, state.get("avoid", []), state.get("veg_only", False),
                dishes_in({"dishes": [dish]}),
            )
        ]  # fmt: skip
    return result


async def _place(runtime: Runtime[Tools], pending: dict) -> Command:
    """The one place in Genie that places an order."""
    arguments = {"confirmation_id": pending["confirmation_id"]}
    if pending["needs_total_ack"]:
        arguments["acknowledged_total"] = pending["total"]
    if pending["unverified_allergens"]:
        arguments["acknowledged_unverified_allergens"] = pending["unverified_allergens"]
    result = await runtime.context.twiggy.call("place_order", **arguments)
    if result.ok:
        runtime.stream_writer({"type": "order_placed", "order": result.data})
        text = f"Done! Your order from {result.data['restaurant_name']} is placed: ₹{result.data['total']}."
        return _say(runtime, text, pending=None)
    if result.data["code"] == "confirmation_used":
        return _say(runtime, "That order was already placed. I have not ordered it twice.", pending=None)
    # Expired, or something changed. Never retry on the old yes: show the new preview.
    _write(runtime, result.data["message"] + " ")
    return Command(goto=END, update=await _preview(runtime))


async def _preview(runtime: Runtime[Tools]) -> dict:
    result = await runtime.context.twiggy.call("preview_order")
    if result.ok:
        return _show_preview(runtime, result.data)
    text = f"I can't order this yet: {result.data['message']}"
    _write(runtime, text)
    return {"messages": [AIMessage(text)], "pending": None}


def _show_preview(runtime: Runtime[Tools], preview: dict) -> dict:
    """Written by code, not the model, so the total the user agrees to is always the real one."""
    pending = {
        "action": "place",
        "confirmation_id": preview["confirmation_id"],
        "total": preview["total"],
        "needs_total_ack": any(
            need.startswith("acknowledged_total") for need in preview["acknowledgement_required"]
        ),
        "unverified_allergens": preview["unverified_allergens"],
    }
    runtime.stream_writer({"type": "preview", "preview": preview})
    items = ", ".join(f"{item['quantity']} × {item['name']}" for item in preview["items"])
    place = preview["delivery_address"]
    text = (
        f"Here is your order from {preview['restaurant_name']}: {items}. "
        f"Total ₹{preview['total']}, about {preview['eta_minutes']} minutes to "
        f"{place['locality']}, {place['city']}. "
    )
    if pending["unverified_allergens"]:
        text += _risk_text(pending["unverified_allergens"]) + " "
    if pending["needs_total_ack"]:
        text += f"This is a bigger order than usual, so please type the exact total to confirm: {preview['total']}"
    elif not pending["unverified_allergens"]:
        text += "Shall I place it?"
    _write(runtime, text)
    return {"messages": [AIMessage(text)], "pending": pending}


async def _ask_to_cancel(runtime: Runtime[Tools]) -> dict:
    result = await runtime.context.twiggy.call("track_order")
    pending = None
    if not result.ok:
        missing = result.data["code"] == "order_not_found"
        text = "You have no order to cancel." if missing else result.data["message"]
    elif not result.data["can_cancel"]:
        status = result.data["status"].replace("_", " ").lower()
        text = f"That order is {status}, so it can't be cancelled now."
    else:
        order = result.data
        pending = {"action": "cancel", "order_id": order["order_id"]}
        text = f"Cancel your ₹{order['total']} order from {order['restaurant_name']}?"
    _write(runtime, text)
    return {"messages": [AIMessage(text)], "pending": pending}


async def _cancel(runtime: Runtime[Tools], pending: dict) -> Command:
    result = await runtime.context.twiggy.call("cancel_order", order_id=pending["order_id"])
    text = "Your order is cancelled." if result.ok else result.data["message"]
    return _say(runtime, text, pending=None)


def _risk_text(allergens: list[str]) -> str:
    return (
        f"Restaurants do not declare {', '.join(allergens)}, so I can't check for it. "
        "To go ahead anyway, reply: I accept the risk."
    )


def _say(runtime: Runtime[Tools], text: str, **update) -> Command:
    """Send a fixed reply and finish the turn."""
    _write(runtime, text)
    return Command(goto=END, update={"messages": [AIMessage(text)], **update})


def _write(runtime: Runtime[Tools], text: str) -> None:
    runtime.stream_writer({"type": "text", "text": text})


def _spoken(messages: list[AnyMessage]) -> list[AnyMessage]:
    """Only what was said, without tool traffic."""
    return [type(m)(m.text) for m in messages if isinstance(m, HumanMessage | AIMessage) and m.text]


def _recent(messages: list[AnyMessage]) -> list[AnyMessage]:
    # Starts on a user message, so a tool result is never separated from its call.
    return trim_messages(
        messages, max_tokens=MESSAGES_REMEMBERED, token_counter=len, start_on="human"
    )


def _first_step(state: State) -> str:
    return "answer" if state.get("pending") else "understand"


def build_graph():
    graph = StateGraph(State, context_schema=Tools)
    graph.add_node("answer", answer, destinations=("understand", END))
    graph.add_node("understand", understand, destinations=("act", END))
    graph.add_node("act", act)
    graph.add_conditional_edges(START, _first_step, ["answer", "understand"])
    graph.add_edge("act", END)
    # Chats live in memory and are lost on a restart. Carts and orders are in Postgres.
    return graph.compile(checkpointer=InMemorySaver())
