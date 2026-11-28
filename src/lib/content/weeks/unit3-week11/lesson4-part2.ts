// unit3-week11 · Lesson 4, Part 2 — the bar on the add, edit, special and orders pages; what a signed-out person gets; earlier checkpoints still pass signed in
//
// Stage L4P2: staff-bar.js on add-snack.html, edit-snack.html, special.html and orders.html (one script tag each; ADD_SNACK_HTML_V4 … ORDERS_HTML_V4). Observed on the rig
// (headless Chrome, real session, final build):
//  - signed out, a staff page that loads the bar goes to login.html?next=<the page>; signed in again lands back on it;
//  - signed in as a manager the earlier lines of Weeks 8 to 10 answer exactly as they did before the wall (the 46-request battery is identical, and 15 console lines
//    were run, five per week); Week 10's ADD_SENTENCES and SPECIAL_AND_SORT are two of them;
//  - SIGNED OUT those lines do not stay clean: ADD_SENTENCES writes "status 401: {…}" into every field (the wall answered, not the old rule): they belong to a signed-in person.

import type { DayGame } from "../../types";
import { EXL, PREVL } from "./captured-login";
import { ADD_PAGE_BAR, PAGES_HAVE_BAR, RELOAD_NOTE, SIGN_IN_REFUSED_NOTE } from "./login-commands";
import { ADD_SENTENCES, SPECIAL_AND_SORT } from "../unit3-week10/validation-commands";
import { mc, mission, paste } from "./helpers";
import { ADD_SNACK_HTML_V4, EDIT_SNACK_HTML_V4, ORDERS_HTML_V4, SPECIAL_HTML_V4 } from "./login-snippets";

const ADD_SCRIPT_LINES = `  <script src="api.js"></script>
  <script src="staff-bar.js"></script>
  <script src="add-snack.js"></script>`;

export const lesson4Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-bar-on-staff-pages",
    inline: true,
    title: "🛠️ Part 2 · Lab: the bar on every staff page, and the old checkpoints",
    intro:
      "Part 1 put the rule table in the wall. Part 2 puts the sign-in bar on the other four staff pages, sees what a signed-out person gets there, and proves that everything you built in Weeks 8 to 10 still works when you are signed in. Page files need only Ctrl+Shift+R. No .java file changes in this part.",
    missions: [
      mission(
        "Four pages, one line each. In add-snack.html, edit-snack.html, special.html and orders.html add the script tag for staff-bar.js between api.js and the page's own script. For add-snack.html the three tags read like this:\n\n" +
          ADD_SCRIPT_LINES +
          "\n\nDo the same for edit-snack.html (own script edit-snack.js), special.html (special.js) and orders.html (orders.js).",
        "Open each page after saving (if a page sends you to the sign-in page, sign in as owner and you come back to it). A bar at the top that says Signed in as and your name means it worked.",
      ),
      mission(
        "Do NOT add the bar to the pages customers use: the menu, the order page and the home page (menu.html, order.html and index.html). Leave those three files as they are: the checkpoint reads them too.",
        "Ask who opens the page: staff, or anybody?",
        mc(
          "Which pages get staff-bar.js?",
          "Only the staff pages: the ones that add, edit, change the special or run the orders board",
          ["Every page of the site", "Only the home page"],
          "A page for strangers that loaded the bar would send every stranger to the sign-in page.",
        ),
      ),
      mission(
        "One more page is left alone on purpose: ledger.html. It lists every sale, and the sales list it reads stays open in this lesson's table, so it works as it did in Week 8. In the course's version ledger.js calls fetch itself and the page does not load api.js (which the bar needs); if you moved ledger.js onto api.js in Week 10, the page loads it. Either way, leave ledger.html exactly as it is.",
        "Nothing to change on ledger.html: leave the file as it is.",
      ),
      mission(
        "Signed out. On a staff page, signed in as owner, click Sign out in the bar: it takes you to login.html. Then open localhost:8080/add-snack.html. Write the address you land on, then sign in as owner again and write where you land.",
        "Read the whole address in the address bar, to the very end, on login.html.",
        mc(
          "What happens to a person who is not signed in and opens a staff page?",
          "The bar asks who they are, gets a 401, and api.js sends them to login.html?next=…: after signing in they are back on the page they asked for",
          ["They see the page but it does not work", "They see a blank page"],
          "The page is not the wall: the wall is still the app. The page only behaves well in front of it.",
        ),
      ),
      mission(
        "Signed in, the old checkpoints. Sign in as owner and open localhost:8080/add-snack.html. Open the console and run this line from Week 10. It tries five bad snacks and removes anything it makes:\n\n" +
          ADD_SENTENCES +
          "\n\nWrite whether cleaned_up is true and whether the sentences are the ones you saw in Week 10.",
        "Compare the sentences the line printed with the ones Week 10 gave you for the same five bad snacks.",
        mc(
          "Did the wall change a sentence a signed-in person gets?",
          "No: signed in, every answer is the one from before the wall",
          ["Yes: every sentence now starts with Sign in", "Yes: the keys changed"],
          "That was the aim: a new refusal for strangers, and not one earlier answer changed for staff.",
        ),
      ),
      mission(
        "Another one. Open localhost:8080/special.html while signed in and run this line from Week 10. It puts the special's price back at the end:\n\n" +
          SPECIAL_AND_SORT +
          "\n\nWrite special_put_back and sort_name_status.",
        "If it says has_special false, there is no special to change: the special page only changes the price of a special that exists. Skip this step, or add a special with the pair of INSERTs from Week 9, Day 5, Part 1 (the lab called \"Part 1 · Lab: change and remove today's special\"), and run the line again.",
        mc(
          "What do you expect special_put_back to say?",
          "true: the line puts the price back and the answers are those of Week 10",
          ["false, because of the wall", "It cannot run signed in"],
          "Signed in as staff you pass the wall, and the controller's own rules answer as before.",
        ),
      ),
      mission(
        "A thought question. A friend who is NOT signed in runs the Week 10 line that tries five bad snacks, and every field of the answer says  status 401  and then a bit of JSON. She says the old rules are broken.",
        "Who answered her requests: the wall or the old rules?",
        mc(
          "Why do those earlier lines not stay clean when nobody is signed in?",
          "The wall answers first with 401 Sign in first, so the sentence of the old rule never appears: the lines belong to a signed-in person",
          ["The old rules were deleted", "The lines were wrong all along"],
          "That is why the lines of this week ask who you are first, and tell you to sign in when nobody is.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: the four pages that got the bar, what a signed-out person gets on them, and which two Week 10 lines you ran signed in and what they showed.",
        "Write one line for each thing in the list: look at what the page showed you signed out, and at what each Week 10 line printed.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-bar-on-every-staff-page",
    title: "🧪 Part 2 · Checkpoint: the bar is on the staff pages",
    intro:
      "The first line reads the four page files as text, and the three pages for customers too. The second runs on add-snack.html and needs you signed in. Neither signs you out, and neither prints a cookie, a password or a hash.",
    tasks: [
      {
        goal: "Run this line on a page of your app. It reads add-snack.html, edit-snack.html, special.html and orders.html as text and checks that each one has real script tags for api.js, staff-bar.js and its own script, with api.js before the other two. It also reads index.html, menu.html and order.html, the pages for customers, and checks that none of them loads staff-bar.js. Paste what it copies.",
        command: PAGES_HAVE_BAR,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "add_snack_loads_the_bar", equals: true, message: "add-snack.html must have script tags for api.js, staff-bar.js and add-snack.js, all three as real tags (a tag inside a comment or inside the text of a script does not count), with the api.js tag before the other two: the bar needs the helpers api.js defines. The lab puts the staff-bar.js tag between the api.js tag and the add-snack.js tag, and the page's own script tag stays." },
          { path: "edit_snack_loads_the_bar", equals: true, message: "edit-snack.html must have script tags for api.js, staff-bar.js and edit-snack.js, all three as real tags (a tag inside a comment or inside the text of a script does not count), with the api.js tag before the other two: the bar needs the helpers api.js defines. The lab puts the staff-bar.js tag between the api.js tag and the edit-snack.js tag, and the page's own script tag stays." },
          { path: "special_loads_the_bar", equals: true, message: "special.html must have script tags for api.js, staff-bar.js and special.js, all three as real tags (a tag inside a comment or inside the text of a script does not count), with the api.js tag before the other two: the bar needs the helpers api.js defines. The lab puts the staff-bar.js tag between the api.js tag and the special.js tag, and the page's own script tag stays." },
          { path: "orders_loads_the_bar", equals: true, message: "orders.html must have script tags for api.js, staff-bar.js and orders.js, all three as real tags (a tag inside a comment or inside the text of a script does not count), with the api.js tag before the other two: the bar needs the helpers api.js defines. The lab puts the staff-bar.js tag between the api.js tag and the orders.js tag, and the page's own script tag stays." },
          { path: "home_page_has_no_bar", equals: true, message: "index.html, the home page for customers, loads staff-bar.js. Take that script tag out: the bar asks who is signed in, a customer is nobody, so every visitor would be sent to the sign-in page and nobody could order. The bar belongs only on staff pages." },
          { path: "menu_page_has_no_bar", equals: true, message: "menu.html, the menu page for customers, loads staff-bar.js. Take that script tag out: the bar asks who is signed in, a customer is nobody, so every visitor would be sent to the sign-in page and nobody could order. The bar belongs only on staff pages." },
          { path: "order_page_has_no_bar", equals: true, message: "order.html, the page where customers order, loads staff-bar.js. Take that script tag out: the bar asks who is signed in, a customer is nobody, so every visitor would be sent to the sign-in page and nobody could order. The bar belongs only on staff pages." },
        ],
        hint: "One new line per staff page: the staff-bar.js tag, after the api.js tag (the lab puts it just before the page's own script tag). The three pages for customers get no such line: if one has it, remove it.",
        solution: "// ---- add-snack.html ----\n\n" + ADD_SNACK_HTML_V4 + "\n\n// ---- edit-snack.html ----\n\n" + EDIT_SNACK_HTML_V4 + "\n\n// ---- special.html ----\n\n" + SPECIAL_HTML_V4 + "\n\n// ---- orders.html ----\n\n" + ORDERS_HTML_V4 + "\n\n// ---- index.html, menu.html and order.html (the pages for customers) ----\n\nNo <script src=\"staff-bar.js\"></script> tag in any of them. If one has it, delete that line and leave the rest of the file as it is.",
        example: EXL.r4Bars,
        previousStage: PREVL.r4Bars,
        explain: "Every staff page now asks who you are and lets you sign out.",
      },
      {
        goal: "Sign in, open localhost:8080/add-snack.html, and run this line in its console. It waits for the page to load and reads the bar. Paste what it copies.",
        command: ADD_PAGE_BAR,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in", equals: true, message: "Sign in on localhost:8080/login.html first, then open add-snack.html and run the line again." + SIGN_IN_REFUSED_NOTE },
          { path: "on_add_page", equals: true, message: "Run this line on localhost:8080/add-snack.html: the page with the form for a new snack." },
          { path: "bar_found", equals: true, message: "add-snack.html shows no sign-in bar. Is the script tag for staff-bar.js on the page, after api.js, and did you press Ctrl+Shift+R?" },
          { path: "bar_says_who", equals: true, message: "The bar should start with Signed in as and then your username." + RELOAD_NOTE },
          { path: "has_sign_out_button", equals: true, message: "The bar should have a button whose text is Sign out." + RELOAD_NOTE },
        ],
        hint: "If bar_found is false the page did not run staff-bar.js: check the script tag and press Ctrl+Shift+R.",
        solution: ADD_SCRIPT_LINES,
        example: EXL.r4AddBar,
        previousStage: PREVL.r4AddBar,
        explain: "The add page knows who you are, like the staff page does.",
      },
    ],
  },
];
