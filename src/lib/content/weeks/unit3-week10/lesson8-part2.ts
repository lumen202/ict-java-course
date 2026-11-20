// unit3-week10 · Lesson 8, Part 2 — "the board and the special page say what the app says": orders.html and special.html, unchanged
//
// No page file changes: the orders board writes  Sorry:  and the app's message when a Change is refused, and so does the special
// page. Observed in headless Chrome on a real build (2026-11-18):
//  - V8A (rules on the records, no @Valid): the board writes "Order N now has 25 × Kutsinta = ₱250" and the order's quantity in the table
//    is 25 (the command cancels the order); special.html writes "The special is now ₱0" and the table holds 0 (the command puts it back);
//  - V8B and V8: the board writes "Sorry: qty must be from 1 to 20" and the order keeps its quantity; the special page writes
//    "Sorry: special_price must be from 1 to 1000" and the price is unchanged;
//  - the board's quantity box has min and max set by orders.js (box.min = 1; box.max = 20): those attributes do not stop the Change button,
//    which is not a form submit, so the app is asked and refuses.

import type { DayGame } from "../../types";
import { EXV } from "./captured-validation";
import { BOARD_QTY_TOO_HIGH, ORDER_25_TRY, SPECIAL_PAGE_ZERO } from "./validation-commands";
import { mc, mission, paste } from "./helpers";
import { ORDER_CHANGE_V8, SPECIAL_CHANGE_V8, SPECIAL_SIG_NEW_LINE, UPDATE_ORDER_SIG_NEW_LINE } from "./validation-snippets";

export const lesson8Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-board-and-special",
    inline: true,
    title: "🛠️ Part 2 · Lab: the board and the special page",
    intro:
      "Part 1 moved the rules for orders and the special's price onto records. Part 2 shows what a person sees on two pages that change them. You change no page file in this lesson.",
    missions: [
      mission(
        "The orders board. Open localhost:8080/orders.html, press F12 → Console and run this line. It makes an order, gives its row a quantity of 25, presses Change, reads the line under the table and the order's quantity in the app, and cancels the order:\n\n" +
          BOARD_QTY_TOO_HIGH +
          "\n\nWrite message_on_page and order_unchanged.",
        "It is  Sorry: qty must be from 1 to 20  and order_unchanged is true. The quantity box on the board has limits set in orders.js, but the Change button does not obey them: it is a plain button, so the app is asked, and the app refuses.",
        mc(
          "The board's own box has a maximum of 20, and a person can still send 25. Which one stops it?",
          "Your app: the board's limit is only a hint to the browser, and the button asks the app anyway",
          ["The browser, always", "MySQL"],
          "A page's limit is a convenience. The app is where a rule must be enforced, because anything can send a request, not only your page.",
        ),
      ),
      mission(
        "The special page. Open localhost:8080/special.html, press F12 → Console and run this line. It sets the price box to 0, sends the form, reads the line under it, and puts the special's price back if the app let it change:\n\n" +
          SPECIAL_PAGE_ZERO +
          "\n\nWrite message_on_page and price_unchanged.",
        "It is  Sorry: special_price must be from 1 to 1000  and price_unchanged is true.",
        mc(
          "Which part of your Java wrote  special_price must be from 1 to 1000  on that page?",
          "The message = on the @Min and @Max of SpecialChange, passed on by the advice class",
          ["special.js", "MySQL"],
          "The page wrote it, but the sentence is on the record.",
        ),
      ),
      mission(
        "Anything can send a request. Open the console on any localhost:8080 page and send a quantity of 25 straight to the app, not through any page. Run:\n\n" +
          ORDER_25_TRY +
          "\n\n" +
          "Write what it says.",
        "It says  qty must be from 1 to 20.  No page was involved: the rule is enforced where the data enters.",
        mc(
          "Why must the app check a quantity even if every page does?",
          "Requests can come from anywhere, not only from your pages",
          ["Pages cannot check", "MySQL cannot store numbers"],
          "That is the reason the rules live in the app, and the reason the next lesson takes them OUT of the pages.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: what each page wrote when the app refused, why the board's own limit did not stop the request, and why the app still has to check.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-board-and-special",
    title: "🧪 Part 2 · Checkpoint: two pages, two refusals",
    intro:
      "Each line runs in the console of the page itself and cleans up after itself (the order it makes is cancelled; the special's price is put back if your app let it change). These two tasks check that the pages still say what they said: your hand-written checks already refuse a quantity of 25 and a special price of 0 with the same sentences, so they pass when you arrive and go red only if you move the rules to the records without @Valid (the trap of the lab).",
    tasks: [
      {
        goal: "Open localhost:8080/orders.html, press F12 → Console, and run this line. It gives a new order a quantity of 25 through its row and reads what the page wrote. Paste what it copies.",
        command: BOARD_QTY_TOO_HIGH,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_board", equals: true, message: "There is no #message line on this page. Run the line on localhost:8080/orders.html." },
          { path: "row_found", equals: true, message: "The new order's row was not found on the board. Does the Refresh button reload the table?" },
          { path: "message_on_page", equals: "Sorry: qty must be from 1 to 20", message: "The board should write exactly  Sorry: qty must be from 1 to 20.  If it says Order N now has 25, the change was not refused. Both are needed: @Valid on updateOrder, and the rules on OrderChange." },
          { path: "order_unchanged", equals: true, message: "The order's quantity changed. A refused change must leave it alone." },
        ],
        hint: "If the page says Order N now has 25, check @Valid on updateOrder and @Min/@Max on OrderChange: both are needed.",
        solution: ORDER_CHANGE_V8 + "\n\n" + UPDATE_ORDER_SIG_NEW_LINE,
        example: EXV.r8Board,
        explain: "The board passed the app's sentence on, and the order kept its quantity.",
      },
      {
        goal: "Open localhost:8080/special.html, press F12 → Console, and run this line. It sets the price box to 0 and reads what the page wrote. Paste what it copies.",
        command: SPECIAL_PAGE_ZERO,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_special_page", equals: true, message: "Run the line on localhost:8080/special.html." },
          { path: "has_special", equals: true, message: "You have no special today: add one (Week 9) and run the line again." },
          { path: "message_on_page", equals: "Sorry: special_price must be from 1 to 1000", message: "The page should write exactly  Sorry: special_price must be from 1 to 1000.  If it says The special is now ₱0, the change was not refused. Both are needed: @Valid on updateSpecial, and the rules on SpecialChange." },
          { path: "price_unchanged", equals: true, message: "The special's price changed (the line put it back). A refused change must leave it alone." },
        ],
        hint: "If the page says The special is now ₱0, check @Valid on updateSpecial and the rules on SpecialChange.",
        solution: SPECIAL_CHANGE_V8 + "\n\n" + SPECIAL_SIG_NEW_LINE,
        example: EXV.r8SpecialPage,
        explain: "A special price of 0 is refused in the app's words.",
      },
    ],
  },
];
