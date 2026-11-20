// unit3-week10 · Lesson 10, Part 2 — "the whole site after Lessons 6 to 9": the bakery's file goes, the pages are checked for rules
//
// Part 2 takes the scratch PracticeController away (and proves it is gone: with the file removed and the app restarted the six gauntlet
// requests answer 404 "No static resource api/practice/loaves."), then runs the check that no page repeats a rule of the app. Observed in
// headless Chrome on a real build (2026-11-18): with the pages of Lesson 9 the line answers forms_repeating_a_rule [] and
// no_rule_left_in_pages true; with the pages as they were before Lesson 9 it names add-snack, edit-snack, staff, special and order and says
// order_js_clamps_qty true (decided by behaviour in an iframe of order.html: plus at 20 must give 21, minus at 1 must give 0) and orders_js_sets_limits true.

import type { DayGame } from "../../types";
import { EXV } from "./captured-validation";
import { GAUNTLET_RUN, PAGES_HAVE_NO_RULES } from "./validation-commands";
import { mc, mission, paste } from "./helpers";
import {
  ADD_PAGE_LINES_NEW,
  EDIT_PAGE_LINES_NEW,
  GAUNTLET_BODIES,
  ORDER_MINUS_NEW,
  ORDER_PLUS_NEW,
  ORDERS_BOX_AFTER,
  PAGE_INPUTS,
  STAFF_PAGE_LINES_NEW,
} from "./validation-snippets";

export const lesson10Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-site-check",
    inline: true,
    title: "🛠️ Part 2 · Lab: clean up, then check the whole site",
    intro:
      "Part 1 audited the Java. Part 2 puts the project back to the canteen alone and checks the pages. Finish Part 1's checkpoint before you delete the bakery's file. Restart after any change to a .java file.",
    missions: [
      mission(
        "Delete the bakery. In VS Code delete PracticeController.java (right-click it in the Explorer → Delete), restart the app, and run the gauntlet line again on localhost:8080/menu.html → Console:\n\n" +
          GAUNTLET_RUN(GAUNTLET_BODIES) +
          "\n\nWrite what the six lines say now.",
        "All six answer 404 with  No static resource api/practice/loaves.  The address does not exist any more. Then search the project for  PracticeController:  nothing should be left. (Search for the whole word: plain  Practice  also finds Week 9's sales_practice and Lesson 1's practice snack in queries.sql.)",
        mc(
          "Why do the six requests answer 404 now?",
          "No mapping handles that address any more, because the file that made it is gone",
          ["The advice class is switched off", "MySQL lost the loaves"],
          "A scratch file is easy to leave behind: a search for its name proves it is gone.",
        ),
      ),
      mission(
        "Check the pages. Open localhost:8080/menu.html, press F12 → Console and run this line. It fetches the five pages that send data and the two scripts with the old limits, and looks for min, max and required, and for the limits in order.js and orders.js. Write what it says:\n\n" +
          PAGES_HAVE_NO_RULES,
        "forms_repeating_a_rule is an empty list and no_rule_left_in_pages is true. If a page is named, open it and remove the rule: the ids stay.",
        mc(
          "A page is named in forms_repeating_a_rule. What do you do?",
          "Open it, find the min, max or required, remove it, and keep the id",
          ["Add a rule to the app", "Ignore it"],
          "The app is the one place that holds the rule.",
        ),
      ),
      mission(
        "Plus at 20, by hand. Open localhost:8080/order.html, press the plus button until the box shows 21, and press the order button. Write what the receipt says.",
        "Sorry: qty must be from 1 to 20.  The page let you go too far, and the app said so in its own words.",
        mc(
          "Who knows the limit of 20 now?",
          "Only the app: the page no longer holds a copy",
          ["The page and the app both", "MySQL"],
          "If the limit changes, there is one place to change, and every page follows.",
        ),
      ),
      mission(
        "Compare. Your order.js buttons should now read like this:\n\n" +
          ORDER_PLUS_NEW +
          "\n\nand\n\n" +
          ORDER_MINUS_NEW +
          "\n\nand a search of the static folder for  required  finds one place only: the find box of orders.html, which stays.",
        "Common differences: an if block left in one of the two handlers, so one direction still stops.",
      ),
      paste(
        "Add Part 2 to notes.md: what you deleted and how you know it is gone, what the page check said, and what the order page wrote for a quantity of 21.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-validated-site",
    title: "🧪 Part 2 · Checkpoint: no page repeats a rule",
    intro:
      "This line runs in the console of any localhost:8080 page. It only reads your pages and changes nothing. Before Lesson 9 five pages and two scripts hold copies of the app's rules.",
    tasks: [
      {
        goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It reads your pages and scripts and reports any rule they repeat. Paste what it copies.",
        command: PAGES_HAVE_NO_RULES,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "forms_repeating_a_rule", exact: 0, message: "A form still has min, max or required. The page names are in the list: open each and remove the rule (keep the ids)." },
          { path: "order_js_clamps_qty", equals: false, message: "order.js still stops the plus or minus button. Remove the if blocks of both click listeners." },
          { path: "orders_js_sets_limits", equals: false, message: "orders.js still sets box.min or box.max on a row's box. Delete those two lines." },
          { path: "no_rule_left_in_pages", equals: true, message: "Some page still repeats a rule. Fix the ones above first." },
        ],
        hint: "Search the static folder for required, min= and max=, and search the two scripts for 20 and box.max.",
        solution: [ADD_PAGE_LINES_NEW, STAFF_PAGE_LINES_NEW, EDIT_PAGE_LINES_NEW, PAGE_INPUTS.special[1], PAGE_INPUTS.order[1], ORDER_PLUS_NEW, ORDER_MINUS_NEW, ORDERS_BOX_AFTER].join("\n\n"),
        example: EXV.r10Pages,
        explain: "Seven files that used to repeat the app, and now say nothing the app does not say.",
      },
    ],
  },
];
