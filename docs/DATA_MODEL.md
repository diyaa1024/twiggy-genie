# Data model

Approved 22 Dec 2026. The tables are defined in `api/models.py`.

Money is whole rupees (`int`), as in the dataset. Times are stored in UTC and shown in IST.

## People
| Table | Columns | Why |
|---|---|---|
| `users` | id (uuid), email (unique), password_hash (null for eval users), created_at | |
| `profiles` | user_id (PK), diet, allergens[], unverified_allergens[], default_budget (nullable), city, locality, lat, lng | Untracked allergies sit in their own column so they are never mistaken for checked ones |
| `mcp_tokens` | id, user_id, token_hash (unique), created_at, revoked_at | Only the hash is stored, so a database leak does not expose tokens |

## Catalogue (from the dataset, ids unchanged)
| Table | Columns | Why |
|---|---|---|
| `restaurants` | id (`R001`), name, city, cuisine, description, lat, lng, rating, opens_at, closes_at, is_open, price_band | `open_hours` text is split into two times at seed |
| `dishes` | id (`D0001`), restaurant_id, name, veg_type, jain_friendly, spice_level (0-5), allergens[] (nullable), price, prep_minutes, rating | Null allergens means unknown (fail closed); empty means none declared |

## Ordering
| Table | Columns | Why |
|---|---|---|
| `carts` | id, user_id, restaurant_id, max_total (nullable), status (active / ordered), updated_at | The database allows one active cart per user. `max_total` is the limit stated in the request; it stays on the cart so a model cannot lose it by forgetting to resend it |
| `cart_items` | cart_id + dish_id (PK), quantity (> 0) | Same dish again raises the quantity |
| `order_previews` | confirmation_id (PK, random), user_id, cart_id, snapshot_hash, snapshot (json), total, needs_total_ack, unverified_allergens[], expires_at, used_at | The hash covers items, prices, address, diet, allergies and budget, so changing any of them forces a new preview |
| `orders` | id, user_id, restaurant_id, confirmation_id (unique), total, address snapshot, eta_minutes, acknowledged_total, acknowledged_unverified_allergens[], placed_at, cancelled_at | The unique confirmation_id is a second barrier against ordering twice |
| `order_items` | order_id + dish_id (PK), dish_name, unit_price, quantity | Copies name and price, so later menu changes do not rewrite history |
| `order_events` | order_id + status (PK), occurred_at | History; the current status is calculated from placed_at |

## Safety log
| Table | Columns | Why |
|---|---|---|
| `guardrail_events` | id, user_id, tool, rule, dish_id, restaurant_id, reason, created_at | Every block, with a readable reason, for the UI and evals |

`chat_sessions` waits until Day 3, when we know what the agent needs to store.

## How `place_order` stays single-use
In one transaction: lock the preview row, run every check, mark it used, create the order.
If two calls arrive together, the second waits, sees `used_at` is set and is refused.
If any check fails, no order is created and the preview is not used up.
