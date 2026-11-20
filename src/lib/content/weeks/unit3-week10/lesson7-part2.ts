// unit3-week10 · Lesson 7, Part 2 — "the pages show your sentence": add-snack.html and edit-snack.html, with no change to either
//
// No page file changes: the add page, the staff page and the edit page already write  Sorry:  and the answer's message, so once the
// advice answers in the usual shape the sentences reach them. The lab reads what each page now says and proves the pages hold none of
// the rules. Observed in headless Chrome on a real build (2026-11-18):
//  - V6 (Spring's own 400): add-snack.html writes "Sorry: Validation failed for object='snack'. Error count: 1";
//  - V7: add-snack.html writes "Sorry: name must not be blank" and nothing is added; edit-snack.html?id=90 with the price box set to
//    5000 writes "Sorry: price must be from 1 to 1000" and Kutsinta's price is unchanged;
//  - V7C (updateSnack with rules but no @Valid): the same edit writes "Saved: Kutsinta at ₱5000" and the table holds 5000
//    (the command puts it back);
//  - a search for "must not be blank" in the static folder finds nothing: no page knows a rule.

import type { DayGame } from "../../types";
import { EXV, PREVV } from "./captured-validation";
import { ADD_PAGE_BLANK_NAME, EDIT_PAGE_PRICE_TOO_HIGH } from "./validation-commands";
import { mc, mission, paste } from "./helpers";
import { ADVICE_V7B, SNACK_CHANGE_V7, UPDATE_SIG_NEW_LINE } from "./validation-snippets";

export const lesson7Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-sentence-pages",
    inline: true,
    title: "🛠️ Part 2 · Lab: your sentence on the pages",
    intro:
      "Part 1 made the app answer with your sentence. Part 2 shows it on two pages and shows that the pages hold none of the app's sentences. (Their own min, max and required boxes are copies of rules too: removing them is Lesson 9's job.) You change no page file in this lesson. A page file needs only Ctrl+Shift+R after an edit, but there is nothing to edit: that is the point.",
    missions: [
      mission(
        "The add page. Open localhost:8080/add-snack.html, press F12 → Console and run this line. It fills the form with a blank name, sends it the way a script can (the browser's own check would stop a person), reads the line under the form and removes the snack if the app wrote it:\n\n" +
          ADD_PAGE_BLANK_NAME +
          "\n\nWrite message_on_page. In Lesson 6 it was  Sorry: Validation failed for object='snack'. Error count: 1.",
        "It is now  Sorry: name must not be blank.  Nothing about the page changed: only the answer it received.",
        mc(
          "What changed between Lesson 6 and now on this page?",
          "Nothing in the page: the app's answer changed, and the page wrote what it was given",
          ["add-snack.js was edited", "The browser was updated"],
          "That is what a shared answer shape buys: the app improves and every page improves with it.",
        ),
      ),
      mission(
        "The edit page. Open localhost:8080/edit-snack.html?id=90, press F12 → Console and run this line. It sets the price box to 5000, sends the form, reads the line under the form, and checks that Kutsinta's price is unchanged (it puts it back if the app let it change):\n\n" +
          EDIT_PAGE_PRICE_TOO_HIGH +
          "\n\nWrite message_on_page and price_unchanged.",
        "It is  Sorry: price must be from 1 to 1000  and price_unchanged is true. A refused change is not saved.",
        mc(
          "Why is Kutsinta's price unchanged?",
          "@Valid refused the change before updateSnack ran, so no UPDATE was sent",
          ["The page cancelled it", "MySQL refused a price of 5000"],
          "The check happens before the method: nothing is written.",
        ),
      ),
      mission(
        "Prove the pages hold none of the rules. In VS Code press Ctrl+Shift+F, type  must not be blank  and search. Write how many results there are in the static folder (the folder with your pages). Then search  price must be  and write the results.",
        "There are none in the pages. The sentences live in Java and in none of the pages. The special's and the orders' sentences are still in the controller until Lesson 8.",
        mc(
          "What does it mean that the pages contain none of the sentences?",
          "The sentences are written in Java, not in the pages: the pages only pass the app's answer on",
          ["The pages are broken", "The sentences are in the CSS"],
          "If you change a sentence in Java, every page shows the new one without an edit.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: what each page wrote before and after the advice class, why neither page changed, and what the search for a sentence in the static folder showed.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-sentence-pages",
    title: "🧪 Part 2 · Checkpoint: the pages say what the app says",
    intro:
      "Each line runs in the console of the page itself and cleans up after itself (a snack numbered 20000 or more is removed; Kutsinta's price is put back if your app let it change). Before Part 1 the add page writes Spring's own sentence. The edit task is a different kind: your old hand-written check already refuses a price of 5000 in the same words, so it passes when you arrive and goes red only if updateSnack gets rules on its record without @Valid (the trap of the lab).",
    tasks: [
      {
        goal: "Open localhost:8080/add-snack.html, press F12 → Console, and run this line. It sends the form with a blank name and reads what the page wrote. Paste what it copies.",
        command: ADD_PAGE_BLANK_NAME,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_page", equals: true, message: "Run the line on localhost:8080/add-snack.html." },
          { path: "message_on_page", equals: "Sorry: name must not be blank", message: "The page should write exactly  Sorry: name must not be blank.  If it says Validation failed …, the advice class isn't catching the exception; if it says not valid JSON, the handler answered plain text." },
          { path: "nothing_added", equals: true, message: "A snack with a blank name was added. The app must refuse it." },
        ],
        hint: "The page writes Sorry: and the answer's message. Look at the answer in the console first: what is its message?",
        solution: ADVICE_V7B,
        example: EXV.r7AddPage,
        previousStage: PREVV.r7AddPage,
        explain: "The app's sentence, on a page that knows no rule.",
      },
      {
        goal: "Open localhost:8080/edit-snack.html?id=90, press F12 → Console, and run this line. It sets the price box to 5000, sends the form and checks Kutsinta's price. Paste what it copies.",
        command: EDIT_PAGE_PRICE_TOO_HIGH,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_edit_page", equals: true, message: "Run the line on localhost:8080/edit-snack.html?id=90." },
          { path: "message_on_page", equals: "Sorry: price must be from 1 to 1000", message: "The page should write exactly  Sorry: price must be from 1 to 1000.  If it says Saved, the change was not refused. Both are needed: @Valid on updateSnack, and the rules on SnackChange." },
          { path: "price_unchanged", equals: true, message: "Kutsinta's price changed. A refused change must leave the snack alone (the line put it back)." },
        ],
        hint: "If the page says Saved: Kutsinta at ₱5000, the change went through: updateSnack needs @Valid and SnackChange needs its rules.",
        solution: SNACK_CHANGE_V7 + "\n\n" + UPDATE_SIG_NEW_LINE,
        example: EXV.r7EditPage,
        explain: "A refused edit says why, and the table is untouched.",
      },
    ],
  },
];
