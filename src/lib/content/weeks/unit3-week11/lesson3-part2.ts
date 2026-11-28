// unit3-week11 · Lesson 3, Part 2 — pages that send you to sign in and bring you back; who is signed in + Sign out
//
// Stage L3P2: api.js (API_JS_V3: a 401 from any page but login.html sends the person to login.html?next=<where they were>), staff-bar.js (STAFF_BAR_JS_V3),
// staff.html loads the bar, login.js reads `next` (LOGIN_JS_V3, only a plain page of this site). The source checkpoint RUNS the two files on stand-in
// `location`/`window`/`document`/`fetch`/`apiSend` (login-commands.ts SIGN_IN_PAGES_SOURCE); wrong versions captured: the redirect block below the throw, login.js that ignores next, api.js with no next / an empty next / another key name /
// only the search / a full address in next, and an api.js that also redirects on a 403. The line answers within a few seconds even if api.js never settles a promise.
// Observed on the rig (headless Chrome, real session):
//  - signed out, staff.html -> login.html?next=%2Fstaff.html; a wrong word on login.html: "Sorry: Wrong username or password" and NO redirect loop (api.js leaves login.html alone);
//  - a right word with ?next=%2Forders.html lands on orders.html; with no next it lands on staff.html;
//  - after a restart staff.html sends the person back to login.html;
//  - the bar reads "Signed in as owner (manager)" and has a Sign out button; Sign out -> POST /api/logout (204) -> login.html.

import type { DayGame } from "../../types";
import { EXL, PREVL } from "./captured-login";
import { RELOAD_NOTE, SIGN_IN_PAGES_SOURCE, SIGN_IN_REFUSED_NOTE, STAFF_BAR } from "./login-commands";
import { mc, mission, paste } from "./helpers";
import { codeBlock } from "@/lib/task-text";
import { API_JS_V3, LOGIN_JS_V3, STAFF_BAR_JS_V3 } from "./login-snippets";

/** The three lines Part 2 adds to api.js (inside readAnswer, before the line that checks response.ok). week11.test.ts proves API_JS_V3 contains it. */
export const API_401_BLOCK = `    if (response.status === 401 && !location.pathname.endsWith("login.html")) {
      location.href = "login.html?next=" + encodeURIComponent(location.pathname + location.search);
    }`;

const READ_ANSWER_V3 = `function readAnswer(response) {
  if (response.status === 204) {
    return null;
  }
  return response.json().then(data => {
${API_401_BLOCK}
    if (!response.ok) {
      throw new Error(data.message);
    }
    return data;
  });
}`;

const STAFF_SCRIPT_LINES = `  <script src="api.js"></script>
  <script src="staff-bar.js"></script>
  <script src="staff.js"></script>`;

export const lesson3Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-sign-in-redirect",
    inline: true,
    title: "🛠️ Part 2 · Lab: send people to sign in, and bring them back",
    intro:
      "Part 1 made the wall. Part 2 makes the staff page behave well in front of it: a person who is not signed in is sent to login.html and brought back afterwards, and a person who is signed in sees who they are and can sign out. Page files need only Ctrl+Shift+R after an edit. The page is not the wall: it only decides what to show. The wall is still the app.",
    missions: [
      mission(
        "api.js learns about 401. Open api.js (in src/main/resources/static). Keep everything you already have: your own helpers stay. Find the function readAnswer. Inside it, find the line  if (!response.ok) {  and add these three lines just above it (the line above is  return response.json().then(data => {  and it stays):\n\n" +
          API_401_BLOCK +
          "\n\nSave. The block says: when any answer is a 401 and the page is not login.html, send the browser to login.html and remember where it was. location.pathname is the page you are on: its path, which starts with a slash, like /staff.html, and that whole path (never a bare page name such as staff.html) is what goes after next=. encodeURIComponent makes it safe to put in an address.",
        "If every page of yours stopped working, check that the new lines are inside readAnswer, between  return response.json().then(data => {  and  if (!response.ok) {,  and that every brace is closed. To compare, readAnswer should now read:\n\n" +
          READ_ANSWER_V3 +
          "\n\nThe rest of api.js (request, apiGet, apiSend and any helper of your own) does not change. For the whole file as the course has it, see the solution of the checkpoint below.",
        mc(
          "Why does the block skip login.html?",
          "A wrong word on the sign-in page is a 401 too: sending the person to the page they are already on would loop forever",
          ["login.html has no scripts", "Because 401 never happens there"],
          "Observed on a real build: a wrong word on login.html shows Sorry: and stays put.",
        ),
      ),
      mission(
        "The bar. Make staff-bar.js next to api.js with this code. It asks GET /api/me, writes who you are at the top of the page, and adds a Sign out button:\n\n" +
          codeBlock(STAFF_BAR_JS_V3) +
          "\n\nRead it. It uses the same apiGet and apiSend as every page. If nobody is signed in, apiGet gets a 401 and api.js starts sending the person to the sign-in page; the script goes on to its catch, so the bar may show a Sorry line for a moment while the browser leaves.",
        "A page uses it by listing staff-bar.js after api.js and before its own script.",
        mc(
          "Why does the bar ask the app who you are, instead of remembering it in the page?",
          "Only the app knows: a page that remembered a name could show a person who is no longer signed in",
          ["Pages cannot remember anything", "To make the page slower"],
          "The bar shows the truth of the moment, every time the page opens.",
        ),
      ),
      mission(
        "Put the bar on staff.html. At the bottom of staff.html your script tags should read like this (add the middle line):\n\n" +
          STAFF_SCRIPT_LINES +
          "\n\nSave and press Ctrl+Shift+R. The restarts of Part 1 signed you out, and the new block in api.js now knows what to do about that: the page sends you to login.html, and the address there ends with ?next=%2Fstaff.html. Sign in as owner. This login.js is still the old one, so it takes you to staff.html, and the bar is at the top: Signed in as owner (manager) and a Sign out button. (If you were still signed in, the page simply opens with the bar.)",
        "The order matters: api.js defines the helpers that the bar and staff.js use.",
        mc(
          "Why must staff-bar.js come after api.js?",
          "Scripts run in the order of their tags: the bar needs apiGet and apiSend, which api.js defines",
          ["Alphabetical order", "It makes no difference"],
          "The same rule as in Week 10: api.js goes first.",
        ),
      ),
      mission(
        "Come back where you were. After a good sign-in, login.js should go to the page the person was sent from (the part after next= in the address), but only if that is a plain page of this site. Anything else goes to staff.html.",
        "The page the person was sent from is in the address after ?next=, and login.js reads it from location.search.",
      ),
      mission(
        "The rule for next. Replace login.js with this version:\n\n" +
          codeBlock(LOGIN_JS_V3) +
          "\n\nRead nextPage(). It trusts next only if it is a page of this site, and that is a short list: a slash, then a page name (lowercase letters, digits and dashes), then .html, and at most a simple query after it, like /orders.html. Anything else is sent to staff.html: an address with a site name in it, a script address, an empty value, or any other way of writing an address. The first line of the handler, event.preventDefault(), is still there: keep it in any version you write yourself. Save. You are signed in and staying on staff.html, so nothing changes on the page yet: the next sign-in uses it.",
        "If sign-in always lands on staff.html, check that the function reads location.search and that the address really has ?next= in it.",
        mc(
          "Why does nextPage() check what next looks like before going there?",
          "An address anybody can type in a link must not be able to send a person to another site after they sign in",
          ["Because next is always empty", "To make the page shorter"],
          "A page that trusts any address in next could be used to send people somewhere else. A plain page name is safe.",
        ),
      ),
      mission(
        "Do not try to list the bad addresses: there are too many ways to write them, and a list always misses one. Say what is allowed, and send everything else to the staff page.",
        "Ask what is allowed, not what is forbidden: the allowed list is short.",
      ),
      mission(
        "Comparing origins is also correct: make a URL from next and the page's address with new URL(...), and go there only when its origin (scheme, site name and port, all three) equals the page's own origin.",
        "The short list in nextPage(), from the step called \"The rule for next\", is the simplest way to be safe; this is the other correct way.",
      ),
      mission(
        "What the checkpoint will try: it asks only that a sign-in never sends the browser to another site or to an address that runs script, whatever next holds.",
        "Either rule is enough. The check only asks that a bad next never leads to another site or to an address that runs script: sending the person to staff.html, or leaving them on a page of this site, are both fine.",
      ),
      mission(
        "Try the whole trip. On staff.html, signed in as owner, click Sign out in the bar: it takes you to login.html. Then open localhost:8080/staff.html. Write the address you land on. Sign in as owner again and write where you land.",
        "Read the whole address in the address bar, to the very end.",
        mc(
          "You signed out, then opened localhost:8080/staff.html. What does the address you land on look like?",
          "login.html?next=%2Fstaff.html: the page you wanted is kept in the address",
          ["staff.html", "login.html with nothing after it"],
          "%2F is how a slash is written inside an address. After signing in, the page takes you back to /staff.html.",
        ),
      ),
      mission(
        "A restart again. You are signed in on staff.html. Stop the app and run it again, then press Refresh on the staff page (or reload it). Write what happens. You are signed out now, so sign in as owner again before the checkpoint: you come back to staff.html.",
        "Think about what the browser still has and what the app still has.",
        mc(
          "Why does the page send you to login.html after a restart?",
          "The app forgot the session, so the request got a 401, and api.js sent you to sign in",
          ["The page was deleted", "Your password changed"],
          "A 401 anywhere, from any page that uses api.js, ends in the sign-in page.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: what api.js does with a 401, what the bar asks and why, how login.js knows where to go back to, and why the page is not the wall.",
        "Write one line for each thing in the list. Reread api.js, staff-bar.js and login.js: each of them answers one item.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-bar-and-redirect",
    title: "🧪 Part 2 · Checkpoint: the bar and the way back",
    intro:
      "Sign in as owner on localhost:8080/login.html first. The first line runs on staff.html and reads the page. The second reads your api.js and your login.js and runs each in a pretend page of its own: it never sends you anywhere and never signs you out. Neither line prints a cookie, a password or a hash.",
    tasks: [
      {
        goal: "Sign in, open localhost:8080/staff.html, press F12 → Console, and run this line. It waits for the page to load, then reads the bar and the table. Paste what it copies.",
        command: STAFF_BAR,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in", equals: true, message: "Sign in on localhost:8080/login.html first, then open staff.html and run the line again." + SIGN_IN_REFUSED_NOTE },
          { path: "on_staff_page", equals: true, message: "Run this line on localhost:8080/staff.html: the page with the table of snacks." },
          { path: "bar_found", equals: true, message: "staff.html has no sign-in bar. Is the script tag for staff-bar.js there, after api.js and before staff.js, and does staff-bar.js make an element with id staff-bar?" + RELOAD_NOTE },
          { path: "bar_says_who", equals: true, message: "The bar should start with Signed in as and then your username." + RELOAD_NOTE },
          { path: "has_sign_out_button", equals: true, message: "The bar should have a button whose text is Sign out." + RELOAD_NOTE },
          { path: "table_has_rows", equals: true, message: "The staff table lost its rows. Did the new script tags break staff.js?" + RELOAD_NOTE },
        ],
        hint: "If bar_found is false, the page never ran staff-bar.js: check the script tag and the file name, and press Ctrl+Shift+R.",
        solution: STAFF_BAR_JS_V3 + "\n\n" + STAFF_SCRIPT_LINES,
        example: EXL.r3Bar,
        previousStage: PREVL.r3Bar,
        explain: "The page now asks the app who you are, and shows it with a way to sign out.",
      },
      {
        goal: "Run this line on a page of your app. It reads your api.js and your login.js (the only two requests it sends) and runs each one in a pretend page of its own, with a pretend address and pretend answers from the app (a refusal because nobody is signed in, a refusal of another kind, a good answer and a few more, and a good sign-in, with many odd kinds of address in next), and notes where each would send the browser, and whether your login.js stops the browser from sending the form itself. It never sends you anywhere, changes nothing on your page, sends nothing else to your app, and keeps you signed in. Paste what it copies.",
        command: SIGN_IN_PAGES_SOURCE,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "api_js_runs", equals: true, message: "The line could not run your api.js: it does not load, or apiGet and apiSend are missing. Is there a typo or a missing brace in the block you added (a red line in VS Code, or an error in the console of a page)? It can also fail if the file is written in a way this line cannot run, so compare it with the solution." },
          { path: "api_js_sends_a_401_to_login", equals: true, message: "When the app answers 401 on a page other than login.html, your api.js does not send the browser to login.html. The line understands location.href = …, location.assign(…), location.replace(…), window.location = … and window.location.href = …. The block must run BEFORE the line that throws for a refusal: a line after a throw is never reached. If your script is written differently from the course's, this line may not understand it: compare it with the solution." },
          { path: "api_js_remembers_the_page", equals: true, message: "Make the address api.js sends the browser to end in ?next= followed by the page's own path: one slash at the start, no site name (encodeURIComponent(location.pathname + location.search) does it). A missing or empty next, another name for it, only the search part, or a full address with http:// all fail here. If your script is written differently from the course's, compare it with the solution." },
          { path: "api_js_and_login_js_return_to_the_page", equals: true, message: "The address your api.js makes was handed to your login.js after a good sign-in, and the trip did not end on the page it started from. Check that next in that address is the page's own path and that login.js sends the person to it." },
          { path: "api_js_leaves_the_sign_in_page_alone", equals: true, message: "api.js sends the browser away even when it is already on login.html: a wrong word there would loop. The block must skip login.html." },
          { path: "api_js_keeps_a_403_on_the_page", equals: true, message: "api.js sends the browser to login.html on a 403 too. Only a 401 sends the person to sign in: any other refusal (a 403, for example) must leave the person on the page to read the app's sentence. The block must act on 401 alone." },
          { path: "api_js_still_handles_204", equals: true, message: "api.js lost its 204 handling from Week 10: an answer with no body should hand back nothing and not be read as JSON. The new block was only meant to be added, not to replace it." },
          { path: "api_js_still_hands_back_answers", equals: true, message: "api.js no longer hands back a good answer. The new block was only meant to be added: the lines that check response.ok and return data stay." },
          { path: "api_js_still_reports_the_apps_sentence", equals: true, message: "api.js no longer throws the app's own sentence for a refusal. Keep the lines that check response.ok and throw new Error(data.message)." },
          { path: "login_js_runs", equals: true, message: "The line could not run your login.js, or it never listens for the form's submit or the button's click in a way this line understands (form.addEventListener(\"submit\", …), form.onsubmit = …, button.addEventListener(\"click\", …) or button.onclick = …). Did the new version replace the old one, with the form listener inside? If your script is written differently from the course's, this line may not understand it: compare it with the solution." },
          { path: "login_js_stops_the_browser_submitting_the_form", equals: true, message: "Put event.preventDefault() first in the handler that runs when Sign in is pressed, before any await: without it the page reloads and what the script does is thrown away. It was in the version from Lesson 2, so keep it when you replace the file." },
          { path: "login_js_goes_back_to_the_page", equals: true, message: "After a good sign-in with ?next=%2Forders.html in the address, login.js did not go to /orders.html. Read next from the address (new URLSearchParams(location.search).get(\"next\") or new URL(location.href).searchParams.get(\"next\")) and go there. If your script is written differently from the course's, this line may not understand it: compare it with the solution." },
          { path: "login_js_goes_to_staff_without_next", equals: true, message: "After a good sign-in with no next in the address, login.js should go to staff.html. If your script is written differently from the course's, this line may not understand it: compare it with the solution." },
          { path: "login_js_never_sends_you_elsewhere", equals: true, message: "Look at login_js_followed in your answer: it names the first kind of address your login.js followed after a good sign-in. A sign-in may only lead to a page of this site, whatever next holds: trust only a slash, a page name, .html and at most a simple query, and send everything else to staff.html. Checking new URL(...) against the page's own origin is also correct; a list of bad spellings is not." },
        ],
        hint: "api.js gets one new block inside the function that handles the answer, ABOVE the line that checks response.ok. login.js gets a nextPage() function that checks what next looks like, and its good sign-in goes to nextPage().",
        solution: API_JS_V3 + "\n\n" + LOGIN_JS_V3,
        example: EXL.r3Source,
        previousStage: PREVL.r3Source,
        explain: "Every page that talks to the app now knows what to do with a 401, and the sign-in page knows where to send you back.",
      },
    ],
  },
];
