// unit3-week11 · Lesson 6, Part 2 — the change page, and Sign out on every staff page
//
// Starts from stage L6 (the address works), ends at L6P2 (the final app): change-password.html + change-password.js, and staff-bar.js gains a
// "Change password" link. L6PA is the page built on the first version of the method (no @Valid). Observed in headless Chrome on a real build
// (2026-11-21):
//  - the page's form submits through apiSend; a wrong old word writes "Sorry: Old password is wrong" and a short new word writes
//    "Sorry: new_password must be 8 to 72 keyboard characters (no accents)" (L6PA: "Sorry: Old password is wrong" for both); a good change writes
//    "Your password is changed." and empties the boxes; the person stays signed in; the old word then answers "Sorry: Wrong username or password"
//    on login.html;
//  - the bar reads "Signed in as … (manager) Staff accounts Change password Sign out" for a manager and "… (cashier) Change password Sign out"
//    for a cashier; the seven staff pages (staff, add-snack, edit-snack, special, orders, accounts, change-password) all load staff-bar.js
//    before their own script; at L6 change-password.html does not exist and the bar has no link;
//  - the two boxes are type=password; change-password.js uses apiSend, never stores anything in the browser and never logs.

import type { DayGame } from "../../types";
import { EXH, PREVH } from "./captured-handoff";
import { CHANGE_PAGE_REFUSALS, PAGES_SIGN_OUT } from "./handoff-commands";
import { mc, mission, paste } from "../unit3-week10/helpers";
import { codeBlock } from "@/lib/task-text";
import { CHANGE_PASSWORD_HTML, CHANGE_PASSWORD_JS, CHANGE_PASSWORD_METHOD, SETUP_WORD, SQL_RESET_MANAGER, STAFF_BAR_JS_V6 } from "./login-snippets";

const PAGE_SOLUTION = ["// ---- change-password.html ----", CHANGE_PASSWORD_HTML, "// ---- change-password.js ----", CHANGE_PASSWORD_JS, "// ---- staff-bar.js ----", STAFF_BAR_JS_V6].join("\n\n");

/** The first task's check on the short new word also depends on the Java: the method must ask Spring to check the body. */
const PAGE_AND_JAVA_SOLUTION = [PAGE_SOLUTION, "// ---- LoginController.java: the method must have @Valid in front of @RequestBody, or a short new word is not refused with its own sentence ----", CHANGE_PASSWORD_METHOD].join("\n\n");

export const lesson6Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-change-page",
    inline: true,
    title: "🛠️ Part 2 · Lab: the change page and the Sign out button",
    intro:
      "Part 1 made the address. Part 2 gives people a page for it, and makes sure every staff page has Sign out. A page file needs only Ctrl+Shift+R after an edit; no restart. You start Part 2 signed in as the test account checkchange (the cashier of Part 1: if the app was restarted since, sign in as checkchange again at localhost:8080/login.html with check-practice-1). The tries use made-up words. Only the step that changes your manager's word uses your own real word, and the later steps that sign in as the manager use that new word again at the sign-in page. You never write it anywhere.",
    missions: [
      mission(
        "Make the page. In src/main/resources/static make a file named change-password.html with this text:\n\n" +
          codeBlock(CHANGE_PASSWORD_HTML) +
          "\n\nThe two boxes are type=\"password\": the browser shows dots instead of the letters.",
        "The file must sit in the same folder as staff.html. If localhost:8080/change-password.html says 404, it is in the wrong folder or has the wrong name.",
        mc(
          "Why do the two boxes have type=\"password\"?",
          "So the letters show as dots: someone looking over a shoulder does not read the word",
          ["So the app hashes the word", "So the word is saved in the browser"],
          "The page only shows dots. The hashing happens in the app, never in the page.",
        ),
      ),
      mission(
        "Make its script. In the same folder make change-password.js with this text:\n\n" +
          codeBlock(CHANGE_PASSWORD_JS) +
          "\n\nRead it. It sends the two words with the helper from Week 9, writes a sentence when it works, and writes  Sorry:  and the app's own sentence when it does not.",
        "A page that does nothing when you press the button usually has a typo in the script's name in the page, or in an id. Press F12 and read the red line in the Console.",
        mc(
          "Where does the sentence after  Sorry:  come from?",
          "From the app: api.js hands the page the message of the answer, so the page repeats no rule",
          ["From change-password.js, which knows the rules", "From MySQL"],
          "The same helper has carried every refusal since Week 9. The page needs no change when a rule changes.",
        ),
      ),
      mission(
        "Give the bar a link. Replace the whole text of staff-bar.js with this (the only change from Lesson 5 is the Change password link):\n\n" +
          codeBlock(STAFF_BAR_JS_V6) +
          "\n\nPress Ctrl+Shift+R on staff.html and look at the bar. You are signed in as checkchange, a cashier.",
        "As checkchange the bar reads  Signed in as checkchange (cashier) Change password Sign out.  A manager's bar also has a Staff accounts link, between the name and Change password: a cashier does not see it, because of the manager-only class.",
        mc(
          "Why does a change to staff-bar.js change every staff page at once?",
          "Every staff page loads the same script, so one file draws the bar everywhere",
          ["Spring copies the file into each page", "The browser guesses"],
          "Write a part once and load it everywhere: the same idea as api.js.",
        ),
      ),
      mission(
        "Try it with wrong words, still signed in as checkchange (the bar says so). Open localhost:8080/change-password.html. Type a made-up wrong old word, and a new word of two letters. Press the button and write the line under the form. Then type another wrong old word and a new word of ten letters, and write that line.",
        "The first says  Sorry: new_password must be 8 to 72 keyboard characters (no accents).  The second says  Sorry: Old password is wrong.  Nothing changed either time: the words were made up, and the app refused them.",
        mc(
          "Why does the first wrong try blame the new word and the second the old word?",
          "The app checks the rules first (the new word is too short), and only then the old word",
          ["The page checks the new word", "The app picks one at random"],
          "The same order as in Part 1: validation, then the method's own checks.",
        ),
      ),
      mission(
        "Change your own word. Press Sign out in the bar, then sign in as the manager at login.html with your current word, and check that the bar reads  Signed in as … (manager)  with a Staff accounts link. Open localhost:8080/change-password.html. On the change page type your current word, and then a new word that only you know (8 to 72 keyboard characters; no accents, no emoji). Write nothing about the new word. The page should write  Your password is changed.",
        "Choose a word you can remember. The app cannot show it to you (it keeps only a stored value, never the word), but the person who runs the database can set a new one: the step called  Only if you ever forget this word  shows how.",
        mc(
          "After you changed the word, you were still signed in on the page. Why?",
          "The session remembers who you are, not your word: it only ends when you sign out, when it is idle for too long, or when the app restarts",
          ["The page kept the old word", "The change did not work"],
          "The word is checked when you sign in. Once the session knows you, it does not ask again.",
        ),
      ),
      mission(
        "Only if you ever forget this word (in this lesson or a later one): set a new one yourself. Whoever can write the staff table can reset any account: that is why the MySQL login matters. In SQLTools, on your ledger connection (the one that opens your school database), run this one statement:\n\n" +
          SQL_RESET_MANAGER +
          "\n\nThen press Sign out if the bar shows a name, sign in at login.html as owner with the word " + SETUP_WORD + ", and on the change page choose a new word of your own at once. That stored value is published in this course: until you change the word, anyone who can reach your app can sign in as owner. Then carry on where you were. If you did not forget it, skip this step.",
        "The statement changes one row only: the manager's. It works whatever word the row held before. After the change the published word is refused.",
      ),
      mission(
        "Try the old word. Press Sign out, and try to sign in with the OLD word. Write what login.html says. Then sign in with the new word. From now on the practice word practice-only-1 no longer opens your manager account, so a console line of Lesson 1 or 2 that sends it will say so: that is right, and you do not run those lines again.",
        "The old word is refused with  Sorry: Wrong username or password.  The new one works.",
      ),
      mission(
        "Sign out everywhere it belongs. Open each of these pages signed in, and look for the Sign out button in the bar: staff.html, add-snack.html, edit-snack.html?id=90, special.html, orders.html, accounts.html, change-password.html. Press Sign out on the last one. Write which page you landed on. Then open staff.html again and write what happens. Then sign in as the manager again with your new word, for the rest of this lesson (the bar then reads  Signed in as … (manager)  with the Staff accounts link, and every page you open is a manager's).",
        "You land on login.html. Opening staff.html again sends you back to login.html: the page asks the app who you are, and the app says nobody.",
        mc(
          "After Sign out, a staff page is still open in another tab. Can the person still do staff work with it?",
          "No: every request that writes or needs a sign-in is answered with 401 (the public reads, like the menu, still answer 200), and api.js sends the person to the sign-in page",
          ["Yes, the page is still signed in", "Yes, but only the requests that read"],
          "The page is not the wall. The app is: a page left on the screen can only ask, and the app only does staff work for a person with a session.",
        ),
      ),
      mission(
        "Run the page check. Open localhost:8080/staff.html, press F12 → Console and run this line. It reads the seven page files and two scripts as text, and says which page has no bar. Write what  pages_without_the_bar  says:\n\n" +
          PAGES_SIGN_OUT,
        "pages_without_the_bar should say none. If it names a page, open that page's file: it needs the line that loads staff-bar.js, before its own script.",
        mc(
          "Why does every staff page need the line that loads staff-bar.js?",
          "That script draws the bar: a page without the line has no name and no Sign out button",
          ["Spring adds the bar to every page", "The browser draws it by itself"],
          "Each page file lists the scripts it uses. A page that leaves one out does not get what it does.",
        ),
      ),
      mission(
        "A cashier changes a word too. Press Sign out in the bar. Sign in as checkchange (the made-up word check-practice-1). Look at the bar: write what it shows and does not show. Stay signed in as checkchange: the checkpoint below runs on this account, and you remove it when the checkpoint is done.",
        "A cashier sees  Change password  and  Sign out,  and does not see  Staff accounts.  The words are for the person, not the role.",
        mc(
          "Why must the cashier's bar show Change password?",
          "Every staff member owns a word: the address allows a cashier, and the bar is how they reach it",
          ["Only managers have words", "Cashiers share one word"],
          "The page and the wall have to agree: the wall lets a cashier in, so the bar shows the way.",
        ),
      ),
      mission(
        "Compare. After Part 2 you have three files like these (blank lines do not matter):\n\n" + PAGE_SOLUTION,
        "Common differences: an id that does not match (the script cannot find a box); the script tag missing from the page; staff-bar.js not replaced (no link).",
      ),
      paste(
        "Add Part 2 to notes.md: what the page sends and who writes the sentence under the form, what happened when you tried the old word after a change, and what the bar shows a cashier. Do not write any word.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-change-page",
    title: "🧪 Part 2 · Checkpoint: the page and the bar",
    intro:
      "The first line runs on the change page, while you are signed in as checkchange (word check-practice-1), never as your manager. It types made-up WRONG words into the two boxes, presses the button, reads what the page wrote and empties the boxes again. A wrong old word is refused, so no word changes. If your app accepted one, the line stops and tells you that checkchange's word is now check-practice-2. The second line reads the page files as text. When both tasks pass, do the lab called Tidy up after the change page: it removes checkchange, which was only for this lesson.",
    tasks: [
      {
        goal: "Open localhost:8080/change-password.html signed in as checkchange, press F12 → Console, and run this line. Paste what it copies.",
        command: CHANGE_PAGE_REFUSALS,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in_as_checkchange", equals: true, message: "Sign in as checkchange (word check-practice-1) on login.html first, then come back to this page and run the line again. The line only ever runs as that test account. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
          { path: "on_page", equals: true, message: "There is no form with id password-form, or no box with id old-password or new-password, or no line with id result. Run the line on localhost:8080/change-password.html, and check the ids in the page." },
          { path: "page_answered", equals: true, message: "The page did not write an answer under the form, so its script may not be loaded: reload change-password.html, check that the page loads change-password.js (and that the script's name in the page matches the file), and run the line again." },
          { path: "nothing_left_behind", equals: true, message: "Your app accepted a wrong old word, so the sign-in word of checkchange is now check-practice-2. Sign in as checkchange with it, change it back to check-practice-1 on this page, then put the old-word check back in changePassword (the if that compares the old word with the stored hash and throws FORBIDDEN) and restart." },
          { path: "boxes_hide_the_letters", equals: true, message: "Both boxes should be type=\"password\", so the letters show as dots." },
          { path: "shows_the_apps_sentences", equals: true, message: "A wrong old word should write  Sorry: Old password is wrong,  and a short new word  Sorry: new_password must be 8 to 72 keyboard characters. If the second says the old word is wrong, @Valid is missing from changePassword. Both come from the app, not from the page." },
          { path: "bar_has_sign_out", equals: true, message: "The page has no Sign out button in the bar. Does it load staff-bar.js, and before its own script?" },
          { path: "bar_links_to_change_page", equals: true, message: "The bar has no link to change-password.html. Replace staff-bar.js with the version of this part." },
        ],
        hint: "wrong_old_on_page and short_new_on_page show what the page wrote for each try. Both start with Sorry: and carry the app's own sentence.",
        solution: PAGE_AND_JAVA_SOLUTION,
        example: EXH.r6ChangePage,
        previousStage: PREVH.r6ChangePage,
        explain: "The page passed on the app's own sentences, and the bar links to it. Nothing was changed.",
      },
      {
        goal: "Open localhost:8080/staff.html, press F12 → Console, and run this line. It reads the seven staff pages and the scripts as text. Paste what it copies.",
        command: PAGES_SIGN_OUT,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "change_page_exists", equals: true, message: "change-password.html does not exist in the static folder." },
          { path: "pages_without_the_bar", equals: "none", message: "A staff page does not load staff-bar.js before its own script. The answer names it." },
          { path: "bar_signs_out", equals: true, message: "staff-bar.js should have a Sign out button that sends POST /api/logout." },
          { path: "bar_links_to_change_page", equals: true, message: "staff-bar.js should link to change-password.html." },
          { path: "change_script_uses_the_helper", equals: true, message: "change-password.js should send the words with apiSend, to /api/me/password." },
          { path: "change_script_never_stores_a_word", equals: true, message: "change-password.js must never use localStorage, sessionStorage or console.log: a word kept in the browser or printed in the console is a leak." },
        ],
        hint: "Seven pages should load the bar: staff, add-snack, edit-snack, special, orders, accounts and change-password.",
        solution: PAGE_SOLUTION,
        example: EXH.r6SignOutPages,
        previousStage: PREVH.r6SignOutPages,
        explain: "Every staff page has the bar, the bar signs you out and links to the change page, and the script keeps no word.",
      },
    ],
  },
  {
    kind: "quest",
    id: "tidy-after-change-page",
    inline: true,
    title: "🧹 Part 2 · Tidy up after the change page",
    intro:
      "checkchange was only for this lesson, so its made-up word must not stay in your table. Remove it, and then your manager account is the one you are signed in as.",
    missions: [
      mission(
        "Press Sign out in the bar. Sign in on login.html as the manager, with your own word (forgot it? see the step called  Only if you ever forget this word  in the Part 2 lab above).",
        "The bar says Signed in as, then your manager name, then (manager).",
      ),
      mission(
        "Open accounts.html and remove checkchange: press its Remove button and confirm. Leave every other account alone.",
        "The accounts list no longer shows checkchange when it is gone. If the Remove button does nothing, press Ctrl+Shift+R and try again.",
      ),
    ],
  },
];
