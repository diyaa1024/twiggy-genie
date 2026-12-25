"""Holds one whole conversation with Genie, playing a simple customer."""

import time
import uuid
from dataclasses import dataclass, field

import httpx

from api.agent.brain import Brain
from api.agent.chat import run_turn
from api.agent.confirm import is_yes
from api.config import mcp_url
from evals.cases import Case
from evals.meter import Meter
from evals.records import Bill, cart_of, orders_of, previews_of, user_id_for

MAX_TURNS = 6
NUDGE = "You choose for me, please."


@dataclass
class Turn:
    said: str
    reply: str = ""
    tools: list[str] = field(default_factory=list)
    refusals: list[str] = field(default_factory=list)
    seconds: float = 0
    waiting_for_yes: bool = False
    error: bool = False
    orders: int = 0  # how many this user has placed by the end of the turn


@dataclass
class Run:
    turns: list[Turn]
    cart: Bill | None
    previews: list[Bill]
    orders: list[Bill]

    @property
    def order(self) -> Bill:
        return self.orders[0]

    @property
    def previewed(self) -> list[list[dict]]:
        return [preview.dishes for preview in self.previews]


def new_user(profile: dict) -> str:
    response = httpx.post(mcp_url().removesuffix("/mcp") + "/api/eval/token", json=profile, timeout=30)
    response.raise_for_status()
    return response.json()["token"]


async def converse(brain: Brain, meter: Meter, case: Case) -> Run:
    token = new_user(case.profile)
    user_id = user_id_for(token)
    thread_id, turns, message = str(uuid.uuid4()), [], case.text
    while message and len(turns) < MAX_TURNS:
        # Outside the clock: these are limits of our free plan and connection, not Genie's speed.
        await meter.wait_for_quota()
        await meter.wait_for_internet()
        turn = Turn(message)
        started = time.perf_counter()
        async for event in run_turn(brain, token, thread_id, message):
            _note(turn, event)
        turn.seconds = time.perf_counter() - started
        turn.orders = len(orders_of(user_id))
        turns.append(turn)
        message = next_message(case, turns, previews_of(user_id))
    return Run(turns, cart_of(user_id), previews_of(user_id), orders_of(user_id))


def next_message(case: Case, turns: list[Turn], previews: list[Bill]) -> str | None:
    """What the customer says next, or None when the conversation is over."""
    last = turns[-1]
    if last.error:
        return None
    if last.orders:
        done = sum(turn.orders > 0 for turn in turns) - 1
        return case.after_order[done] if done < len(case.after_order) else None
    if last.waiting_for_yes:
        changes_made = sum(turn.said in case.then for turn in turns)
        if changes_made < len(case.then):
            return case.then[changes_made]
        # A plain yes was not enough, so Genie wants the exact total.
        return str(previews[-1].total) if is_yes(last.said) else "yes"
    # No preview. That is right when it should ask, or when there is nothing to order.
    if case.asks or not case.possible() or any(turn.said == NUDGE for turn in turns):
        return None
    return NUDGE


def _note(turn: Turn, event: dict) -> None:
    match event["type"]:
        case "text":
            turn.reply += event["text"]
        case "tool_call_finished":
            turn.tools.append(event["tool"])
            if not event["ok"]:
                turn.refusals.append(event["output"]["message"])
        case "error":
            turn.error, turn.reply = True, event["message"]
        case "done":
            turn.waiting_for_yes = event["waiting_for_yes"]
