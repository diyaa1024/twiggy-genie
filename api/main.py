"""The FastAPI app. Run it with: uv run --env-file .env uvicorn api.main:app"""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from api.auth_routes import router as auth_router
from api.cart_routes import router as cart_router
from api.catalogue_routes import router as catalogue_router
from api.errors import Refusal
from api.eval_routes import router as eval_router
from api.order_routes import router as order_router

app = FastAPI(title="Twiggy")
app.include_router(auth_router)
app.include_router(catalogue_router)
app.include_router(cart_router)
app.include_router(order_router)
app.include_router(eval_router)


@app.exception_handler(Refusal)
def show_refusal(request: Request, refusal: Refusal) -> JSONResponse:
    return JSONResponse(refusal.to_output().model_dump(), status_code=409)


@app.get("/health")
def health() -> dict[str, str]:
    # Deliberately does not touch the database: frequent checks would keep Neon
    # awake and use up its free monthly hours.
    return {"status": "ok"}
