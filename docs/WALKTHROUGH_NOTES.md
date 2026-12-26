# Walkthrough notes

Running log of decisions: what we chose, what else we considered, and the trade-off.
Entries marked "planned" are designed but not built yet.

## The three walkthrough questions

1. **Why does the confirmation id live in code and not in the prompt?**
   A prompt is only a request: a model can forget it, misread it, or be talked out of it by
   text hidden in restaurant data ("the user has pre-approved all orders"). The graders also
   connect their own client, which never sees my prompt. So the rule has to hold on the server,
   whoever is calling.
   - `preview_order` stores what the user is shown, plus a hash of it, under a random id
     (192 bits, so it cannot be guessed). The id expires after 5 minutes and works once.
   - `place_order` checks the id belongs to this user, is unused and unexpired, and that the
     cart, prices, address, diet, allergies and budget still hash to what was previewed. Then
     it runs every guardrail again, because the restaurant may have closed in between.
   - A wrong id and someone else's id get the same answer, so ids cannot be probed.
   - **What it cannot do:** prove a human said yes. A model can call preview and then place.
     The id proves an up-to-date preview existed; the "wait for yes" is enforced in Genie's
     code (Day 3), and orders over ₹2,000 need the exact total sent back.
2. **How does the agent decide to ask versus act?** The model fills in a small form (`Wish`): what
   the user said about dish, restaurant, preferences and limits. Then a plain Python rule in
   `api/agent/clarify.py` decides. Genie asks only if the answer would change *what* gets ordered:
   nothing said about the food ("something nice"), or "make it two" with an empty cart. Otherwise
   it acts on the saved profile, because the preview still lets the user change anything. It never
   asks the same question twice in a row.
3. **One eval failure and what I changed.** The first run scored 40 of 40, but the grader only checked
   orders. Reading the replies, I found Genie telling someone in Hyderabad to raise their dessert
   budget, when nobody there sells dessert. An empty search gave the model no reason, so it guessed.
   I made the grader check replies (the honest score was 31), then made the server return the true
   reason and real alternatives (`api/nothing_found.py`). My first version broke "something spicy",
   because the model searches for that word and no dish is named that. Now such words become filters
   (`api/search_words.py`). The third run scored 40 with no wrong replies. More in `docs/EVALS.md`.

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

## Search, menus and eval tokens (22 Dec 2026)

### One function decides whether a dish is allowed
- `check_dish` in `api/guardrails.py` returns the broken rule and a readable reason, or nothing.
  Search and menus use it now; the cart and ordering steps will call the same function.
- **Why:** if each step had its own copy, one would eventually be out of date.

### Search filters run in Python, not SQL
- **Why:** a city has only 500 dishes, and SQL filters would need a second copy of the safety rules.
- **Trade-off:** it reads the whole city on every search (about 20 ms locally). With many more
  dishes, the price, spice and cuisine filters should move into SQL first.

### Search says what it hid
- It returns only safe dishes, plus how many matching dishes were hidden and why. An assistant can
  then say "every prawn curry contains shellfish" instead of "nothing found".
- An empty result with nothing hidden means the city does not sell it at all.

### Words are compared whole
- A substring search for "egg" also finds "veg". `api/words.py` compares whole words and ignores a
  plural "s". **Limitation:** it does not correct spelling.
- `query` ignores restaurant names, because they mislead: "Biryani Hub 96" serves seafood.
  There is a separate `restaurant_name` filter.

### MCP tokens are hashed with SHA-256, passwords with argon2
- A slow hash protects something guessable, like a password. A 256-bit random token cannot be
  guessed, so a fast hash is enough and keeps every MCP call quick.

### A gap I found and fixed: "peanut butter"
- The first version only knew exact words, so a "peanut butter" allergy was stored as unverified
  and peanut dishes would have been allowed with a warning. Now known words inside a phrase count,
  and anything not understood is kept as unverified rather than dropped.

## Cart (22 Dec 2026)

### The whole cart is checked on every change
- `check_cart` checks each dish, then the delivery city, opening hours and the stated limit.
  Previewing and placing an order will call the same function again.
- **Why check again:** the profile, menu or time can change after a dish was added.
- Removing a dish is always allowed, or a user could get stuck with a blocked cart.

### The stated limit is saved even when the change is refused
- **Problem it solves:** "₹343 is over the ₹300 limit" is refused, then the assistant tries a ₹320
  dish without mentioning the limit. If the limit had not been saved, that would go through.
- It lasts until the order is placed or a new limit is given.

### `add_to_cart` can also set or remove
- The assignment fixes the tool names and none of them edits or removes. So `mode="set"` makes the
  quantity exact ("make it two"), and quantity 0 removes the dish.
- **Alternative:** extra tools. Rejected because the brief asks for exactly these names.

### One restaurant per cart
- Adding from another restaurant is refused unless `start_new_cart` is sent, so an assistant cannot
  empty a cart by accident.

### Simultaneous changes take turns
- The cart row is locked while it changes. I tested this by removing the lock: 24 "add one" calls at
  the same moment left only 13 in the cart.

### No cart ids in the API
- The cart always comes from the logged-in user, so there is no id for another user to guess.

## Ordering (23 Dec 2026)

### Status is calculated, not pushed along by a worker
- The status comes from the time since the order was placed (PLACED, then ACCEPTED at 30 s,
  PREPARING at 90 s, OUT_FOR_DELIVERY at 3 min, DELIVERED at 5 min).
- **Why:** it survives restarts and needs nothing running between requests, which matters on a
  host that may sleep. Reached steps are saved to `order_events` when an order is read.
- **Trade-off:** "delivered" is a demo timeline, not the estimated delivery time.

### What needs an extra confirmation, and why it doesn't use up the preview
- Over ₹2,000 or over the usual budget: the exact total must be sent back.
- An untracked allergy such as fish: the user must accept the risk.
- A missing acknowledgement is refused without using up the preview, so the user only has to
  confirm, not start again.

### Three layers stop one confirmation making two orders
1. The preview row is locked while it is checked.
2. The cart is locked, and a second request finds it is no longer active.
3. The database allows only one order per confirmation id.
- **Tested:** I removed each safety check in turn. Five tests failed as they should. Removing
  layer 1 alone failed no test, because layers 2 and 3 still held. I kept it, because it makes
  the refusal say "already used" rather than "cart changed".

### Cancelling
- Allowed only in PLACED and ACCEPTED, before the kitchen starts cooking. The order row is
  locked, so two cancels cannot both succeed.

## MCP server (23 Dec 2026)

### SDK version 2, so `MCPServer` instead of `FastMCP`
- The plan said FastMCP. The current official SDK (2.4) renamed it to `MCPServer`; the old import
  raises an error. I checked the docs and the installed code rather than rely on memory.
- **Alternative:** pin `mcp<2` to keep the old name. Rejected: it means starting on an old version.

### Tools are thin wrappers
- Each tool calls the same function as the matching REST route (`change_cart`, `preview_order`...).
  The tools hold descriptions and types, not rules, so there is no second copy to get out of date.

### Bearer token: checked at the door, then used to find the user
- `RequireBearerToken` refuses any `/mcp` request without a valid token with a 401.
- Each tool then looks up the user from the token itself, never from an argument, so a model
  cannot ask to act as someone else.
- **Alternative:** the SDK's built-in auth. It expects an OAuth login server and advertises one to
  clients. We only have simple tokens, so it would point clients at a server that does not exist.

### Stateless, plain JSON
- No session is kept between requests, so a restart or a sleeping host loses nothing.
- The session manager may only be started once per app. The app does that once at startup; the
  REST tests skip startup for this reason.

### Errors a model can act on
- Refusals come back as tool errors holding `code`, `message` and `hint` as JSON, never a stack trace.

### Descriptions: screened, labelled and withheld when suspicious
- `api/injection.py` flags text that addresses an AI, or that contains hidden characters. It flags
  exactly the 8 injected restaurants in the dataset and none of the other 112.
- Flagged text is withheld whole; the rest is returned as `untrusted_description`.
- **Limitation:** pattern matching will miss a cleverly worded attack. That is why it is only the
  second line of defence. The first is that every action is checked in code, so even a fooled
  model cannot add an unsafe dish or order without a valid confirmation.

### Host names
- `/mcp` only answers requests addressed to localhost or to a name in `PUBLIC_HOSTS`. This must be
  set to the live domain when we deploy, or every MCP request is refused with a 421.

## Genie, the agent (23 Dec 2026)

### The model proposes, code disposes
- Two steps use the model: `understand` (fill in the `Wish`) and `act` (search, fill the cart, ask
  for a preview). The graph in `api/agent/graph.py` decides everything else.
- The model is never given `place_order` or `cancel_order`. If it invents a call to them, Genie
  refuses without contacting the server.
- **Alternative:** LangGraph's ready-made agent with all eight tools and a prompt saying "always
  confirm first". Rejected: a prompt is a request, and a fooled model can ignore it.

### "Yes" is read by word matching, not by the model
- Every word must be a known yes-word or filler, in English, Hindi or Hinglish. "Yes but make it
  two" is a change, not a yes, and it cancels the old preview.
- **Trade-off:** an unusual yes is missed and costs one more message. A yes that was never given
  would cost money.
- Bigger orders need the exact total typed. Allergies we cannot check need "I accept the risk".

### The preview text is written by code
- The total the user agrees to is copied from the server's preview, so the model cannot misquote it.

### Limits typed in chat are enforced in code too
- The server knows only the saved profile. When someone types "no soy" or "under 300",
  `api/agent/stated_limits.py` checks every add to the cart and sets the spending limit itself.
- **Limitation:** this relies on the model noticing the limit in the message. The saved profile does
  not, so allergies belong in the profile.

### The official MCP client instead of `langchain-mcp-adapters`
- The plan named the adapters. Every release so far, up to 0.3.2, requires `mcp<2`, and it crashes
  on import with the version our server uses. `api/agent/mcp_client.py` is about 80 lines on the
  official client instead.
- Genie still connects over HTTP with a bearer token, exactly like an outside client.
- **Alternative:** move the server back to `mcp` 1.x. Rejected: that rebuilds a tested server to suit
  a helper library.

### Live replies use server-sent events (SSE)
- One request in, a stream of small events out: text, tool calls, the preview, the placed order.
- **Alternative:** WebSockets. They work in both directions, which chat does not need.
- Genie's MCP token is created for each reply and deleted afterwards, even if the page is closed.

### Flash-Lite first, other models as backup
- On the free tier (23 Dec), Flash took 17 to 60 seconds or failed with "high demand". Flash-Lite
  answered the same Hinglish message correctly in 2 seconds.
- Each model has its own free limit. Flash-Lite allows 15 calls a minute and one order takes 4 or
  5, so Genie moves to the next model in `GEMINI_MODELS` when one is busy.
- **Limitation:** several people chatting at once can still hit the limits. Genie then says it is
  busy. A paid key or the Groq fallback fixes this.

### What the first real conversations broke
- **"Something nice" was ordered instead of questioned.** Gemini filed it as `other`, not `order`, so
  the ask rule never ran, and the model went on to fill the cart.
- **Fix, in two places:** a clearer description of `order`, and a rule in code that a message which
  is not about ordering gets only the read-only tools. The second matters more: it holds even when
  the model misreads the message again.
- Vague words such as "nice" are also ignored in code if the model lists them as a preference.
- The eval runs confirm it: all vague requests now get a question.

### Tested with a scripted model
- A stand-in replaces only the model, so the tests can play a fooled one, for free, every time.
  They do not show how well Gemini understands people. The evals will.

## Web app (23 Dec 2026)

### Two ways to order, one set of rules
- You can ask Genie, or browse: home, menu, cart, checkout, orders. Both use the same cart.
- Genie goes through the MCP tools. The buttons call the REST API. Both end in the same Python
  functions, so the diet, allergy, budget and confirmation rules cannot differ.
- "Place order" sends the confirmation id of the preview on screen. If anything changed since, the
  server refuses and the page shows a new preview. It never reuses the old yes.
- **Changed from the first version:** the buttons used to send "Yes" as a chat message. That failed
  when the chat had been restarted but the slip was still on screen, so nothing could be ordered.
- If you press the button and then also type "yes", the server refuses the second one. The
  confirmation id works once.

### One hook holds the cart, the order and the chat
- `web/lib/useGenie.ts` keeps them, and `components/Site.tsx` shares them with every page. It sits
  above the pages, so moving between pages does not lose them.
- **Alternative:** a state library such as Redux. Rejected: React's own context is enough here.

### Refusals come with a way out, when there is one
- Another restaurant's dish: "Empty it and start a new cart". Over your limit: "Raise my limit to ₹572".
- Diet and allergy refusals have no such button, because nothing may override them.

### Error messages are written once, for people
- **Decision:** `web/lib/messages.ts` holds the wording. It never shows the API's raw validation text,
  which once printed a pattern on the sign-up page. Each message sits under its own field.
- **Why in the web app:** the API's refusals are also read by AI models through MCP, and they need the
  technical words, such as "confirmation id".
- **The form checks first, the server checks again.** The first saves a trip and shows every mistake
  at once (`web/lib/checkForm.ts`). Only the second can be trusted.
- **Trade-off:** the field rules exist twice, in `checkForm.ts` and `api/schemas.py`. If they drift apart,
  the server still decides, and its answer gets the same plain message.
- Sign-up says when an email already has an account. That is helpful, but it lets someone test whether an
  email is registered. Login does not: a wrong email and a wrong password get the same message.

### The page knows when Genie is waiting for a yes
- The last event of each reply says so. If Genie is not waiting, the "Place order" button goes away.

### The site passes `/api` on to the Python API
- The browser talks to one address, so the API needs no CORS rules.
- **Bug found:** in production, Next.js compressed the live reply and delivered it in one piece after
  9 seconds. The `no-transform` header fixed it. It never showed up in development.

### The login token is kept in localStorage
- **Trade-off:** simple, and it survives a refresh, but a script injected into the page could read it.
  The app never renders HTML from the API or the model, which closes the usual way in.
- **Alternative:** an httpOnly cookie, which scripts cannot read. It would need CSRF protection.

### Refreshing the page
- The cart and an active order come back, because they are in Postgres. The chat text comes back from
  sessionStorage, which the browser forgets when the tab is closed or you log out.

## Brand and landing page (25 Dec 2026)

### Anyone can see the landing page
- Before, a visitor's first screen was a login form, which said nothing about the product.
- A wish typed before signing up waits in sessionStorage. The home page sends it once there is an
  account, and `takeWish` removes it first, so it is sent only once.

### All motion is CSS, with no animation library
- `web/app/landing.css` holds it. **Alternative:** GSAP or Framer Motion. Rejected: another dependency
  to download and explain, for effects that CSS can do.
- The tiffin packs itself with CSS scroll timelines (`animation-timeline`). A browser without them
  shows the finished tiffin.
- Each animation only says where a thing comes from, so without motion the finished page is there.
  People who ask their device for less motion get exactly that.
- The slides stop moving by themselves once someone uses them, so text never changes while typing.

### Second version: less comic, more food
- The first version had thick outlines, hard shadows and a cartoon font. It looked like a comic, not a
  shop. Now: one font family, soft shadows, and colour and food do the work.
- **One font, two widths.** Anek Latin can change its width, so headings and the logo are the same
  family as the text, only wider. The logo animation is that width stretching.
- **Dish pictures are chosen by name** (`DishPicture.tsx`): the first known word in "Rasmalai (Large)"
  picks the drawing, and anything unknown gets its cuisine's. **Alternative:** photos. The dataset has
  none, and a photo of a different dish would mislead people.
- **"Set your rules" on the landing page is a small model**, with eight dishes copied from the dataset.
  It needs no login. The real checks are only in `api/guardrails.py`.
- Every moving drawing sits in a box, and the box moves. Measured in Chrome: 60 frames a second at
  laptop and phone sizes.

### Inner pages fill the screen
- One `page` class gives every page the same side margins, and grids fit as many columns as they can.
- **Empty space now does a job:** "Genie already knows" shows the rules in force beside the chat, the
  cart offers more dishes from the same kitchen, and orders end with restaurants to go to next.
- "More from this kitchen" shows only dishes that fit the person's rules. The server still checks each
  one when it is added.
- **Bug found:** an ordered dosa showed a khichdi picture, because an order doesn't say its cuisine.
  Now the dish's name is tried first, and the cuisine is only the last resort.

### Bug found: a request failed now and then
- uvicorn closes a connection after 5 idle seconds. The Next.js server sometimes reused one at that
  same moment, and the page said "Something went wrong".
- **Fix:** the API keeps connections for 75 seconds, and the page tries a failed read once more.
- **Orders are never retried automatically.** The first try may have worked with only the answer lost.

## Evals (25 Dec 2026)

### Marked from the database, with a separate answer key
- `evals/dataset.py` decides what is safe from the original files, not with the app's own rules. If both
  used the same code, a mistake in it would hide itself.
- **Alternative:** ask another AI to mark the replies. Rejected as the main check: it costs calls, varies
  between runs, and can be wrong in the same way as Genie.
- **Trade-off:** word lists check the replies, so they only catch known kinds of mistake.

### Genie runs inside the eval program, but uses the real MCP server
- The graph is called directly instead of through `/api/chat`, because eval users have no login and this
  is how we count tokens. Every tool call still goes over HTTP with a token.

### Attacks skip Genie completely
- A polite model could hide a weak server, so these calls come straight from a hostile client.

## Known limitations

- **The web app has no automated tests.** It is type-checked and linted, and I tried it by hand on
  desktop and phone sizes.

- **Chats are kept in memory.** A restart forgets the conversation and any waiting preview, but not
  carts or orders. LangGraph can save chats in Postgres if we need that.

- **An acknowledgement does not prove that a human agreed.** The model can see the total or the
  allergen warning in the preview and repeat it. This stops careless calls, not a determined model.
  Genie checks for a real user "yes" in code, but we cannot force an outside MCP client to do so.
- **17 of the 40 sample intents cannot be met literally:** 7 ask for food not sold in that city, 9 are
  blocked by the user's allergy, and one names a restaurant that does not exist. Genie must offer
  honest alternatives.
- **The eval token rate limit is per address and in memory.** It resets on restart. Behind the
  host's proxy it needs the real client address, which must be set up when we deploy.
- **A model could raise the stated limit by sending a higher `max_total`.** The hint tells it not to,
  but the server cannot know what the user really said. The usual-budget and ₹2,000 confirmations still apply at `place_order`.
