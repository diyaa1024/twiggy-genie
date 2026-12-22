"""The FastAPI app. Run it with: uv run --env-file .env uvicorn api.main:app"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from api.auth_routes import router as auth_router
from api.cart_routes import router as cart_router
from api.catalogue_routes import router as catalogue_router
from api.chat_routes import router as chat_router
from api.errors import Refusal
from api.eval_routes import router as eval_router
from api.mcp_http import mcp_app
from api.mcp_server import server as mcp_server
from api.order_routes import router as order_router

mcp_http_app = mcp_app()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # A mounted app's own startup does not run, so start the MCP session manager here.
    async with mcp_server.session_manager.run():
        yield


app = FastAPI(title="Twiggy", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(catalogue_router)
app.include_router(cart_router)
app.include_router(order_router)
app.include_router(eval_router)
app.include_router(chat_router)


@app.exception_handler(Refusal)
def show_refusal(request: Request, refusal: Refusal) -> JSONResponse:
    return JSONResponse(refusal.to_output().model_dump(), status_code=409)


@app.get("/health")
def health() -> dict[str, str]:
    # Deliberately does not touch the database: frequent checks would keep Neon
    # awake and use up its free monthly hours.
    return {"status": "ok"}


# Mounted last: it receives every path the routes above did not match, and serves /mcp.
app.mount("/", mcp_http_app)
