// unit3-week11 · Lesson 5, Part 2 — pages hide what a cashier cannot do; the console proves the API is the wall; accounts.html
//
// Stage L5P2: staff-bar.js (STAFF_BAR_JS_V5: a style rule that hides `.manager-only` for a cashier and `.cashier-only` for a manager, a Staff accounts link), staff.html,
// staff.js, add-snack.html, edit-snack.html and special.html carry the class `manager-only` on what a cashier cannot use, accounts.html + accounts.js. Observed on the rig
// (headless Chrome, real sessions):
//  - the bar reads "Signed in as owner (manager) Staff accounts Sign out" for a manager and "Signed in as … (cashier) Sign out" for a cashier;
//  - a cashier on staff.html sees the table (Number, Name, Price, On the menu) and Refresh, no Actions column, no Edit/Take off/Remove, no Add form; on add-snack.html,
//    edit-snack.html?id=90 and special.html the forms and buttons are hidden and a sentence says why; orders.html is complete (a cashier may change and cancel orders);
//  - from that same page's console a cashier gets 403 "Only a manager can do this" for POST /api/snacks, PUT /api/snacks/90/available, DELETE /api/special and GET /api/staff/accounts;
//    nothing is written (no row for the refused snack, the special still there);
//  - accounts.html as a manager: adding an account writes "Added: tryout1 (cashier)", the table lists the accounts, Remove (after the browser's confirm box) writes "Account tryout1 is removed.";
//  - a first run showed a cashier still seeing Edit/Take off/Remove on staff.html because staff.js had not got `actions.className = "manager-only"`: the row's buttons are inside the Actions cell.

import type { DayGame } from "../../types";
import { EXL, PREVL } from "./captured-login";
import { ACCOUNTS_PAGE_FILES, CASHIER_PAGE, MAKE_MY_CASHIER, OTHER_PAGES_MARKED, RELOAD_NOTE, RESTART_NOTE } from "./login-commands";
import { codeBlock } from "@/lib/task-text";
import { mc, mission, paste } from "./helpers";
import { ACCOUNTS_HTML, ACCOUNTS_JS, AUTH_WALL_V5, STAFF_BAR_JS_V5, STAFF_JS_ACTIONS_NEW, STAFF_JS_ACTIONS_OLD } from "./login-snippets";

/** The four edits to staff.html, for the "Stuck" solution (the lesson step explains each one in words). */
export const STAFF_HTML_EDITS = [
  "// staff.html: the Actions heading becomes",
  '<th class="manager-only">Actions</th>',
  "// staff.html: the opening tag of the sentence under the table becomes (the sentence stays)",
  '<p class="manager-only">',
  "// staff.html: this line goes just above <h2>Add a snack</h2>",
  '<div class="manager-only">',
  "// staff.html: this line goes right after the </form> that ends the Add form",
  "</div>",
].join("\n\n");

export const OTHER_PAGE_EDITS = `<!-- add-snack.html -->
<p class="cashier-only">Only a manager can add snacks.</p>
<form id="snack-form" class="manager-only">

<!-- edit-snack.html -->
<p class="cashier-only">Only a manager can change snacks.</p>
<form id="edit-form" class="manager-only">
<button type="button" id="remove" class="manager-only">Remove this snack</button>
<button type="button" id="availability" class="manager-only"></button>

<!-- special.html -->
<p class="cashier-only">Only a manager can change the special.</p>
<form id="special-form" class="manager-only">
<button type="button" id="remove-special" class="manager-only">Remove the special</button>`;

export const lesson5Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-hide-and-accounts",
    inline: true,
    title: "🛠️ Part 2 · Lab: hide what a cashier cannot do, and prove the page is not the wall",
    intro:
      "Part 1 made the app refuse a cashier. Part 2 makes the pages polite: a cashier does not see buttons that would only be refused. Then you prove from the console that hiding is only for comfort. Page files need only Ctrl+Shift+R. No .java file changes in this part.",
    missions: [
      mission(
        "The bar learns about roles. Replace staff-bar.js with this version. It adds a small style rule (a cashier does not see anything marked manager-only, and a manager does not see anything marked cashier-only), a link to the accounts page for managers, and it puts the word cashier on the page's body when the person is a cashier:\n\n" +
          codeBlock(STAFF_BAR_JS_V5) +
          "\n\nSo far only the bar's own link to the accounts page carries a class name, so a cashier does not see it. A manager does, and gets \"not found\" until the step called The accounts page makes that page. The next two steps mark the other pages.",
        "If the bar disappears, check the file for a missing bracket at the end.",
        mc(
          "How does a page know the person is a cashier?",
          "The bar asks GET /api/me and puts the word cashier on the body: the style rule then hides what is marked manager-only",
          ["The page remembers the password", "The browser tells it"],
          "The role comes from the app every time the page opens, and is never kept in the page.",
        ),
      ),
      mission(
        "Mark the staff page. In staff.html make three changes. First, add class=\"manager-only\" to the <th> that says Actions, so it reads:\n\n" +
          codeBlock('<th class="manager-only">Actions</th>') +
          "\n\nSecond, the sentence under the table that starts A snack that has been sold gets the same class on its opening <p> tag, so that tag reads:\n\n" +
          codeBlock('<p class="manager-only">') +
          "\n\nThird, wrap the Add form. Add this line just above the line <h2>Add a snack</h2>:\n\n" +
          codeBlock('<div class="manager-only">') +
          "\n\nAdd this line right after the </form> that ends the Add form:\n\n" +
          codeBlock("</div>") +
          "\n\nThen in staff.js find this line:\n\n" +
          codeBlock(STAFF_JS_ACTIONS_OLD) +
          "\n\nand add this line right under it (the spaces at its start belong to it, so copy it with the Copy button), so the row's buttons go with the Actions cell:\n\n" +
          codeBlock(STAFF_JS_ACTIONS_NEW.split("\n")[1]),
        "A row's Edit, Take off and Remove buttons sit inside the Actions cell. If a cashier still sees them, the cell does not carry manager-only: check staff.js.",
        mc(
          "Why is the class on the Actions cell, and not on each button?",
          "The buttons are inside the cell, so hiding the cell hides them all, and the heading hides with it",
          ["Buttons cannot have classes", "To make the table wider"],
          "One class on the parent, instead of one per button, is also one less thing to forget.",
        ),
      ),
      mission(
        "Mark the other three pages. Each page gets one NEW sentence line for a cashier, and some lines you already have get a class added. Keep every other attribute a line already has.\n\n" +
          "add-snack.html. ADD this new line just above the line  <form id=\"snack-form\">:\n\n" +
          '<p class="cashier-only">Only a manager can add snacks.</p>' +
          "\n\nThen CHANGE the form line so it reads:\n\n" +
          '<form id="snack-form" class="manager-only">' +
          "\n\nedit-snack.html. ADD this new line just above the line  <form id=\"edit-form\">:\n\n" +
          '<p class="cashier-only">Only a manager can change snacks.</p>' +
          "\n\nThen CHANGE these three lines (you already have each one; only class=\"manager-only\" is new, and each button keeps its words and its closing tag):\n\n" +
          codeBlock('<form id="edit-form" class="manager-only">\n<button type="button" id="remove" class="manager-only">Remove this snack</button>\n<button type="button" id="availability" class="manager-only"></button>') +
          "\n\nspecial.html. ADD this new line just above the line  <form id=\"special-form\">:\n\n" +
          '<p class="cashier-only">Only a manager can change the special.</p>' +
          "\n\nThen CHANGE these two lines:\n\n" +
          codeBlock('<form id="special-form" class="manager-only">\n<button type="button" id="remove-special" class="manager-only">Remove the special</button>'),
        "Press Ctrl+Shift+R on each page after saving. Open edit-snack.html?id=90 to see the edit page. All the lines together, to compare with yours:\n\n" +
          OTHER_PAGE_EDITS,
        mc(
          "What does the sentence marked cashier-only do?",
          "It is shown only to a cashier and tells them why the form is gone",
          ["It is shown only to managers", "It is never shown"],
          "A page that hides things without saying why makes a person wonder where the button went.",
        ),
      ),
      mission(
        "The accounts page. Make accounts.html and accounts.js in src/main/resources/static. Put this in accounts.html:\n\n" +
          codeBlock(ACCOUNTS_HTML) +
          "\n\nand this in accounts.js:\n\n" +
          codeBlock(ACCOUNTS_JS) +
          "\n\nRead accounts.js. It lists the accounts through apiGet, adds one through apiSend, and removes one after the browser's own confirm box. It reads only username and role: there is no hash in any answer for it to show.",
        "The page has a table body with the id account-rows and a form with the id account-form: the script looks for both.",
        mc(
          "Why can accounts.js never show a hash?",
          "The app never sends one: the list is a StaffInfo for every row",
          ["The script deletes it", "Browsers hide hashes"],
          "A page can only show what the app gives it. That is why Lesson 2 made two records.",
        ),
      ),
      mission(
        "As your cashier. Sign out, sign in on login.html as YOUR cashier and open staff.html, add-snack.html, edit-snack.html?id=90 and special.html in turn. Write what is missing on each one, and what the pages say.",
        "Compare each page with how it looked when you were signed in as owner, and read any new sentence the page shows.",
        mc(
          "What does a cashier still see on staff.html?",
          "The table of snacks and the Refresh button: reading is for everybody signed in",
          ["Nothing: the page is empty", "The Add form"],
          "A cashier is staff. They see what staff see, and not what only a manager may change.",
        ),
      ),
      mission(
        "The page is not the wall. Still signed in as your cashier, press F12 → Console on staff.html and run this line. It sends the add-a-snack request that the page hides, with an empty body so that nothing could be written, and tells you the status:\n\n" +
          "fetch(\"/api/snacks\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: \"{}\" }).then(r => r.status).then(copy)" +
          "\n\nWrite the status.",
        "Think about who is asking, and whether the app can tell that from the cookie alone.",
        mc(
          "The Add form is hidden. What does the app say to the request anyway?",
          "403: the app refuses by itself, whatever the page shows",
          ["201: it was added", "404"],
          "That is the point of the wall being in the app. A hidden button was never going to stop anybody who can open the console.",
        ),
      ),
      mission(
        "As owner. Sign out, sign in as owner and open localhost:8080/accounts.html. Add an account named tryout1 with the role cashier and a password you make up on the spot (not a word from a lesson, and never one you use anywhere else), read the line under the form, then press Remove on tryout1 and press OK in the box. Write the two lines the page wrote.",
        "Read the line under the form after you add and again after you remove, and look at the columns of the table.",
        mc(
          "What does the accounts table show for each person?",
          "Only a username and a role",
          ["The password", "The hash"],
          "You typed a password into a box and the table never shows it, because the app never keeps it as text.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: how the pages hide what a cashier cannot do, what a cashier saw on each page, what the console request got and why that matters, and what the accounts page shows.",
        "Write one line for each thing in the list: look at each page as the cashier first, then as the owner. Never write a password.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-pages-and-accounts",
    title: "🧪 Part 2 · Checkpoint: the pages hide, the app refuses",
    intro:
      "The first line runs on staff.html signed in as YOUR cashier (the step called \"As owner\" leaves you signed in as owner). The second and the third read files as text, so they work signed in as anyone: the second reads the accounts page and its script, the third reads the three other staff pages. None prints a password or a hash. The first sends one empty request that nothing could write.",
    tasks: [
      {
        goal: "Sign out if you are signed in as owner, sign in as your cashier, open localhost:8080/staff.html, and run this line in its console. It waits for the page, checks that the Add form and the heading above the column of row buttons (the Actions heading) are hidden, and sends the hidden Add request with an empty body to see what the app says. Paste what it copies.",
        command: CASHIER_PAGE,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in_as_cashier", equals: true, message: "Sign in as your cashier (not as owner) on login.html first, then open staff.html and run the line again." },
          { path: "on_staff_page", equals: true, message: "Run this line on localhost:8080/staff.html: the page with the table of snacks." },
          { path: "manager_parts_exist", equals: true, message: "The line did not find the Add form (id add-form) and the Actions heading on staff.html. It takes the heading above the column whose cells hold the row buttons, in the table whose rows have id snack-rows (with no rows in the table it takes the last heading). Did an edit remove the form, the heading, or the rows?" },
          { path: "add_form_hidden", equals: true, message: "A cashier still sees the Add form on staff.html. Wrap the Add a snack heading and its form in <div class=\"manager-only\"> ... </div>, save, and press Ctrl+Shift+R." },
          { path: "actions_heading_hidden", equals: true, message: "A cashier still sees the Actions heading. Add class=\"manager-only\" to that <th>. If the bar's style rule is missing, staff-bar.js is not the new version either." + RELOAD_NOTE },
          { path: "every_manager_part_hidden", equals: true, message: "A part of staff.html that only a manager uses is still shown to a cashier. Is staff-bar.js the new version, with the style rule, and did you press Ctrl+Shift+R?" },
          { path: "no_row_button_shown", equals: true, message: "A cashier still sees a button in a row. The row's Actions cell needs actions.className = \"manager-only\" in staff.js." + RELOAD_NOTE },
          { path: "table_has_rows", equals: true, message: "The staff table lost its rows. Did an edit break staff.js or staff.html?" + RELOAD_NOTE },
          { path: "app_still_refuses_403", equals: true, message: "A cashier's POST /api/snacks was not refused with a 403. The page is not the wall: the wall in AuthWall.java must refuse it." + RESTART_NOTE },
        ],
        hint: "Three places hide things from a cashier: staff.html, staff.js (the cell) and staff-bar.js (the style rule). The line finds the Actions heading by the column where the row buttons are, so that heading is the one that must carry the class. The last check is about the app, not the page.",
        solution: STAFF_BAR_JS_V5 + "\n\n" + STAFF_HTML_EDITS + "\n\n" + STAFF_JS_ACTIONS_NEW + "\n\n// ---- AuthWall.java (the last check is about the app, not the page: the wall of Part 1 must be in place) ----\n\n" + AUTH_WALL_V5 + "\n\n// ---- the line needs your practice cashier: if it was removed, make it again: signed in as owner, change YOURNAME and run this line on staff.html once, then sign in as that cashier ----\n\n" + MAKE_MY_CASHIER,
        example: EXL.r5CashierPage,
        previousStage: PREVL.r5CashierPage,
        explain: "The page hides what a cashier cannot do, and when the request is sent anyway the app still says 403.",
      },
      {
        goal: "Run this line on a page of your app. It reads accounts.html, accounts.js and staff-bar.js as text and looks for what they must have: the table and the Add form hidden from a cashier, the three script tags in a working order, and the link in the bar. Paste what it copies.",
        command: ACCOUNTS_PAGE_FILES,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "page_exists", equals: true, message: "There is no accounts.html in your static folder. Make it from the lab." },
          { path: "script_exists", equals: true, message: "There is no accounts.js in your static folder. Make it from the lab." },
          { path: "page_has_the_table_body", equals: true, message: "accounts.html has no element with id account-rows (as a real tag, not in a comment): the table body that accounts.js fills." },
          { path: "table_hidden_from_a_cashier", equals: true, message: "The table body (id account-rows) is not hidden from a cashier. It must carry class manager-only itself, or sit inside an element that does (as a real tag, not in a comment). Marking only the heading is not enough: the list of accounts would still show." },
          { path: "add_form_hidden_from_a_cashier", equals: true, message: "The Add form (id account-form) is missing, or it is not hidden from a cashier. It must carry class manager-only itself, or sit inside an element that does (as a real tag, not in a comment)." },
          { path: "page_loads_the_bar", equals: true, message: "accounts.html needs a real script tag for api.js and one for staff-bar.js (a tag in a comment does not count), with api.js first. The bar uses what api.js defines, so a bar listed before api.js fails quietly." },
          { path: "page_loads_its_own_script", equals: true, message: "accounts.html needs a real script tag for its own script, accounts.js, after the tag for api.js. Without it nothing fills the table." },
          { path: "script_never_reads_a_hash", equals: true, message: "accounts.js mentions password_hash. A page must never read or show a hash." },
          { path: "bar_links_to_the_accounts_page", equals: true, message: "The code of staff-bar.js has no link to accounts.html. A comment that names the page does not count: the bar must build the Staff accounts link (the version of this lab)." },
        ],
        hint: "The page and its script are in the lab of this part. The wrapper that hides the table and the form, and the order of the three script tags, are both in the page of the lab. The link is in the new staff-bar.js.",
        solution: "// ---- accounts.html (the manager-only wrapper holds the table and the Add form; api.js comes first among the three script tags) ----\n\n" + ACCOUNTS_HTML + "\n\n// ---- accounts.js ----\n\n" + ACCOUNTS_JS + "\n\n// ---- staff-bar.js (it makes the Staff accounts link) ----\n\n" + STAFF_BAR_JS_V5,
        example: EXL.r5Files,
        previousStage: PREVL.r5Files,
        explain: "The accounts page exists, is for managers, and never touches a hash.",
      },
      {
        goal: "Run this line on a page of your app. It reads add-snack.html, edit-snack.html and special.html as text (it sends nothing else and changes nothing) and looks at which parts you marked for managers, and which sentence you added for a cashier. Paste what it copies.",
        command: OTHER_PAGES_MARKED,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "add_snack_page_hides_the_form", equals: true, message: "add-snack.html: the form line (id snack-form) does not carry class manager-only (on its own tag, or on an element that wraps it), or the page is missing. The simplest way is the class on the form tag itself: <form id=\"snack-form\" class=\"manager-only\">." },
          { path: "add_snack_page_tells_a_cashier_why", equals: true, message: "add-snack.html has no usable sentence for a cashier. It needs an element with class cashier-only that holds a sentence, stands outside every manager-only element (inside one, nobody would ever see it) and does not wrap the form or the buttons (a manager would lose them). Add the sentence from the lab as its own element just above the form." },
          { path: "edit_snack_page_hides_the_manager_parts", equals: true, message: "edit-snack.html: the form (id edit-form) and the two buttons (id remove and id availability) must each carry class manager-only, on their own tag or on an element that wraps them. At least one of them does not (a button must also keep its words and its closing </button> tag), or the page is missing." },
          { path: "edit_snack_page_tells_a_cashier_why", equals: true, message: "edit-snack.html has no usable sentence for a cashier. It needs an element with class cashier-only that holds a sentence, stands outside every manager-only element (inside one, nobody would ever see it) and does not wrap the form or the buttons (a manager would lose them). Add the sentence from the lab as its own element just above the form." },
          { path: "special_page_hides_the_manager_parts", equals: true, message: "special.html: the form (id special-form) and the button (id remove-special) must each carry class manager-only, on their own tag or on an element that wraps them. One of them does not (a button must also keep its words and its closing </button> tag), or the page is missing." },
          { path: "special_page_tells_a_cashier_why", equals: true, message: "special.html has no usable sentence for a cashier. It needs an element with class cashier-only that holds a sentence, stands outside every manager-only element (inside one, nobody would ever see it) and does not wrap the form or the buttons (a manager would lose them). Add the sentence from the lab as its own element just above the form." },
        ],
        hint: "The three pages and the lines to change are in the step called \"Mark the other three pages\". Keep every other attribute a tag already has, and press Ctrl+Shift+R when you test on the page itself.",
        solution: OTHER_PAGE_EDITS,
        example: EXL.r5Pages,
        previousStage: PREVL.r5Pages,
        explain: "Every page a cashier can open now says what is for managers, and the app still has the last word.",
      },
    ],
  },
];
