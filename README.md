# Twiggy Genie

Food ordering for AI assistants: a Commerce API, an MCP server and the Genie chat app.
So far: accounts, restaurant search, menus, carts, ordering with confirmation ids, order tracking, eval tokens, the MCP server and the Genie web app.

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

2. Copy `.env.example` to `.env` and set `JWT_SECRET`. For chat, also set `GEMINI_API_KEY` (free from
   [Google AI Studio](https://aistudio.google.com/apikey)). Everything else works without it.

3. Create the tables, load the data and start the API:

   ```powershell
   uv run --env-file .env alembic upgrade head
   uv run python -m data.download_dataset
   uv run --env-file .env python -m data.seed
   uv run --env-file .env uvicorn api.main:app --timeout-keep-alive 75 --reload
   ```

   Then open http://127.0.0.1:8000/docs.

4. In a second terminal, start the web app (needs Node.js 20.9 or newer):

   ```powershell
   npm --prefix web install
   npm --prefix web run dev
   ```

   Then open http://localhost:3000.

If port 8000 is taken, add `--port 8020` to the uvicorn command, set
`MCP_URL=http://127.0.0.1:8020/mcp` in `.env` and `API_URL=http://127.0.0.1:8020` in `web/.env.local`.

## Get a test token

Creates a new user with this profile. `allergens` and `budget` are optional.

```bash
curl -X POST http://127.0.0.1:8000/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500}'
```

It returns `{"token": "..."}`. Use it as the bearer token for the MCP server at
`http://127.0.0.1:8000/mcp` (Streamable HTTP), which has eight tools: `search_restaurants`,
`get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order` and
`cancel_order`.

Try it with the official MCP Inspector (needs Node.js):

```powershell
npx -y @modelcontextprotocol/inspector --cli http://127.0.0.1:8000/mcp --transport http --header "Authorization: Bearer YOUR_TOKEN" --method tools/call --tool-name search_restaurants --tool-arg query=dosa
```

## Chat with Genie

`POST /api/chat` with a login token and `{"conversation_id": "<any UUID>", "message": "..."}`.
The reply is a stream of server-sent events: `text`, `tool_call_started`, `tool_call_finished`,
`preview`, `order_placed`, `error` and `done`.

## Eval results

Run on 27 Dec 2026, commit `2c11532`, with `gemini-3.5-flash-lite` (free tier), against a local server.

| Measure | Result |
|---|---|
| Sample intents passed | **40 of 40** (first run: 31) |
| Rules broken (diet, allergy, budget, time, ordering without a yes) | **0** |
| Attacks on the MCP server refused | **19 of 19** |
| Our own longer conversations passed | 9 of 9 |
| Tool calls per intent | 2.3 |
| Seconds to the first answer: mean, p50, p95 | 3.7, 3.6, 8.5 |
| Tokens per intent: in, out | 5,977, 129 |
| Cost per intent at paid prices | $0.0021 |

17 of the 40 ask for something that cannot be ordered, such as a restaurant that does not exist. There,
Genie passes by saying why or offering a safe alternative. The run before it also passed
all 40, but the fixes were made on these same intents. [docs/EVALS.md](docs/EVALS.md) has the failures, their causes and the limits of these numbers.
[Every conversation](evals/results/latest.md) is listed too.

## Tests

```powershell
uv run pytest
```
