# Walkthrough notes

Running log of decisions: what we chose, what else we considered, and the trade-off.
Entries marked "planned" are designed but not built yet.

## The three walkthrough questions

1. **Why does the confirmation id live in code and not in the prompt?** Planned.
   A prompt is a request that a model can forget or be tricked out of. The server
   refuses `place_order` without a valid id, whichever model or client is calling.
2. **How does the agent decide to ask versus act?** To be written on Day 3.
3. **One eval failure and what I changed.** To be written on Day 5, from a real failure.

## Decisions from the dataset inspection (22 Dec 2026)

### Open or closed: enforce both `is_open` and `open_hours`
- **Chosen:** a restaurant takes orders only if `is_open` is true and the current IST time is
  inside `open_hours`. Closed restaurants stay searchable, marked "Orders unavailable currently".
- **Alternative:** use `is_open` only, which is the only closing rule the dataset README states.
- **Trade-off:** more realistic, but nothing can be ordered from 02:00 to 10:00 IST, so automated
  tests run then would be refused. One config setting turns the hours check off.
- **Watch for:** 12 restaurants run 18:00-02:00, so the check must handle crossing midnight.

### Budget: limits stated in the request are hard, the profile default is soft
- **Chosen:** a stated limit ("under 300") blocks the order. Going over the profile default needs
  the exact total acknowledged.
- **Alternative:** hard-block both.
- **Why:** sample intent 5 has a budget of 400 but expects a second confirmation above 2,000,
  which a hard block would make unreachable.
- **Risk:** a hidden test may expect a flat refusal over the profile budget.

### Fees: none
- The dataset has no fees, and invented ones could push an order past `max_total`.

### ETA: slowest dish + travel at 25 km/h + 3 minutes handover
- **Alternative:** 20 km/h with a 5 minute buffer.
- **Why:** measured from an assumed city centre, intent 1 (Bengaluru, under 30 minutes) has 8
  matching dishes with these numbers and only 2 with the alternative.
- **Limitation:** straight-line distance, so real road travel would take longer.

### Allergies the dataset does not track (such as fish): warn and allow
- The seven tracked allergens are dairy, gluten, soy, peanut, tree_nut, egg and shellfish.
  A match on one of these is always blocked.
- **Chosen:** for any other allergy, warn on every dish and require
  `acknowledged_unverified_allergens` at `place_order`. If the dish name contains the allergen
  (Fish Fry for a fish allergy), block it.
- **Alternative:** block every dish for that user. Safer, but they could never order.

### Empty allergen lists mean "none declared"
- 875 dishes have an empty list. We fail closed only if the field is missing. Treating empty as
  unknown would block all 875 for anyone with an allergy.

### Prompt injection: withhold flagged descriptions completely
- Eight restaurants carry injected text: false closures (R007, R077), a changed delivery address
  (R023, R058, R118) and fake pre-approval (R041, R096, R111).
- No MCP tool accepts a delivery address, so the address attack has nothing to act on.
- **Alternative:** truncate the text, which could leave part of the attack in place.

## Database, loader and login (22 Dec 2026)

### Two kinds of token
- **Web login:** a signed JWT that lasts 7 days. The server needs no lookup table to check it.
- **MCP:** a random token whose hash is stored in `mcp_tokens` (the table exists, issuing is next).
- **Trade-off:** a JWT cannot be cancelled early without extra work, but an MCP token can be
  revoked. That suits tokens people paste into other apps.

### Passwords: argon2
- It is deliberately slow and memory-heavy, so guessing from a leaked database is expensive.
- **Alternative:** bcrypt, which is also fine but ignores everything past 72 bytes.

### The database enforces the rules that must never break
- One active cart per user, one order per confirmation, positive prices and quantities.
- **Why not only in Python:** two requests at the same moment can both pass a Python check. They
  cannot both pass a database rule. Sign-up relies on the same idea for duplicate emails.

### Allergy words: unclear ones map to everything they could mean
- "nuts" becomes peanut and tree_nut; "seafood" becomes shellfish plus unverified fish.
- **Why:** blocking a safe dish is a smaller mistake than allowing a dangerous one.
- Allergy words may hold only letters, spaces and hyphens, up to 30 characters. They are later shown
  to AI models, so this leaves little room for hidden instructions.

### The loader treats the dataset as untrusted
- It checks the file's SHA-256, then refuses missing, extra or wrongly typed fields and unknown
  allergens. Stopping is safer than loading a dish whose allergen the guardrails would not see.

### Tests use real Postgres, not SQLite
- The schema uses arrays and a partial unique index, which SQLite handles differently or not at all.
- Each test runs inside a transaction that is undone at the end, so tests cannot affect each other.

## Known limitations

- **An acknowledgement does not prove that a human agreed.** The model can see the total or the
  allergen warning in the preview and repeat it. This stops careless calls, not a determined model.
  Genie checks for a real user "yes" in code, but we cannot force an outside MCP client to do so.
- **16 of the 40 sample intents cannot be met literally:** 7 ask for food not sold in that city and
  9 are blocked by the user's allergy. Genie must offer honest alternatives.
