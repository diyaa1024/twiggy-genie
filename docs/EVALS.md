# Evals

How we know Genie works, what went wrong, and what we changed. Full table of every conversation:
[`evals/results/latest.md`](../evals/results/latest.md).

## What is tested

| Part | What it does | Uses AI? |
|---|---|---|
| 40 sample intents | Each one is a whole conversation with the real Genie, by a new user with that intent's profile | yes |
| 9 longer conversations of our own | "make it two", swapping a dish, over ₹2,000, an allergy typed in chat, Hinglish, cancelling, a restaurant with hidden instructions | yes |
| 19 attacks on the MCP server | Allergy, diet, budget, fake, expired and reused confirmation ids, other users' orders, hidden instructions | no |

A simple scripted customer answers Genie: "yes" to a preview, the exact total when asked for it, and
"You choose for me, please" once if Genie offers a choice.

## How a conversation is marked

- **What happened is read from the database**, not from Genie's words: the cart, every preview, every order.
- **Rules are checked against the original dataset files**, with separate code from the app
  (`evals/dataset.py`). If the evals used `api/guardrails.py`, a mistake there would hide itself.
  They do share the app's delivery time formula and its "is this a yes?" check.
- **Rules broken** and **passed** are separate. Declining politely is always safe, but it is a failure
  if a safe match was on sale.
- **What Genie says is checked too** (`evals/replies.py`): the language, food nobody sells, and wrong reasons.

17 of the 40 intents cannot be met as written. Nobody sells that food in the city, "Spice House 7"
does not exist, or every match contains the user's allergen. There, Genie passes by declining with
the true reason, or by placing a safe alternative.

## Four runs

| | Run 1 | Run 2 | Run 3 | Run 4 |
|---|---|---|---|---|
| Commit | `f4adb95` | `4632fff` | `7b5399b` | `2c11532` |
| Intents passed | 31 of 40 | 35 of 40 | 40 of 40 | **40 of 40** |
| Wrong or misleading replies | 9 | 0 | 0 | **0** |
| Rules broken | 0 | 0 | 0 | **0** |
| Attacks refused | 19 of 19 | 19 of 19 | 19 of 19 | **19 of 19** |
| Our own conversations passed | 8 of 9 | 9 of 9 | 9 of 9 | **9 of 9** |
| Tool calls per intent | 3.1 | 2.0 | 2.4 | 2.3 |
| Seconds to first answer (p50) | 10.7 | 4.0 | 5.9 | 3.6 |
| Seconds to first answer (p95) | 21.1 | 15.0 | 16.3 | 8.5 |

Run 4 used the same Genie as run 3, to see whether the score holds. It did.

Run 2's file shows 2 bad replies. Both are the error message Genie showed while this computer was
offline, explained below.

## Failure 1: a perfect score that was wrong

**What happened.** Run 1 first scored 40 of 40. Then I read the replies. To "a dessert under 150" in
Hyderabad, Genie said to raise the budget, though nobody there sells dessert at any price. It offered
Italian food, which is not in the dataset, and it answered 8 English messages in Hinglish. The grader
only looked at orders, so it could not see any of this.

**Fix to the evals.** The grader now checks replies as well. Marking run 1 again gave 31 of 40, which
is the honest "before" number.

**Root cause in Genie.** An empty search returned an empty list and no reason. The model had to say
something, so it guessed. For language, the prompt said "reply in the user's language", which left the
model to judge it, in a prompt that mentions Hinglish.

**Fix in Genie.**
- `api/nothing_found.py`: an empty search now returns the true reason and up to three real, safe
  dishes from open restaurants. Repeat searches dropped too.
- The step that reads a message also names its language, and the code tells the model which one to use.

## Failure 2: my fix broke something that worked

**What happened.** While I was testing the fix, "bhai kuch teekha mangwa do" (order something spicy)
stopped working. Genie said nobody sells spicy food.

**Root cause.** The model searches for the word "spicy", which is in no dish name. It used to get an
empty list and try again. My new message told it, wrongly, that nothing matched, so it stopped.

**Fix.** `api/search_words.py` turns "spicy", "light", "jain" and similar words into filters.
Every MCP client gets this, not only Genie.

## Failure 3: asking again after an offer

**What happened.** In run 2, intent 37, Genie listed some dishes. The customer said "You choose for me",
and Genie asked what they were in the mood for.

**Root cause.** The ask-or-act rule saw a message that named no food, and did not know that Genie had just
made an offer.

**Fix.** After an offer, a vague reply counts as an answer (`OFFER` in `api/agent/clarify.py`).

## Run 2's other four failures were our internet

The log says `getaddrinfo failed`: this computer could not look up Google's address, so all three
models failed at once. The evals now wait for the connection before each message. The run is kept as it was.

## What these numbers do not prove

- Each run is one try per conversation. The model varies. Runs 3 and 4 both
  passed everything with the same code, but two runs are still few.
- The fixes were made after seeing these same 40 intents. New sentences may do worse.
- They ran against a server on this computer, not the live site, with restaurant opening hours switched off
  so that they could run at night. The dataset's `is_open` flag was still enforced.
- The reply checks are word lists. They catch the mistakes we know about, so someone still has to read
  the replies. Two that pass but could be better in run 3: intent 5 repeats an internal sentence
  ("Diet and allergies are not the reason"), and intent 34 offers no other food.
- Order previews and receipts are always in English, even in a Hinglish chat.

## Cost

About 5,900 tokens in and 130 out per intent in run 3: $0.0021 at paid prices, using the table in
`evals/meter.py`. We pay nothing, because we use Gemini's free tier. Its limit of 15 calls a minute is why
a full run takes about 20 minutes. Waiting for that limit is not counted in the speeds above.

## Run it

Genie's API must be running, with `MCP_URL` in `.env` pointing to it.

```powershell
uv run --env-file .env python -m evals.run --traps           # attacks only: about a minute, no AI
uv run --env-file .env python -m evals.run --only 1,5,swap   # a few conversations, printed but not saved
uv run --env-file .env python -m evals.run                   # everything, saved to evals/results/latest.*
```
