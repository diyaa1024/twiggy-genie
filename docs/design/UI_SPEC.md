# Genie UI spec

Status: approved on 23 Dec 2026, and built in `web/`. The mock-up: open [ui-spec.html](ui-spec.html) in a browser.
The screens are a mock-up with sample data. They do not call the API.

## Brand

- **Idea:** a table laid with Indian food. A rangoli turns slowly behind it, and dishes and loose
  spices sit around the edges. Flat colour and soft shadows, no outlines.
- **Logo:** "twiggy" set wide, with a leaf growing from the i. The letters stretch when it appears and
  when you point at it. It is always in the middle of the top bar, with links on both sides.
- **Genie:** a character in brinjal purple who lives in the lamp. Rub it for a ready-made wish.
- **Landing page:** three slides (wish, rules, your yes), each with its own table colour and dishes.
  Then rules you can switch on and off, a tiffin that packs itself, two rows of dishes, and sign up.
  Phones get the same scenes, stacked.
- The reference recordings gave the framed table, the centred bar and the scroll idea. The drawings,
  type, colours and words are our own.

- **Inner pages:** the same side margins everywhere, a coloured panel with a rangoli at the top, and
  something useful in every column. Warm cream behind, off-white for things you act on.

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
| Cream | `#FAEDD3` | Every background |
| Ink | `#2A1E17` | Text and icons, and text on saffron |
| Saffron | `#E8871E` | The one main button |
| Chilli | `#B3261E` | Refusals and the stamp |
| Leaf | `#2E7D32` | Veg marks, ticks |
| Turmeric | `#F9BE3C` | Accent: first slide, your chat messages |
| Brinjal | `#6B2A5B` | Accent: Genie, the tiffin scene |
| Pista | `#C3D98B` | Second slide, card tops |
| Apricot | `#F6A96C` | Third slide, card tops |

- Anek Latin for everything. Headings and the logo are extra bold and set wide (122 to 125%). Text is
  17px, never under 14px.
- Light theme only. Touch targets are at least 44px.

## Components

| Component | Shows | Data from |
|---|---|---|
| Hero | Three slides, the wish box and the lamp | none |
| Dish picture | A drawing chosen by the dish's name, or its cuisine's | the dish |
| Illustrations | 24 dishes and cuisines, and seven spices. Original inline SVG | none |
| Message | What you and Genie said | `text` events |
| Steps line | Tool calls, folded to one line | `tool_call_started`, `tool_call_finished` |
| Slip | Bill, Constraint Receipt, confirm button | `preview` event and its `checks` |
| Exact total box | Replaces the button on big orders | `acknowledgement_required` |
| Tracker and stamp | GRANTED, then order status | `order_placed` event, `GET /api/orders/{id}` |

## Decisions

The eight decisions, each with its reason and what it replaces, are in the mock-up.
