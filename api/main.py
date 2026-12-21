"""The FastAPI app. Run it with: uv run --env-file .env uvicorn api.main:app"""

from fastapi import FastAPI

from api.auth_routes import router as auth_router
from api.catalogue_routes import router as catalogue_router
from api.eval_routes import router as eval_router

app = FastAPI(title="Twiggy")
app.include_router(auth_router)
app.include_router(catalogue_router)
app.include_router(eval_router)


@app.get("/health")
def health() -> dict[str, str]:
    # Deliberately does not touch the database: frequent checks would keep Neon
    # awake and use up its free monthly hours.
    return {"status": "ok"}
