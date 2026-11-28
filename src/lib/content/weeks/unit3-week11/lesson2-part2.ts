// unit3-week11 · Lesson 2, Part 2 — login.html, the cookie in DevTools, and what a restart does
//
// Stage L2P2 adds login.html and login.js (through api.js). Observed on the rig (headless Chrome, real session):
//  - a wrong word on the page: "Sorry: Wrong username or password"; a right one: "Signed in as owner (manager)" and the browser goes to staff.html;
//  - the cookie: name JSESSIONID, Path /, HttpOnly yes, Secure no, SameSite empty, Expires "Session"; the raw header is Set-Cookie: JSESSIONID=<32 hex>; Path=/; HttpOnly;
//  - document.cookie on the page does not hold JSESSIONID (HttpOnly hides it from the page's scripts); it can hold other localhost cookies or be "";
//  - fetch sends the cookie to the same address by default, so api.js needed no change;
//  - a restart signs everybody out: the same cookie then gets 401 "Not signed in" from /api/me.

import type { DayGame } from "../../types";
import { EXL, PREVL } from "./captured-login";
import { LOGIN_PAGE, ME_SIGNED_IN, RELOAD_NOTE, RESTART_NOTE, SESSION_ENDS, SIGN_IN_REFUSED_NOTE } from "./login-commands";
import { mc, mission, paste } from "./helpers";
import { codeBlock } from "@/lib/task-text";
import { LOGIN_CONTROLLER_V2, LOGIN_HTML, LOGIN_JS_V2 } from "./login-snippets";

export const lesson2Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-sign-in-page",
    inline: true,
    title: "🛠️ Part 2 · Lab: the sign-in page, the cookie and a restart",
    intro:
      "Part 1 made the sign-in work from the console. Part 2 gives a person a page to sign in on, finds the cookie in the browser, and sees what a restart does. A page file needs only Ctrl+Shift+R after an edit; there is no .java change in this part, so no restart is needed except where the lab asks for one.",
    missions: [
      mission(
        "The page. In src/main/resources/static make login.html and login.js. Put this in login.html:\n\n" +
          codeBlock(LOGIN_HTML) +
          "\n\nand this in login.js:\n\n" +
          codeBlock(LOGIN_JS_V2) +
          "\n\nRead login.js. It sends the two boxes to POST /api/login through apiSend, the helper of Week 10. When the answer is good it writes who you are and goes to staff.html. When it is a refusal, api.js turns it into an Error and the page writes Sorry: and the app's sentence. Its first line, event.preventDefault(), stops the browser from sending the form by itself, which would reload the page and throw all of this away.",
        "The order of the script tags matters: api.js first, then login.js. Press Ctrl+Shift+R after saving.",
        mc(
          "Why does login.js not need to know anything about the password rules?",
          "The app decides and refuses; the page only passes the answer on, as every page since Week 9",
          ["Because the browser checks passwords", "Because passwords are not checked at all"],
          "The page has no secret and no rule. It only asks and shows.",
        ),
      ),
      mission(
        "Try it. Open localhost:8080/login.html. First type owner and a wrong word and press Sign in. Write what the line under the form says. Then type owner and practice-only-1 and press Sign in. Write where the browser goes.",
        "Read the line under the form after the first try, and watch the address bar after the second. If the address ends in a question mark and the line under the form stays empty, the browser sent the form itself and reloaded the page: login.js needs event.preventDefault() as the first line of its handler, before any await." + SIGN_IN_REFUSED_NOTE.replace("then run this line again.", "then try the sign-in on this page again."),
        mc(
          "What did the wrong word show?",
          "Sorry: and your app's wrong-sign-in sentence (Wrong username or password, unless you reworded it)",
          ["Sorry: Wrong password", "Sorry: No staff member with that username"],
          "The same sentence as a name that does not exist. That is Part 1's lesson, now on a page.",
        ),
      ),
      mission(
        "Look at your cookie. On localhost:8080 press F12 and open the Application tab (in Edge the same; if you cannot see it, click the » arrows). On the left open Cookies, then click localhost:8080. Write the name of the cookie, and what is shown in the HttpOnly, Secure and Expires columns.",
        "The Name column is the first one in the list. The value is a long random code: never copy it anywhere.",
        mc(
          "Which flag does your cookie have that the video talked about?",
          "HttpOnly is ticked: a script on the page cannot read it",
          ["Secure is ticked: it is sent only over HTTPS", "It expires in one minute"],
          "Secure is empty because your app runs on plain http at localhost. A real site on the internet would use HTTPS and turn Secure on. Expires says Session: the cookie has no set date to expire on; the browser decides when to drop it (usually when it closes, but a browser that restores your tabs may keep it).",
        ),
      ),
      mission(
        "Prove that the page cannot read it. Open the Console tab and type document.cookie and press Enter. Write what it answers, and whether JSESSIONID is in it.",
        "It answers a piece of text. (The text may be empty, two quotes with nothing between them, or may hold cookies of other apps you ran on localhost.) Read it for the cookie's name.",
        mc(
          "Why is JSESSIONID missing from document.cookie when you can see that cookie in the Application tab?",
          "The cookie is HttpOnly: the browser sends it with every request but hides it from scripts, so a stolen script cannot steal your sign-in",
          ["The cookie was deleted", "document.cookie never shows any cookie"],
          "That is the flag doing its job. The Application tab is the browser's own tool, not a script.",
        ),
      ),
      mission(
        "See who the app thinks you are. Open localhost:8080/api/me in a new tab and write what it shows. Then open it in a private window (Ctrl+Shift+N) and write what that shows.",
        "Think about what the private window has, and does not have, that your normal window has.",
        mc(
          "Why does the private window get a different answer?",
          "It has its own cookie jar: no session cookie, so the app has never heard of that visitor",
          ["It is a different app", "Private windows are blocked"],
          "Your normal window sends the cookie. The private one has none, so it gets 401 Not signed in.",
        ),
      ),
      mission(
        "A new code each time. Stay signed in, open the Application tab, and look at the first four characters of the cookie's Value. Then sign in again on login.html and look at the Value again. Write only whether the first four characters are the same. (Never write the whole value.)",
        "Reload the Cookies list in the Application tab after you sign in (click the refresh arrow) so you see the new value.",
        mc(
          "Why should the app give you a different code every time you sign in?",
          "http.changeSessionId() in login(): a code that existed before you proved who you are can never become your signed-in code, so a code that somebody planted in your browser is useless to them",
          ["Because the cookie expires after every click", "Because the password changes"],
          "Observed on a real build: without that line the code stays the same across sign-ins, and a planted code would become a signed-in one. If YOUR four characters were the same, login() is missing that line: add it, restart, sign in twice and look again. No console line can check this for you, because the cookie is hidden from scripts: only the Application tab shows it.",
        ),
      ),
      mission(
        "A restart. Stop the app (red square) and run it again. Then, in the SAME normal window, reload localhost:8080/api/me. Write the answer.",
        "Think about what the cookie points to, and where the app keeps it.",
        mc(
          "Why are you signed out although the cookie is still in the browser?",
          "The app keeps sessions in its memory: after a restart it has no note for that code, so it says 401",
          ["The browser deleted it", "The password changed"],
          "A session is a note in the app's memory. This is also why a deployed site tells people to sign in again after an update.",
        ),
      ),
      mission(
        "Sign in again on login.html. Then compare your LoginController.java with this and with your own notes. Nothing in Part 2 changed it:\n\n" +
          codeBlock(LOGIN_CONTROLLER_V2),
        "If /api/me still says 401 after a good sign-in, check that login() calls session.setAttribute.",
      ),
      paste(
        "Add Part 2 to notes.md: the cookie's name and its flags, what document.cookie answered and why, and what a restart did to your session. Never copy the cookie's value.",
        "Write one line for each thing in the list. The cookie and its flags are in the Application tab, and document.cookie is what the console answered.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-who-am-i",
    title: "🧪 Part 2 · Checkpoint: who am I, and signing out",
    intro:
      "Three lines. The first runs on login.html and needs no sign-in. The second and third need you signed in: sign in on localhost:8080/login.html first (they ask the app who you are, and answer a sentence if nobody is). The third line SIGNS YOU OUT at the end, and says so in its answer: sign in again afterwards. No line prints the cookie, a password or a hash.",
    tasks: [
      {
        goal: "Open localhost:8080/login.html, press F12 → Console and run this line. It types a made-up wrong word for a name nobody has into the form, presses Sign in for you, and reads the line under the form. It also notes whether your script stops the browser from sending the form itself. Paste what it copies. (It leaves those two made-up words in the boxes; reload the page to clear them.)",
        command: LOGIN_PAGE,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "on_login_page", equals: true, message: "The line did not find the form. Run it on localhost:8080/login.html, and check that login.html has the form with id login-form, the boxes username and password and the line with id result." },
          { path: "api_js_loaded", equals: true, message: "api.js is not loaded on login.html. Put <script src=\"api.js\"></script> before <script src=\"login.js\"></script>, save, and press Ctrl+Shift+R." },
          { path: "the_form_did_something", equals: true, message: "Pressing Sign in wrote nothing under the form. Does login.html load login.js, and does login.js listen for the form's submit (or for the click on the Sign in button) and write into the line with id result?" + RELOAD_NOTE },
          { path: "the_page_stops_the_browser_submitting_the_form", equals: true, message: "Put event.preventDefault() first in the handler that runs when Sign in is pressed (the submit listener, or the click listener), before any await. Without it the browser sends the form itself and reloads the page, and a cancel after the app's answer is too late." + RELOAD_NOTE },
          { path: "line_starts_with_sorry", equals: true, message: "The line under the form should start with Sorry: when the app refuses. Check the .catch in login.js." + RELOAD_NOTE },
          { path: "line_shows_the_apps_sentence", equals: true, message: "The line under the form should be Sorry: and then the app's own sentence, word for word (error.message), not a sentence you wrote yourself." + RELOAD_NOTE },
          { path: "still_on_login_page", equals: true, message: "A wrong word must leave you on login.html. Only a good sign-in goes to staff.html." + RELOAD_NOTE },
        ],
        hint: "Everything this line needs is in the two files you made for the sign-in page: the form and its ids in login.html, the listener for the sign-in and the Sorry: line in login.js.",
        solution: LOGIN_HTML + "\n\n" + LOGIN_JS_V2,
        example: EXL.r2LoginPage,
        previousStage: PREVL.r2LoginPage,
        explain: "The page you built asks the app on its own and shows the app's sentence, which is all the page has to do.",
      },
      {
        goal: "Sign in on login.html, then press F12 → Console on staff.html and run this line. It asks who you are and looks for a hash in the answer. Paste what it copies.",
        command: ME_SIGNED_IN,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in", equals: true, message: "Sign in on localhost:8080/login.html first, then run the line again. If you are signed in and it still says no, check that GET /api/me exists." + SIGN_IN_REFUSED_NOTE },
          { path: "keys", equals: "username,role", message: "GET /api/me should answer exactly the keys username and role. A key called password_hash means me() answers the whole StaffAccount: answer a StaffInfo." + RESTART_NOTE },
          { path: "role_is_known", equals: true, message: "The role should be manager or cashier." },
          { path: "answer_holds_no_hash", equals: true, message: "The answer holds a hash or the word password. It must never leave the app." + RESTART_NOTE },
          { path: "page_cannot_read_the_cookie", equals: true, message: "A script on the page can read the session cookie. The cookie should be HttpOnly: Spring Boot sets that by itself, so check you did not set the cookie yourself." },
        ],
        hint: "signed_in false means /api/me did not answer 200 for your browser. Sign in on login.html in this same window, then run the line again.",
        solution: LOGIN_CONTROLLER_V2 + "\n\n" + LOGIN_HTML + "\n\n" + LOGIN_JS_V2,
        example: EXL.r2MeIn,
        explain: "Your app knows who you are from a cookie you cannot read, and it tells you only your name and your role.",
      },
      {
        goal: "With the sign-in still on, run this line on staff.html. It SIGNS YOU OUT: it logs out, asks who you are again, and says what happened. Paste what it copies, then sign in again on login.html.",
        command: SESSION_ENDS,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in", equals: true, message: "Sign in on localhost:8080/login.html first, then run the line again." + SIGN_IN_REFUSED_NOTE },
          { path: "logout_status", equals: 204, message: "POST /api/logout should answer 204 with no body." + RESTART_NOTE },
          { path: "me_after_logout_status", equals: 401, message: "After logging out, /api/me should say 401. Does logout() call session.invalidate() when there is a session?" + RESTART_NOTE },
        ],
        hint: "If me_after_logout_status is 200, the session was not ended: look at logout() and at what it does with the session.",
        solution: LOGIN_CONTROLLER_V2,
        example: EXL.r2Ends,
        explain: "Signing out ends the app's note about you, so even a copy of your cookie gets 401 afterwards.",
      },
    ],
  },
];
