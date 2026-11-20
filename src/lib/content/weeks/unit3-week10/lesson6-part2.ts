// unit3-week10 · Lesson 6, Part 2 — "what a person sees when the app refuses a snack": add-snack.html and staff.html
//
// No page file changes in this lesson. Both pages already write  Sorry:  and the app's message (api.js turns any answer that is not
// ok into an Error carrying the answer's message), so a refusal shows at once. The lab drives the pages the way a script can (the
// form's own `required` check would stop a person with a blank box before the app is asked; Lesson 9 removes those checks) and
// reads what a person would read. Observed in headless Chrome on a real build (2026-11-18):
//  - V6A (no @Valid): the add page writes "Added:  (snack N) at ₱10" for a blank name and a row is written; the staff page's Add
//    does the same and the table gains a row;
//  - V6: both pages write "Sorry: Validation failed for object='snack'. Error count: 1", nothing is added, the table keeps its rows;
//  - with the form's `required` still on the name box, form.requestSubmit() fires no submit event and the line stays empty.

import type { DayGame } from "../../types";
import { EXV } from "./captured-validation";
import { ADD_PAGE_BLANK_NAME, STAFF_ADD_BLANK_NAME } from "./validation-commands";
import { mc, mission, paste } from "./helpers";
import { ADD_SIG_NEW_LINE, SNACK_FILE_V6 } from "./validation-snippets";

export const lesson6Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-refusal-pages",
    inline: true,
    title: "🛠️ Part 2 · Lab: what a person sees when the app refuses",
    intro:
      "Part 1 made the app refuse a bad snack. Part 2 looks at what a person sees on two pages that add snacks. You change no page file in this lesson. A page file needs only Ctrl+Shift+R after an edit, but there is nothing to edit yet: first find out what is there.",
    missions: [
      mission(
        "The browser's own check. Open localhost:8080/add-snack.html. Type a snack number and a price, leave the Name box empty and press Add snack. Write what happens and what the line under the form says.",
        "The browser stops the form and sends nothing, and the line under the form stays empty. That check belongs to the page, not to your app.",
        mc(
          "Who refused the empty name this time?",
          "The page itself, through the attribute  required  on the input: the request never reached your app",
          ["Your app, with a 400", "MySQL"],
          "A page can check input too. For now notice that there are two places where a rule can live; Lesson 9 comes back to it.",
        ),
      ),
      mission(
        "Reach the app with a blank name. A script can send the form without the browser's check. Stay on add-snack.html, press F12 → Console and run this line. It fills the boxes with a blank name, sends the form, reads the line under the form, checks the table, and removes the snack if the app wrote it:\n\n" +
          ADD_PAGE_BLANK_NAME +
          "\n\nWrite message_on_page exactly.",
        "It is  Sorry: Validation failed for object='snack'. Error count: 1.  The page wrote  Sorry:  and the message of the answer, as every page does since Week 9.",
        mc(
          "Who wrote the sentence after  Sorry:  ?",
          "Spring: the page took the message of the answer and wrote it, as api.js hands it over",
          ["You, in add-snack.js", "MySQL"],
          "The page does not know any rule about a snack. It only passes the app's message on.",
        ),
      ),
      mission(
        "The same on the staff page. Open localhost:8080/staff.html, press F12 → Console and run this line. It does the same through the Add form of the staff page and also counts the table's rows before and after:\n\n" +
          STAFF_ADD_BLANK_NAME +
          "\n\nWrite message_on_page and whether rows_unchanged is true.",
        "The same sentence, and the table keeps its rows. Two pages, one sentence, and neither page needed a change.",
        mc(
          "Why did neither page need any change to show the refusal?",
          "api.js turns any answer that is not ok into an Error with the answer's message, and both pages already write Sorry: and that message",
          ["Spring writes the page for you", "The pages call the Java directly"],
          "That is the payoff of one shared helper: a new kind of refusal shows up on every page without touching one.",
        ),
      ),
      mission(
        "Judge what a person sees. Read the sentence again as if you had typed a blank name into the add page. Write two sentences: what the person learns from it, and what a person would need to know instead.",
        "The person learns that something failed validation, and that one thing was wrong. They do not learn which box, or what to type instead.",
        mc(
          "What is wrong with showing  Validation failed for object='snack'. Error count: 1  to a person?",
          "It names no field and no rule: they can't tell what to fix",
          ["It is too short", "It is in the wrong language"],
          "The sentence you wrote with message = knows the rule. Lesson 7 gets it to the page.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: the two checks a blank name can meet (the page's and the app's), what each page wrote when the app refused, and why neither page changed.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-refusal-pages",
    title: "🧪 Part 2 · Checkpoint: the pages show a refusal",
    intro:
      "Each line runs in the console of the page itself and removes any snack it made (numbers 20000 and above), even when your app wrote it. If one leaves a snack behind, remove names that start with Check or are empty in SQLTools. These checks pass before and after Part 1 (a refusal, and a page that says Sorry: and writes nothing); what changes is whose sentence the page shows, and the lab missions read that. They keep passing in every later lesson.",
    tasks: [
      {
        goal: "Open localhost:8080/add-snack.html, press F12 → Console, and run this line. It sends the form with a blank name and reads what the page wrote. Paste what it copies.",
        command: ADD_PAGE_BLANK_NAME,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_page", equals: true, message: "There is no form with id snack-form or no line with id result on this page. Run the line on localhost:8080/add-snack.html." },
          { path: "starts_with_sorry", equals: true, message: "The page should write  Sorry:  and the app's message when the app refuses. If it wrote Added, the app accepted a blank name. Both are needed: @Valid on addSnack, and the rules on the Snack record." },
          { path: "nothing_added", equals: true, message: "A snack with a blank name was added to the table. The app must refuse it." },
        ],
        hint: "If message_on_page says Added, check @Valid on addSnack and the rules on Snack.java, and restart the app.",
        solution: SNACK_FILE_V6 + "\n\n" + ADD_SIG_NEW_LINE,
        example: EXV.r6AddPage,
        explain: "The page said Sorry, and the table kept its rows: the app refused, and the page passed it on.",
      },
      {
        goal: "Open localhost:8080/staff.html, press F12 → Console, and run this line. It does the same through the staff page's Add form. Paste what it copies.",
        command: STAFF_ADD_BLANK_NAME,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_page", equals: true, message: "There is no form with id add-form or no line with id message on this page. Run the line on localhost:8080/staff.html." },
          { path: "starts_with_sorry", equals: true, message: "The staff page should write  Sorry:  and the app's message when the app refuses. Both are needed: @Valid on addSnack, and the rules on the Snack record." },
          { path: "nothing_added", equals: true, message: "A snack with a blank name was added. The app must refuse it." },
          { path: "rows_unchanged", equals: true, message: "The table has a different number of rows after the refusal: nothing should have been added." },
        ],
        hint: "Same as the add page: both send the same POST to addSnack.",
        solution: SNACK_FILE_V6 + "\n\n" + ADD_SIG_NEW_LINE,
        example: EXV.r6StaffPage,
        explain: "Two pages, one refusal, and neither knows the rule.",
      },
    ],
  },
];
