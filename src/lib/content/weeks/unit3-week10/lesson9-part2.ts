// unit3-week10 · Lesson 9, Part 2 — "no page repeats a rule": add-snack, edit-snack, staff, special, orders (HTML) and order.js, orders.js
//
// The pages carry copies of the app's rules: min, max and required on the number and name boxes of five pages (10 lines: order.html's quantity box too), the plus and
// minus buttons of order.js that stop at 20 and 1, and the min and max that orders.js sets on a row's box. The lab finds them by search,
// removes them, and runs each page again with the app's sentences coming through. Observed in headless Chrome on a real build
// (2026-11-18); the edits were composed in validation-snippets.ts (ADD_SNACK_HTML_V9 …) and written to the live pages:
//  - before: with blank boxes, form.requestSubmit() on add-snack, staff and edit-snack fires no submit event, so the line under the form stays
//    empty; on the order page a plus click from 20 leaves 20 and the order placed is "20 × Banana cue = ₱300";
//  - after: add-snack and staff write "Sorry: name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more" for number 0,
//    a blank name and price 5000 and add nothing; edit-snack writes "Sorry: name must not be blank; price must be from 1 to 1000" and Kutsinta
//    is unchanged; the order page, with plus from 20, shows "Sorry: qty must be from 1 to 20" and places no order;
//  - order.html's quantity box (Week 5/6: min="1" max="20" required) is a rule too: while it stays, the browser's own bubble stops a person who
//    presses plus to 21 and Place order, and a script that fires the submit event directly (dispatchEvent) bypasses that bubble, so the order
//    page's checkpoint submits with form.requestSubmit(), which runs the browser's own check;
//  - the forms of the five pages contain no min, max or required afterwards (a search for "required" in the static folder finds only orders.html's find box, which stays: an empty box has no number to send).

import type { DayGame } from "../../types";
import { EXV, PREVV } from "./captured-validation";
import { ADD_PAGE_ALL_BAD, EDIT_PAGE_ALL_BAD, ORDER_PAGE_QTY_25, SPECIAL_AND_ORDERS_NO_RULES, STAFF_PAGE_ALL_BAD } from "./validation-commands";
import { mc, mission, paste } from "./helpers";
import {
  ADD_PAGE_LINES_NEW,
  ADD_PAGE_LINES_OLD,
  EDIT_PAGE_LINES_NEW,
  EDIT_PAGE_LINES_OLD,
  ORDER_MINUS_NEW,
  ORDER_MINUS_OLD,
  ORDER_PLUS_NEW,
  ORDER_PLUS_OLD,
  ORDERS_LIMITS_OLD,
  ORDERS_BOX_AFTER,
  PAGE_INPUTS,
  STAFF_PAGE_LINES_NEW,
  STAFF_PAGE_LINES_OLD,
} from "./validation-snippets";

export const lesson9Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-pages-no-rules",
    inline: true,
    title: "🛠️ Part 2 · Lab: take the rules out of the pages",
    intro:
      "Part 1 made the app the one place that says what is wrong. Part 2 finds the copies of those rules in your pages and removes them, so a person always reads the app's own sentence. A page file needs only Ctrl+Shift+R after an edit. Nothing in Java changes. The number boxes keep type=\"number\": that only says a box holds digits, it is not one of the app's rules.",
    missions: [
      mission(
        "Find the copies. In VS Code press Ctrl+Shift+F and search the static folder for  required.  Write the file and the line of each result. Then search for  min=  and  max=  and add any new ones.",
        "Six pages have some: add-snack.html, edit-snack.html, staff.html, special.html, order.html (the quantity box) and orders.html (the find box, which stays: see below). Eleven lines in all, ten of them copies of the app's rules.",
        mc(
          "Which of these is a copy of a rule the app already makes?",
          "min=\"1\" max=\"1000\" required on the price box: the app says price must be from 1 to 1000",
          ["The id on each box", "The label for each box"],
          "Anything that says how many, how long or that a box must be filled is a rule. An id or a label is just a name.",
        ),
      ),
      mission(
        "The three snack forms. Change the input lines (and only those) so that the rules are gone. In add-snack.html:\n\n" +
          ADD_PAGE_LINES_OLD +
          "\n\nbecomes\n\n" +
          ADD_PAGE_LINES_NEW +
          "\n\nIn staff.html (the Add form):\n\n" +
          STAFF_PAGE_LINES_OLD +
          "\n\nbecomes\n\n" +
          STAFF_PAGE_LINES_NEW +
          "\n\nIn edit-snack.html (the name and price boxes):\n\n" +
          EDIT_PAGE_LINES_OLD +
          "\n\nbecomes\n\n" +
          EDIT_PAGE_LINES_NEW,
        "The ids stay, because the scripts find the boxes by them. Only min, max and required go. Press Ctrl+Shift+R on each page.",
        mc(
          "Why must the ids stay?",
          "add-snack.js and the others find the boxes by id: without them the page cannot read what you typed",
          ["The ids are rules", "The browser needs them to validate"],
          "Keep the name of a box. Remove only what says what the box is allowed to hold.",
        ),
      ),
      mission(
        "The special page. In special.html change\n\n" +
          PAGE_INPUTS.special[0] +
          "\n\nto\n\n" +
          PAGE_INPUTS.special[1] +
          "\n\nPress Ctrl+Shift+R on special.html. Leave the find box on orders.html (the one with id=\"find-id\", min=\"1\" and required) exactly as it is.",
        "The find box asks for an order NUMBER: with no number there is nothing to ask the app, so its required and min are not a copy of one of the app's rules. They stay.",
        mc(
          "Why does the find box on orders.html keep its min and required?",
          "They do not repeat a rule the app makes: an empty box has no order number to send, and the app has no sentence for it",
          ["Because every box must keep required", "Because the app cannot find an order without them"],
          "A rule to remove is one the app already enforces with its own sentence. This one is the page asking for a number before it can ask anything.",
        ),
      ),
      mission(
        "The order page's quantity box. In order.html find the number box with id=\"qty\" (you wrote it in Week 5 and kept it in Week 6; yours may list its parts in another order, and may lack min if you changed it in Week 7). Remove min, max and required, and keep the id, the name and the value. Mine reads:\n\n" +
          PAGE_INPUTS.order[0] +
          "\n\nand becomes\n\n" +
          PAGE_INPUTS.order[1] +
          "\n\nPress Ctrl+Shift+R on order.html.",
        "A box with required and max=20 lets the browser stop a person who types 21 before the app is asked. Without them the request is sent and the app answers.",
        mc(
          "Why does the quantity box lose its max=\"20\" as well as the plus button's limit?",
          "While the box says max 20 the browser shows its own message and sends nothing: the person never reads the app's sentence",
          ["The app cannot read a box with a max", "max is not allowed on a number box"],
          "Two copies of the rule: one in the script, one in the HTML. Both go.",
        ),
      ),
      mission(
        "The scripts. In order.js the plus and minus buttons stop at 20 and 1. Change\n\n" +
          ORDER_PLUS_OLD +
          "\n\nto\n\n" +
          ORDER_PLUS_NEW +
          "\n\nand\n\n" +
          ORDER_MINUS_OLD +
          "\n\nto\n\n" +
          ORDER_MINUS_NEW +
          "\n\nIn orders.js delete the two lines that set a limit on each row's box (they are inside showOrders, right after  box.type = \"number\";):\n\n" +
          ORDERS_LIMITS_OLD +
          "\nPress Ctrl+Shift+R on order.html and orders.html. One thing you will notice: the quantity box and the total under it can now show 0 or less (a total like  ₱-15)  until you press Place order and the app refuses it. That is fine: the app is the one that decides what a quantity may be, and the page only shows what you typed.",
        "The buttons now add and subtract one without stopping. A quantity of 21 can be sent, and the app will say what it thinks.",
        mc(
          "What happens when a person presses plus at 20 now?",
          "The box says 21, and when they order, the app answers with its own sentence",
          ["The page stops them", "The app orders 21"],
          "The convenience is gone, and the one place that knows the limit is the app.",
        ),
      ),
      mission(
        "Run the pages. Open localhost:8080/add-snack.html, press F12 → Console and run this line. It fills all three boxes wrongly (number 0, a blank name, price 5000), sends the form with requestSubmit() like a person pressing Add, and reads the line under the form:\n\n" +
          ADD_PAGE_ALL_BAD +
          "\n\nWrite message_on_page. Then, on staff.html, edit-snack.html?id=90 and order.html, run the checkpoint's lines (below) and write what each page says.",
        "The page writes the app's three sentences in one line, sorted. A person reads everything that is wrong at once, and every word is the app's.",
        mc(
          "Who wrote the sentences on the page now?",
          "The app: the page only passes the message on",
          ["The page, from the box's attributes", "The browser"],
          "No page knows a rule any more.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: which lines you removed from which files and why, what each page writes now for wrong input, and what a person gains and loses when a page stops checking.",
        "Write it in your own words. A person can type a blank and press Add: what do they gain, and what do they lose?",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-pages-no-rules",
    title: "🧪 Part 2 · Checkpoint: the pages pass the app's sentences on",
    intro:
      "Each line runs in the console of the page itself and cleans up after itself (a snack numbered 0 or 20000 and above is removed; Kutsinta is put back if your app let it change; an order is cancelled). Before Part 2 the forms stop a blank box and the order page's plus stops at 20.",
    tasks: [
      {
        goal: "Open localhost:8080/add-snack.html, press F12 → Console, and run this line. It sends the form with number 0, a blank name and price 5000. Paste what it copies.",
        command: ADD_PAGE_ALL_BAD,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_add_page", equals: true, message: "Run the line on localhost:8080/add-snack.html." },
          { path: "the_app_answered", equals: true, message: "The line under the form is empty or does not start with Sorry:. A box still has required or min or max, and the browser stopped the form." },
          { path: "all_three_sentences", equals: true, message: "The page should write the three sentences: name, price and snack_id. If it writes one, the advice class is not joining them." },
          { path: "nothing_added", equals: true, message: "A snack was added. The app must refuse it." },
          { path: "page_has_no_rules_left", equals: true, message: "The form still contains min, max or required. Remove them from the three input lines." },
        ],
        hint: "Search the page for required, min= and max=. The ids stay.",
        solution: ADD_PAGE_LINES_NEW,
        example: EXV.r9AddPage,
        previousStage: PREVV.r9AddPage,
        explain: "The page asked the app, and wrote everything the app said.",
      },
      {
        goal: "Open localhost:8080/staff.html, press F12 → Console, and run this line. It does the same through the staff page's Add form. Paste what it copies.",
        command: STAFF_PAGE_ALL_BAD,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_staff_page", equals: true, message: "Run the line on localhost:8080/staff.html." },
          { path: "all_three_sentences", equals: true, message: "The staff page should write all three sentences. An empty line means a box still has required, min or max." },
          { path: "nothing_added", equals: true, message: "A snack was added. The app must refuse it." },
          { path: "page_has_no_rules_left", equals: true, message: "The Add form still contains min, max or required." },
        ],
        hint: "The staff page has its own Add form: three input lines.",
        solution: STAFF_PAGE_LINES_NEW,
        example: EXV.r9StaffPage,
        previousStage: PREVV.r9StaffPage,
        explain: "The same answer on a second page, from the same app.",
      },
      {
        goal: "Open localhost:8080/edit-snack.html?id=90, press F12 → Console, and run this line. It sets a blank name and price 0 and presses Save. Paste what it copies.",
        command: EDIT_PAGE_ALL_BAD,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_edit_page", equals: true, message: "Run the line on localhost:8080/edit-snack.html?id=90." },
          { path: "both_sentences", equals: true, message: "The page should write both sentences: name and price. An empty line means a box still has required, min or max." },
          { path: "kutsinta_unchanged", equals: true, message: "Kutsinta changed (the line put it back). A refused change must leave it alone." },
          { path: "page_has_no_rules_left", equals: true, message: "The form still contains min, max or required." },
        ],
        hint: "The edit page's name and price boxes are the two lines to change.",
        solution: EDIT_PAGE_LINES_NEW,
        example: EXV.r9EditPage,
        previousStage: PREVV.r9EditPage,
        explain: "A refused save names everything wrong, and Kutsinta is untouched.",
      },
      {
        goal: "Open localhost:8080/order.html, press F12 → Console, and run this line. It presses minus at 1 and plus at 20 like a person, and sends the order. Paste what it copies.",
        command: ORDER_PAGE_QTY_25,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_order_page", equals: true, message: "Run the line on localhost:8080/order.html." },
          { path: "plus_goes_past_20", equals: true, message: "Plus at 20 should give 21. The lines in order.js that stop the button are still there." },
          { path: "minus_goes_below_1", equals: true, message: "Minus at 1 should give 0. The lines in order.js that stop the minus button are still there." },
          { path: "submit_blocked", equals: false, message: "The receipt did not change at all: the browser stopped the form. The qty box in order.html still has min, max or required: remove them." },
          { path: "the_app_refused", equals: true, message: "The receipt should say exactly  Sorry: qty must be from 1 to 20.  If it says Order …, an order was placed for the wrong quantity. If the receipt did not change at all, the qty box in order.html still has min, max or required and the browser stopped the form." },
        ],
        hint: "Both click listeners in order.js lose their if blocks, and the qty box in order.html loses its min, max and required.",
        solution: PAGE_INPUTS.order[1] + "\n\n" + ORDER_PLUS_NEW + "\n\n" + ORDER_MINUS_NEW,
        example: EXV.r9OrderPage,
        previousStage: PREVV.r9OrderPage,
        explain: "The page lets a person go too far, and the app says so in its own words.",
      },
      {
        goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It reads special.html and orders.js and reports whether the special page's price box or the board's row boxes still hold a limit. Paste what it copies.",
        command: SPECIAL_AND_ORDERS_NO_RULES,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "special_form_repeats_a_rule", equals: false, message: "special.html's price box still has min, max or required. Remove them and keep the id." },
          { path: "orders_js_sets_limits", equals: false, message: "orders.js still sets box.min or box.max on a row's box. Delete those two lines." },
          { path: "no_rule_left", equals: true, message: "One of the two files still holds a limit: fix the ones above." },
        ],
        hint: "The special page has one input line to change; orders.js has two lines to delete, right after box.type.",
        solution: PAGE_INPUTS.special[1] + "\n\n" + ORDERS_BOX_AFTER,
        example: EXV.r9SpecialOrders,
        previousStage: PREVV.r9SpecialOrders,
        explain: "Two more copies of the app's rule gone, and nobody has to remember them.",
      },
    ],
  },
];
