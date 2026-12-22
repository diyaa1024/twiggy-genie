# Twiggy Genie

Food ordering for AI assistants: a Commerce API, an MCP server and the Genie chat app.
Work in progress. So far: accounts, restaurant search, menus, carts, ordering with confirmation ids, order tracking and eval tokens.

## Local setup (Windows, PowerShell)

You need [uv](https://docs.astral.sh/uv/) and Postgres 16.

1. Create a separate database server for this project. It allows local connections without a
   password, so use it only for development.

   ```powershell
   & "C:\Program Files\PostgreSQL\16\bin\initdb.exe" -D .pgdata -U twiggy --auth=trust --encoding=UTF8 --locale=C
   & "C:\Program Files\PostgreSQL\16\bin\pg_ctl.exe" -D .pgdata -l .pgdata\server.log -o "-p 54329 -c listen_addresses=127.0.0.1" start
   & "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -h 127.0.0.1 -p 54329 -U twiggy twiggy_dev
   & "C:\Program Files\PostgreSQL\16\bin\createdb.exe" -h 127.0.0.1 -p 54329 -U twiggy twiggy_test
   ```

   After a restart, only the second line is needed.

2. Copy `.env.example` to `.env` and set `JWT_SECRET`.

3. Create the tables, load the data and start the API:

   ```powershell
   uv run --env-file .env alembic upgrade head
   uv run python -m data.download_dataset
   uv run --env-file .env python -m data.seed
   uv run --env-file .env uvicorn api.main:app --reload
   ```

   Then open http://127.0.0.1:8000/docs.

## Get a test token

Creates a new user with this profile. `allergens` and `budget` are optional.

```bash
curl -X POST http://127.0.0.1:8000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500}'
```

It returns `{"token": "..."}`, to be used as the bearer token for `/mcp` (not built yet).

## Tests

```powershell
uv run pytest
```
