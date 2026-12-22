"""Puts the MCP server on HTTP at /mcp, behind a bearer-token check."""

import os

import anyio.to_thread
from sqlalchemy.orm import Session
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from api.database import get_engine
from api.mcp_server import bearer_token, server
from api.mcp_tokens import find_token_user
from mcp.server.transport_security import TransportSecuritySettings

MCP_PATH = "/mcp"


def mcp_app() -> ASGIApp:
    starlette_app = server.streamable_http_app(
        streamable_http_path=MCP_PATH,
        # Every request stands alone: no session to lose on a restart or sleep.
        stateless_http=True,
        # Plain JSON replies: none of our tools stream, and every client handles JSON.
        json_response=True,
        transport_security=_transport_security(),
    )
    return RequireBearerToken(starlette_app)


class RequireBearerToken:
    """Refuses /mcp requests without a valid token, before the MCP server sees them."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope["path"].rstrip("/") == MCP_PATH:
            headers = {key.decode("latin-1"): value.decode("latin-1") for key, value in scope["headers"]}
            token = bearer_token(headers)
            # The database call is ordinary blocking code, so run it off the event loop.
            if token is None or not await anyio.to_thread.run_sync(_token_is_valid, token):
                response = JSONResponse(
                    {"error": {"code": "unauthorized", "message": "Missing or invalid bearer token.",
                               "hint": "Get one from POST /api/eval/token."}},  # fmt: skip
                    status_code=401,
                    headers={"WWW-Authenticate": "Bearer"},
                )
                await response(scope, receive, send)
                return
        await self.app(scope, receive, send)


def _token_is_valid(token: str) -> bool:
    with Session(get_engine()) as session:
        return find_token_user(session, token) is not None


def _transport_security() -> TransportSecuritySettings:
    """Only accept requests addressed to our own host names (DNS rebinding protection).

    PUBLIC_HOSTS lists the deployed host names, comma-separated.
    """
    public = [host.strip() for host in os.environ.get("PUBLIC_HOSTS", "").split(",") if host.strip()]
    hosts = ["localhost", "127.0.0.1", *public]
    return TransportSecuritySettings(
        allowed_hosts=[pattern for host in hosts for pattern in (host, f"{host}:*")],
        allowed_origins=[f"{scheme}://{pattern}" for host in hosts
                         for scheme in ("http", "https") for pattern in (host, f"{host}:*")],  # fmt: skip
    )
