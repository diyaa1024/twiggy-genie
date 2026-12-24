# The API's production image. Railway uses this file whenever it exists.
FROM python:3.12-slim

# uv, copied from its official image, so its version is pinned here.
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /usr/local/bin/uv

WORKDIR /app
# Use the image's Python instead of downloading another one.
ENV UV_PYTHON_DOWNLOADS=never \
    UV_COMPILE_BYTECODE=1 \
    PATH="/app/.venv/bin:$PATH"

# Install packages before copying the code, so code changes reuse this cached step.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev

COPY . .

# Download the dataset at build time. If its link ever stops working, restarts
# still succeed, because the files are already inside the image.
RUN python -m data.download_dataset

# On every start: apply new migrations and reload the dataset (both safe to
# repeat), then serve. --proxy-headers reads the real client address from
# Railway's proxy, which the eval token rate limit needs.
CMD ["sh", "-c", "alembic upgrade head && python -m data.seed && exec uvicorn api.main:app --host 0.0.0.0 --port ${PORT:-8000} --timeout-keep-alive 75 --proxy-headers --forwarded-allow-ips='*'"]
