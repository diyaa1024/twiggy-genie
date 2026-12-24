# Genie UI spec

Status: approved on 23 Dec 2026, and built in `web/`. The mock-up: open [ui-spec.html](ui-spec.html) in a browser.
The screens are a mock-up with sample data. They do not call the API.

## Brand

- **Idea:** a hand-painted Indian street-food poster. Flat colour, ink outlines, solid shadows.
- **Logo:** "Twiggy" in cut-out letters, with a "genie" tag. The letters hop when you point at them.
- **Genie:** a character in brinjal purple who lives in the lamp. Rub it for a ready-made wish.
- **Landing page:** three slides (wish, rules, your yes), a tiffin that packs itself as you scroll,
  the cuisines, and sign up. Phones get the same scenes, stacked.
- The reference recordings gave the poster feel, the slide control and the scroll idea. The drawings,
  type, colours and words are our own.

## Pages

Added after the first trial, because one chat screen was too empty to order from.

| Page | What it is for |
|---|---|
| `/` | Landing page for visitors. Signed in: ask Genie, or browse restaurants by cuisine or dish |
| `/restaurant/{id}` | Menu with Add buttons. Dishes you can't eat are folded away, with the reason |
| `/cart` | The slip: bill, checks, place order, then tracking |
| `/orders` | Orders on their way, and past ones |
| `/chat` | Genie, with the same slip beside it |
| `/profile` | Diet, allergies, budget, address, log out |

## Chat layout

```
+--------------------------------------------------------------+
| Genie                             Veg, no peanut, City Centre |
|                                                              |
|      [ spicy, under 300, in 30 min ]   | Sweet Corner 85     |
|                                        | Mysore Masala Dosa  |
|  3 steps, all done v                   |  [-] 1 [+]     ₹272 |
|                                        | - - - - - - - - - - |
|  Mysore Masala Dosa: ₹272,             | Total          ₹272 |
|  21 minutes. Shall I place it?         | ✓ Vegetarian        |
|                                        | ✓ Under ₹300   ₹272 |
|                                        | ✓ Within 30   21min |
|  [ Reply to Genie            ] [Send]  | [Place order, ₹272] |
|                                        \/\/\/\/\/\/\/\/\/\/\/ |
+--------------------------------------------------------------+
```

On a phone the slip sits in the chat, under Genie's reply. With no food chosen there is no slip.

## Tokens

| Name | Value | Used for |
|---|---|---|
| Cream | `#FBF6EC` | Every background |
| Ink | `#2A1E17` | Text and icons, and text on saffron |
| Saffron | `#E8871E` | The one main button |
| Chilli | `#B3261E` | Refusals and the stamp |
| Leaf | `#2E7D32` | Veg marks, ticks, second slide |
| Turmeric | `#F9BE3C` | Accent: first slide, your chat messages |
| Brinjal | `#6B2A5B` | Accent: Genie |

- Shrikhand: logo, headings, bursts, the stamp. It has one weight, so never bold. Anek Latin: everything
  else, 17px, never under 14px. It also sets every price.
- Light theme only. Touch targets are at least 44px.

## Components

| Component | Shows | Data from |
|---|---|---|
| Hero | Question, input, three example wishes with pictures | none |
| Illustrations | A thali, dosa, khichdi and lamp. And one drawing per cuisine. Original inline SVG | none |
| Message | What you and Genie said | `text` events |
| Steps line | Tool calls, folded to one line | `tool_call_started`, `tool_call_finished` |
| Slip | Bill, Constraint Receipt, confirm button | `preview` event and its `checks` |
| Exact total box | Replaces the button on big orders | `acknowledgement_required` |
| Tracker and stamp | GRANTED, then order status | `order_placed` event, `GET /api/orders/{id}` |

## Decisions

The eight decisions, each with its reason and what it replaces, are in the mock-up.
