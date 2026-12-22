"""Runs one chat message through Genie and yields the events to show."""

import logging
from collections.abc import AsyncIterator

from langchain_core.messages import HumanMessage
from langgraph.config import get_stream_writer
from mcp.client import Client
from mcp.client.oauth import BearerAuth

from api.agent.brain import Brain
from api.agent.graph import Tools, build_graph
from api.agent.mcp_client import TwiggyTools
from api.config import mcp_url

log = logging.getLogger(__name__)
genie = build_graph()


async def run_turn(brain: Brain, token: str, thread_id: str, message: str) -> AsyncIterator[dict]:
    """Events: text, tool_call_started, tool_call_finished, preview, order_placed, error, done."""
    try:
        async with Client(mcp_url(), auth=BearerAuth(token)) as client:
            tools = Tools(brain, TwiggyTools(client, _emit))
            async for event in genie.astream(
                {"messages": [HumanMessage(message)]},
                {"configurable": {"thread_id": thread_id}},
                context=tools,
                stream_mode="custom",
            ):
                yield event
    except Exception as error:
        # Details go to the log only: they could include internal addresses.
        log.exception("Genie could not finish a message")
        busy = "I'm getting a lot of requests. Please try again in a minute."
        broken = "Sorry, something went wrong on my side. Please try again."
        yield {"type": "error", "message": busy if _is_rate_limit(error) else broken}
    yield {"type": "done"}


def _emit(event: dict) -> None:
    """Adds a tool event to the stream of whichever graph run is calling."""
    get_stream_writer()(event)


def _is_rate_limit(error: BaseException) -> bool:
    # The MCP client wraps errors in groups, so look inside.
    if isinstance(error, BaseExceptionGroup):
        return any(_is_rate_limit(inner) for inner in error.exceptions)
    return "RateLimit" in type(error).__name__  # Gemini's and Groq's have different classes
