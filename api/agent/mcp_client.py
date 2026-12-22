"""Genie's connection to the Twiggy MCP server.

Genie calls the same /mcp endpoint, with the same kind of token, as Claude Desktop does.
It gets no shortcut to the Python functions behind it.
"""

import json
import time
from collections.abc import Callable
from dataclasses import dataclass

from mcp.client import Client


@dataclass(frozen=True)
class ToolResult:
    ok: bool
    data: dict  # the tool's structured result, or {"code", "message", "hint"} on a refusal

    def for_model(self) -> str:
        return json.dumps(self.data if self.ok else {"error": self.data}, ensure_ascii=False)


class TwiggyTools:
    def __init__(self, client: Client, emit: Callable[[dict], None]) -> None:
        self._client = client
        self._emit = emit  # sends an event to the chat, so every tool call is visible
        self.calls = 0

    async def schemas(self, names: set[str]) -> list[dict]:
        """The named tools, in the format LangChain models accept."""
        tools = (await self._client.list_tools()).tools
        return [
            {
                "type": "function",
                "function": {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.input_schema,
                },
            }
            for tool in tools
            if tool.name in names
        ]

    async def call(self, name: str, **arguments) -> ToolResult:
        self.calls += 1
        call_id = self.calls
        self._emit({"type": "tool_call_started", "id": call_id, "tool": name, "input": arguments})
        started = time.perf_counter()
        response = await self._client.call_tool(name, arguments)
        text = response.content[0].text if response.content else ""
        result = (
            ToolResult(False, _read_error(text))
            if response.is_error
            else ToolResult(True, response.structured_content)
        )
        self._emit(
            {
                "type": "tool_call_finished",
                "id": call_id,
                "tool": name,
                "ok": result.ok,
                "output": result.data,
                "duration_ms": round((time.perf_counter() - started) * 1000),
            }
        )
        return result


def _read_error(text: str) -> dict:
    """Twiggy's refusals are JSON after a short prefix. Anything else is passed on as text."""
    try:
        return json.loads(text[text.index("{") :])["error"]
    except (ValueError, KeyError, TypeError):
        return {"code": "tool_error", "message": text, "hint": "Check the arguments."}
