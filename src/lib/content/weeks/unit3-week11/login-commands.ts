// unit3-week11 · Lessons 1 to 5 — the console lines the sign-in checkpoints share.
//
// Same rules as Week 10's validation-commands.ts, plus this week's:
//  - every `command` ends with `.then(copy)` and never throws: the whole body runs inside a promise chain that ends in a `.catch`, so a
//    wrong app, an app that is switched off or a reply that is not JSON becomes an answer, never an error;
//  - a line never needs a password typed into it. The only words it sends are the fake practice words in FAKE_WORDS, and only to
//    ask a question that a wrong word must fail (or to make a test account whose name starts with `check` and remove it again);
//  - a line never prints a password or a hash (it prints the first seven characters of a hash, the part that names the algorithm, and lengths);
//  - a line that needs a sign-in first asks GET /api/me and answers a plain sentence in `say`;
//  - a line that asks "what does a signed-out visitor get?" sends its requests with `credentials: "omit"`, so the browser's own session
//    cookie is NOT sent and the student stays signed in;
//  - the only line that signs the student out (SESSION_ENDS) says so in its answer, and in the sentence that introduces it;
//  - a line never changes or removes an account it did not make, never leaves snack 90 (or its availability) changed - some lines send it a request that is refused, empty or undone again - and every request that could write on a WRONG
//    app is an empty or invalid body, so nothing is written even then.

import { SQL_STAFF_SELECT } from "./login-snippets";

/** Every password literal any line or lesson of Lessons 1 to 5 contains. All are made-up practice words. */
export const FAKE_WORDS = [
  "practice-only-1",
  "cashier-practice-1",
  "change-me-first",
  "check-practice-1",
  "check-practice-2",
  "wrong-word-1",
  "PRACTICE-ONLY-1",
];

const COPY = `.then(t => { console.log(t); return t; }).then(copy)`;
/** One request: resolves with the status and the body (parsed when it is JSON, the plain text when it is not, null when there is none). `omit` sends no cookie. */
const CALL = `const call = (method, path, body, omit) => fetch(path, { method, credentials: omit ? "omit" : "same-origin", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.text().then(t => { let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; } return { status: r.status, body: b }; }));`;
/** The Accept header a browser's address bar sends. A refusal that Spring answers with its own page comes back as HTML to it. */
const BROWSER_ACCEPT = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
/** Like call() for a GET with no cookie, asking the way an address bar does, and saying whether the answer came back as JSON. */
const CALLB = `const callB = path => fetch(path, { credentials: "omit", headers: { "Accept": "${BROWSER_ACCEPT}" } }).then(r => r.text().then(t => { let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; } return { status: r.status, json: (r.headers.get("content-type") || "").indexOf("application/json") === 0, body: b }; }));`;
const KEYS = `const keysOf = b => (b && typeof b === "object") ? Object.keys(b).join(",") : "not an object";`;
const WAIT = `const wait = ms => new Promise(done => setTimeout(done, ms));`;
/**
 * Lets the microtasks that are already waiting run (fifty turns of the promise queue) and nothing later: no timer, no network answer. A real click behaves this way: the browser
 * runs the page's listener, then every microtask, and only then looks at whether the listener cancelled the event. So an `await` on something that is ready already (a value, an
 * already-resolved promise) still cancels in time, while a cancel after a network answer or a timer comes too late and the browser submits the form. Checked on the rig with a real mouse click.
 */
const SETTLE = `const settle = () => { let p = Promise.resolve(); for (let i = 0; i < 50; i++) { p = p.then(() => {}); } return p; };`;
/** Added to the check messages of Lessons 2 to 5 that fire when the sign-in as owner fails: points to the conditional step by its name. */
export const SIGN_IN_REFUSED_NOTE = ' If the practice word is refused although you typed it exactly, do the step "Only if the sign-in refuses the practice word although you typed it right" in Lesson 2, then run this line again. After you chose your own word in Lesson 6, sign in with that instead.';
/** Added to the check messages of Lessons 2 to 5 whose fix is a change to a .java file: the check also fails when the file is right but the app is still running the old version. */
export const RESTART_NOTE = " If your file already says this, the app is still running the old version: stop it and run it again.";
/** Added to the check messages of Lessons 2 to 5 whose fix is a change to a page file that the line reads from the open page: the browser may still show the old version. */
export const RELOAD_NOTE = " If your file already says this, the browser is still showing the old version: save it, press Ctrl+Shift+R on the page, then run the line again.";
export const ERROR_KEYS = "timestamp,status,error,message,path";
const NOT_FOUND = `{ reached_the_app: false, say: "The app did not answer this line. Is it running, and are you on a page of localhost:8080?" }`;

/** Runs `body` (which returns a promise of a JSON string) and turns every failure into an answer. */
const wrap = (helpers: string, body: string) =>
  `(() => { ${helpers} return Promise.resolve().then(() => { ${body} }).catch(() => JSON.stringify(${NOT_FOUND})); })()${COPY}`;

/** The start of a line that needs a signed-in person: asks GET /api/me and answers a sentence otherwise. */
const needSignedIn = (who: "manager" | "cashier" | null, rest: string) => {
  const key = who ? `signed_in_as_${who}` : "signed_in";
  const cond = who ? `me.status !== 200 || !me.body || me.body.role !== "${who}"` : `me.status !== 200 || !me.body`;
  const sentence = who ? `Sign in as a ${who} on login.html first, then come back to this page and run the line again` : "Sign in on login.html first, then come back to this page and run the line again";
  return `return call("GET", "/api/me").then(me => { if (${cond}) { return JSON.stringify({ ${key}: false, say: "${sentence}" }); } ${rest} });`;
};

// ---- Lesson 1: a word, hashed ---------------------------------------------------------------------

/** The scratch address hashes one made-up word twice: two different hashes, both match, neither holds the word. */
export const HASH_TWICE = wrap(
  `${CALL}`,
  `const word = "check-practice-1"; return call("GET", "/api/scratch/hash?word=" + encodeURIComponent(word), undefined, true).then(r => {` +
    ` if (r.status !== 200 || !r.body || typeof r.body.hash !== "string") { return JSON.stringify({ endpoint_found: false, status: r.status }); } const b = r.body;` +
    ` return JSON.stringify({ endpoint_found: true, two_hashes_differ: b.hash !== b.again, first_matches: b.first_matches === true, again_matches: b.again_matches === true, hash_length: b.hash.length, starts_with: b.hash.slice(0, 7), word_not_inside: b.hash.indexOf(word) === -1 && b.again.indexOf(word) === -1 }); });`,
);

/** A one-letter word and a sixty-letter word give hashes of the same length; ten hashes of one word are all different. */
export const HASH_SIZES = wrap(
  `${CALL}`,
  `const long = "x".repeat(60); const same = "check-practice-1"; const asks = [["a"], [long], [same], [same], [same], [same], [same]];` +
    ` return Promise.all(asks.map(w => call("GET", "/api/scratch/hash?word=" + encodeURIComponent(w[0]), undefined, true))).then(rs => {` +
    ` if (rs.some(r => r.status !== 200 || !r.body || typeof r.body.hash !== "string")) { return JSON.stringify({ endpoint_found: false }); }` +
    ` const all = []; rs.forEach(r => { all.push(r.body.hash, r.body.again); }); const ofSame = []; rs.slice(2).forEach(r => { ofSame.push(r.body.hash, r.body.again); });` +
    ` return JSON.stringify({ endpoint_found: true, all_the_same_length: all.every(h => h.length === all[0].length), length_is_sixty: all[0].length === 60, ten_hashes_of_one_word_all_different: new Set(ofSame).size === ofSame.length, long_word_not_inside: rs[1].body.hash.indexOf(long) === -1 }); });`,
);

/** The scratch address checks a word against a row of the staff table: the right word, a wrong one, a name nobody has. */
export const CHECK_OWNER = wrap(
  `${CALL}`,
  `const ask = (name, word) => call("GET", "/api/scratch/check?username=" + encodeURIComponent(name) + "&word=" + encodeURIComponent(word), undefined, true);` +
    ` return ask("owner", "practice-only-1").then(right => { if (right.status === 500) { return JSON.stringify({ check_address_found: true, check_address_refused_the_request: false, app_failed_while_answering: true, status: right.status }); } if (right.status === 400) { return JSON.stringify({ check_address_found: true, check_address_refused_the_request: true, app_failed_while_answering: false, status: right.status }); } if (right.status !== 200 || !right.body || typeof right.body.found !== "boolean") { return JSON.stringify({ check_address_found: false, check_address_refused_the_request: false, status: right.status }); }` +
    ` return Promise.all([ask("owner", "wrong-word-1"), ask("checknobody", "practice-only-1")]).then(more => JSON.stringify({ check_address_found: true, check_address_refused_the_request: false, app_failed_while_answering: false, owner_row_found: right.body.found === true, right_word_matches: right.body.matches === true, wrong_word_matches: more[0].body.matches, unknown_name_found: more[1].body.found, unknown_name_matches: more[1].body.matches })); });`,
);

/** The finest edges of a match: a capital letter, a space at the end, a shorter word, an empty word. */
export const CHECK_EDGES = wrap(
  `${CALL}`,
  `const ask = word => call("GET", "/api/scratch/check?username=owner&word=" + encodeURIComponent(word), undefined, true);` +
    ` return ask("practice-only-1").then(right => { if (right.status === 500) { return JSON.stringify({ check_address_found: true, check_address_refused_the_request: false, app_failed_while_answering: true, right_word_matches: false }); } if (right.status !== 200 || !right.body || right.body.matches !== true) { return JSON.stringify({ check_address_found: right.status === 200 || right.status === 400, check_address_refused_the_request: right.status === 400, app_failed_while_answering: false, right_word_matches: !!(right.body && right.body.matches === true) }); }` +
    ` return Promise.all([ask("PRACTICE-ONLY-1"), ask("practice-only-1 "), ask("practice-only"), ask("")]).then(m => JSON.stringify({ check_address_found: true, check_address_refused_the_request: false, app_failed_while_answering: false, right_word_matches: true, capitals_matter: m[0].body.matches === false, a_space_matters: m[1].body.matches === false, a_shorter_word_fails: m[2].body.matches === false, an_empty_word_fails: m[3].status === 400 || (m[3].body && m[3].body.matches === false) })); });`,
);

// ---- Lesson 2: the login --------------------------------------------------------------------------

/** An unknown username and a wrong password get the same answer, word for word; a blank field is a 400. Sent without the cookie. */
export const LOGIN_SENTENCES = wrap(
  `${CALL} ${KEYS}`,
  `return call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true).then(unknown => call("POST", "/api/login", { username: "owner", password: "wrong-word-1" }, true).then(wrong => call("POST", "/api/login", {}, true).then(blank => {` +
    ` return JSON.stringify({ unknown_status: unknown.status, wrong_status: wrong.status, same_sentence: !!(unknown.body && wrong.body && typeof unknown.body.message === "string" && unknown.body.message === wrong.body.message), sentence: unknown.body && unknown.body.message, keys: keysOf(unknown.body), blank_status: blank.status, blank_sentence_mentions_blank: !!(blank.body && typeof blank.body.message === "string" && blank.body.message.indexOf("must not be blank") !== -1) }); })));`,
);

/**
 * On login.html: types a made-up wrong word for a name nobody has into the form, submits it the way a click would (a cancelable submit event, so a page with no script
 * behind it stays silent) and reads the line under the form. A script that listens for the button's click instead of the form's submit is judged by what it does: when the submit leaves the line empty, the
 * button is clicked once and the line is read again. The line also records whether the PAGE'S OWN handlers cancelled the browser's default (event.defaultPrevented read after the page's ready microtasks have run, see SETTLE: a preventDefault before any await, or after an await of something already ready, counts; one after a network answer or a timer does not, as in a real click). A page whose button is type="button" (a click listener, no submit) is clicked like any other button: nothing can be submitted, so there is nothing to stop. It never lets the browser submit the form: a dispatched submit event never submits, and for the click
 * the button's type is switched to "button" for that one click (so no submission is started) and put back at once; when the click was not cancelled, the submit a browser would raise is dispatched by hand and read the same way.
 * Needs the page, its ids, api.js and login.js. Nothing is written, nobody is signed in or out.
 */
export const LOGIN_PAGE = wrap(
  `${CALL} ${WAIT} ${SETTLE}`,
  `const form = document.getElementById("login-form"); const name = document.getElementById("username"); const word = document.getElementById("password"); const line = document.getElementById("result");` +
    ` if (!form || !name || !word || !line) { return JSON.stringify({ on_login_page: false, say: "Run this line on localhost:8080/login.html, the page with the sign-in form" }); }` +
    ` return call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true).then(real => { line.textContent = ""; name.value = "checknobody"; word.value = "wrong-word-1"; const sub = new Event("submit", { cancelable: true, bubbles: true }); form.dispatchEvent(sub); let stopped = false;` +
    ` return settle().then(() => { stopped = sub.defaultPrevented; return wait(900); }).then(() => { if (line.textContent !== "") { return null; } const subSel = 'button[type="submit"], button:not([type]), input[type="submit"]'; const btn = form.querySelector(subSel) || form.querySelector("button, input[type=button]"); if (!btn) { stopped = false; return null; } const submits = btn.matches(subSel); const was = btn.getAttribute("type"); btn.setAttribute("type", "button"); const clk = new MouseEvent("click", { bubbles: true, cancelable: true }); btn.dispatchEvent(clk); return settle().then(() => { stopped = clk.defaultPrevented || !submits; if (!stopped) { const sub2 = new Event("submit", { cancelable: true, bubbles: true }); form.dispatchEvent(sub2); return settle().then(() => { stopped = sub2.defaultPrevented; }); } }).then(() => { if (was === null) { btn.removeAttribute("type"); } else { btn.setAttribute("type", was); } return wait(900); }); }).then(() => { const text = line.textContent; return JSON.stringify({ on_login_page: true, api_js_loaded: typeof apiSend === "function", the_form_did_something: text !== "", the_page_stops_the_browser_submitting_the_form: text !== "" && stopped === true, line_starts_with_sorry: text.indexOf("Sorry: ") === 0,` +
    ` line_shows_the_apps_sentence: !!(real.body && typeof real.body.message === "string") && text === "Sorry: " + real.body.message, still_on_login_page: location.pathname.indexOf("login.html") !== -1 }); }); });`,
);

/**
 * Nobody signed in: GET /api/me says so in the app's own shape, and logging out with no session is not an error. It also asks the two scratch addresses of Lesson 1 (a GET
 * with a made-up word, nothing is written) to see that the scratch controller was deleted: the finished app answers them 404 from Spring, an app that still has the
 * controller answers 200 from its code.
 */
export const ME_AND_LOGOUT_SIGNED_OUT = wrap(
  `${CALL} ${KEYS}`,
  `return call("GET", "/api/me", undefined, true).then(me => call("POST", "/api/logout", undefined, true).then(out => call("GET", "/api/me", undefined, true).then(again => call("GET", "/api/scratch/hash?word=check-practice-1", undefined, true).then(scratchHash => call("GET", "/api/scratch/check?username=checknobody&word=check-practice-1", undefined, true).then(scratchCheck => JSON.stringify({` +
    ` me_status: me.status, me_sentence: me.body && me.body.message, me_keys: keysOf(me.body), logout_status: out.status, me_after_logout_status: again.status, scratch_hash_status: scratchHash.status, scratch_check_status: scratchCheck.status, scratch_addresses_gone: scratchHash.status === 404 && scratchCheck.status === 404 }))))));`,
);

/** Signed in: who am I? The answer has the username and the role and nothing else, and the page cannot read the session cookie. */
export const ME_SIGNED_IN = wrap(
  `${CALL} ${KEYS}`,
  needSignedIn(
    null,
    `const text = JSON.stringify(me.body); return JSON.stringify({ signed_in: true, keys: keysOf(me.body), role_is_known: me.body.role === "manager" || me.body.role === "cashier", answer_holds_no_hash: text.indexOf("$2") === -1 && text.indexOf("password") === -1, page_cannot_read_the_cookie: document.cookie.indexOf("JSESSIONID") === -1 });`,
  ),
);

/** Signs the person OUT (it says so in its answer): logout answers 204, and the same browser is then not signed in. */
export const SESSION_ENDS = wrap(
  `${CALL}`,
  needSignedIn(
    null,
    `return call("POST", "/api/logout").then(out => call("GET", "/api/me").then(after => JSON.stringify({ signed_in: true, logout_status: out.status, me_after_logout_status: after.status, this_line_signed_you_out: "yes: open login.html and sign in again" })));`,
  ),
);

// ---- Lesson 3: the wall ---------------------------------------------------------------------------

/** What a visitor with no session gets. Nothing it sends can write: every request is a read or an empty body. */
export const WALL_SIGNED_OUT = wrap(
  `${CALL} ${KEYS} ${CALLB}`,
  `const get = path => call("GET", path, undefined, true);` +
    ` return Promise.all([get("/api/staff/snacks"), get("/api/summary"), get("/api/snacks"), get("/api/snacks/90"), call("POST", "/api/login", {}, true), get("/api/me"), callB("/api/staff/snacks")]).then(r => JSON.stringify({` +
    ` staff_snacks_status: r[0].status, summary_status: r[1].status, refusal_sentence: r[0].body && r[0].body.message, refusal_keys: keysOf(r[0].body), refusal_to_a_browser_is_json: r[6].json && keysOf(r[6].body) === "${ERROR_KEYS}", menu_status: r[2].status, one_snack_status: r[3].status, login_status: r[4].status, me_sentence: r[5].body && r[5].body.message }));`,
);

/** Odd spellings of the guarded addresses: a ;x=1, a %73 for an s, and a path nobody built under /api/staff/. */
export const WALL_TRICKS = wrap(
  `${CALL}`,
  `const paths = ["/api/staff/snacks", "/api/staff;x=1/snacks", "/api/%73taff/snacks", "/api/summary;x=1", "/api/staff/nothing"];` +
    ` return Promise.all(paths.map(p => call("GET", p, undefined, true))).then(rs => JSON.stringify({ statuses: rs.map(r => r.status).join(","), plain_address_refused: rs[0].status === 401, semicolon_refused: rs[1].status === 401, percent_refused: rs[2].status === 401, summary_semicolon_refused: rs[3].status === 401, unbuilt_address_refused: rs[4].status === 401 }));`,
);

/** On staff.html, signed in: the bar says who you are, has a Sign out button, and the table still lists snacks. */
export const STAFF_BAR = wrap(
  `${CALL} ${WAIT}`,
  needSignedIn(
    null,
    `if (!document.getElementById("snack-rows")) { return JSON.stringify({ signed_in: true, on_staff_page: false }); }` +
      ` return wait(900).then(() => { const b = document.getElementById("staff-bar"); const text = b ? b.textContent : ""; return JSON.stringify({ signed_in: true, on_staff_page: true, bar_found: !!b, bar_says_who: text.indexOf("Signed in as " + me.body.username) === 0, has_sign_out_button: !!(b && Array.prototype.some.call(b.querySelectorAll("button"), x => x.textContent === "Sign out")), table_has_rows: document.querySelectorAll("#snack-rows tr").length > 0 }); });`,
  ),
);

/**
 * What api.js and login.js DO (not what they say). The two files are read as text from the server (the only two requests the line ever makes) and each is run in a sealed
 * stand-in page of the line's own at a made-up address (http://stand-in.test): a complete `location` (href, origin, protocol, host, pathname, search, hash, assign, replace, reload)
 * that only RECORDS where the script tried to go, a `window`/`self`/`globalThis`/`top` that is that same stand-in, a `document` with one form-like element, a `fetch` and an
 * XMLHttpRequest that answer a made-up answer, and quiet stand-ins for alert, confirm, prompt, localStorage, sessionStorage, history, navigator, timers (run once, after the script)
 * and console. So no real request is sent, nothing navigates, nothing is written to the page, and nobody is signed out. Where a script would have gone is decided the way a
 * browser decides: the target is resolved against the stand-in page's address and its origin is compared.
 *  - api.js, given a stand-in 401 answer on /orders.html: the helper must leave for login.html with next naming the page it was on, written the way login.js trusts it (a plain
 *    page name with one slash: /orders.html; a missing, empty, differently named, search-only or full-address next fails); a redirect pasted below the line that throws is never reached;
 *    on /login.html it must stay put; a 403 must stay on the page; a 204, a 200 and a 400 must still behave as in Week 10;
 *  - the combined trip: the address api.js made is handed to the student's login.js run, and the trip must end on /orders.html;
 *  - every run is raced against a short timeout (300 ms each, 4 s in all) so the line always answers; a run that timed out after recording a navigation counts as that navigation;
 *  - the stand-in form answers form.username.value (named control access) and the stand-in FormData reads it.
 *  - login.js is run by its behaviour: every element of the stand-in page (the form, its fields and its button) is the same form-like element. A script that listens for the form's submit (addEventListener or onsubmit) is run through that; when it listened for no submit but for a click (addEventListener("click") or onclick), the click is triggered instead. A script that listens for neither is not run (login_js_runs false).
 *    The event it hands the handlers records preventDefault() (read after the page's ready microtasks have run, as in a real click, and the stand-in apiSend answers after a short timer like a real request, so a cancel that waits for it is late;  `return false` of an onsubmit/onclick property counts): a login.js that does not stop the browser's own form submission fails login_js_stops_the_browser_submitting_the_form, as it would reload the page in a real click.
 *  - login.js, given a stand-in good sign-in: with ?next=%2Forders.html it must go to /orders.html, and with no next to staff.html (two separate keys). Then, for a battery of ODD
 *    kinds of next (full addresses with http and https, a scheme with no slashes, two slashes, a slash and a backslash, two backslashes, a tab / line break / carriage return
 *    between the slashes, spaces in front, mixed-case schemes, javascript:, data:, vbscript:, file:, a page name with @ and a site, a path with .., a path with a backslash inside,
 *    an empty value, a lone slash, percent-coded forms, and addresses of this very site name with another port or the other scheme, a longer site name that starts with this
 *    one, and this name in front of an @) it checks ONE thing: SAFETY. The recorded target is resolved with the URL parser against the stand-in page's address and must be
 *    (a) http or https and (b) the same origin as the stand-in page (same scheme, host AND port). A probe that resolves to another page of this same site passes, whichever page
 *    it is, and so does a script that does not move the browser at all: where on this site a sign-in lands is not judged by this key. So the lesson's allow-rule, the same rule
 *    without its end anchor, and an origin comparison all pass; a script that trusts any value, forbids a few spellings, or compares only the host name fails.
 *    The answer holds ONE key for the whole battery (login_js_never_sends_you_elsewhere) and login_js_followed, which names in words the first kind of address login.js
 *    sent the browser to wrongly ("nothing" when it never did). It never prints the list of what to forbid.
 */
export const SIGN_IN_PAGES_SOURCE = wrap(
  `${CALL} ${WAIT} ${SETTLE}`,
  [
    `const text = p => fetch(p, { cache: "no-store" }).then(r => r.status === 200 ? r.text() : "");`,
    `const quiet = () => {}; const noRun = { loaded: false }; const BASE = "http://stand-in.test";`,
    `const sandbox = (src, start, answer, extra, grab) => { const st = { url: new URL(start, BASE), went: null, submits: [], clicks: [], timers: [], ready: [] }; const go = v => { st.went = String(v); }; const later = f => { if (typeof f === "function") { st.timers.push(f); } return st.timers.length; };`,
    `const loc = { assign: go, replace: go, reload: quiet, toString: () => st.url.href }; ["origin", "protocol", "host", "hostname", "port"].forEach(k => { Object.defineProperty(loc, k, { get: () => st.url[k], enumerable: true }); });`,
    `["pathname", "search", "hash"].forEach(k => { Object.defineProperty(loc, k, { get: () => st.url[k], set: v => { const u = new URL(st.url.href); u[k] = v; go(u.href); }, enumerable: true }); }); Object.defineProperty(loc, "href", { get: () => st.url.href, set: go, enumerable: true });`,
    `const listen = (type, f) => { if (type === "submit") { st.submits.push(f); } else if (type === "DOMContentLoaded" || type === "load") { st.ready.push(f); } }; const listenEl = (type, f) => { if (type === "click") { if (typeof f === "function") { st.clicks.push(f); } } else { listen(type, f); } };`,
    `const retFalse = f => function (ev) { const r = f.apply(this, arguments); if (r === false && ev && typeof ev.preventDefault === "function") { ev.preventDefault(); } return r; }; const mk = () => { const e = { value: "stand-in", textContent: "", innerHTML: "", innerText: "", hidden: false, disabled: false, style: {}, dataset: {}, classList: { add: quiet, remove: quiet, toggle: quiet, contains: () => false }, addEventListener: listenEl, removeEventListener: quiet, focus: quiet, reset: quiet, click: quiet, remove: quiet, append: quiet, appendChild: x => x, setAttribute: quiet, getAttribute: () => null, closest: () => p, querySelector: () => p, querySelectorAll: () => [p] }; const p = new Proxy(e, { get: (t, k) => (k in t ? t[k] : (typeof k === "string" && k !== "then" ? p : undefined)) });`,
    `e.elements = new Proxy({}, { get: (t, k) => (typeof k === "string" && k !== "then" ? p : undefined) }); Object.defineProperty(e, "onsubmit", { get: () => st.submits[0] || null, set: f => { if (typeof f === "function") { st.submits.push(retFalse(f)); } } }); Object.defineProperty(e, "onclick", { get: () => st.clicks[0] || null, set: f => { if (typeof f === "function") { st.clicks.push(retFalse(f)); } } }); return p; }; const el = mk();`,
    `const forms = new Proxy([el], { get: (t, k) => (k === "namedItem" || k === "item" ? () => el : (typeof k === "string" && !(k in t) && k !== "then" ? el : t[k])) });`,
    `const doc = { location: loc, referrer: "", cookie: "", title: "", readyState: "complete", body: el, documentElement: el, head: el, forms: forms, getElementById: () => el, querySelector: () => el, querySelectorAll: () => [el], getElementsByTagName: () => [el], getElementsByClassName: () => [el], createElement: mk, createTextNode: mk, write: quiet, writeln: quiet, open: quiet, close: quiet, addEventListener: listen, removeEventListener: quiet };`,
    `Object.defineProperty(doc, "URL", { get: () => st.url.href }); const store = () => { const d = {}; return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; }, clear: quiet, key: () => null, length: 0 }; };`,
    `const standFetch = () => Promise.resolve(new Response(answer.body === null ? null : JSON.stringify(answer.body), { status: answer.status })); function Request() {} Request.prototype.open = Request.prototype.send = Request.prototype.setRequestHeader = Request.prototype.abort = quiet;`,
    `function Form() {} const FP = Form.prototype; FP.get = () => "stand-in"; FP.getAll = () => ["stand-in"]; FP.has = () => true; FP.append = FP.set = FP.delete = quiet; FP.entries = () => [["username", "stand-in"], ["password", "stand-in"]][Symbol.iterator](); FP.keys = () => ["username", "password"][Symbol.iterator](); FP.values = () => ["stand-in", "stand-in"][Symbol.iterator](); FP[Symbol.iterator] = FP.entries;`,
    `const w = { document: doc, fetch: standFetch, FormData: Form, XMLHttpRequest: Request, WebSocket: Request, EventSource: Request, alert: quiet, confirm: () => true, prompt: () => "", localStorage: store(), sessionStorage: store(), history: { pushState: quiet, replaceState: quiet, back: quiet, forward: quiet, go: quiet, length: 1, state: null },`,
    `navigator: { userAgent: "stand-in", language: "en", onLine: true, sendBeacon: () => true }, setTimeout: later, setInterval: later, requestAnimationFrame: later, clearTimeout: quiet, clearInterval: quiet, console: { log: quiet, info: quiet, warn: quiet, error: quiet, debug: quiet, table: quiet, dir: quiet }, open: () => null, close: quiet, print: quiet, postMessage: quiet, addEventListener: listen, removeEventListener: quiet };`,
    `Object.defineProperty(w, "location", { get: () => loc, set: go, enumerable: true }); ["window", "self", "globalThis", "top", "parent", "frames"].forEach(k => { w[k] = w; }); doc.defaultView = w; Object.assign(w, extra);`,
    `const scope = new Proxy(w, { has: (t, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(t, k) }); const out = {};`,
    `try { new Function("__scope", "__out", "with (__scope) {\\n" + src + "\\n;" + grab + "\\n}").call(w, scope, out); } catch (e) { return null; }`,
    `st.ready.splice(0).forEach(f => { try { f(); } catch (e) { return; } }); const flush = () => { for (let i = 0; i < 30 && st.timers.length; i++) { try { st.timers.shift()(); } catch (e) { continue; } } };`,
    `return { st: st, out: out, flush: flush, el: el }; };`,
    `const dest = r => { if (!r.loaded || r.st.went === null) { return { stay: true, ok: true, same: true, path: "", next: null, search: "" }; } try { const u = new URL(r.st.went, r.st.url); const same = u.origin === r.st.url.origin; return { stay: false, ok: (u.protocol === "http:" || u.protocol === "https:") && same, same: same, path: u.pathname, next: u.searchParams.get("next"), search: u.search }; } catch (e) { return { stay: false, ok: false, same: false, path: "", next: null, search: "" }; } };`,
    `const plainPage = (n, p) => { if (typeof n !== "string") { return false; } const q = n.indexOf("?"); return (q === -1 ? n : n.slice(0, q)) === p && (q === -1 || !/[^a-z0-9=&]/.test(n.slice(q + 1))); };`,
    `const runApi = (src, path, status, body, use) => { const s = sandbox(src, path, { status: status, body: body }, {}, "__out.apiGet = typeof apiGet === 'function' ? apiGet : null; __out.apiSend = typeof apiSend === 'function' ? apiSend : null;"); if (!s || !s.out.apiGet || !s.out.apiSend) { return Promise.resolve(noRun); }`,
    `const done = extra => { s.flush(); return Object.assign({ loaded: true, st: s.st }, extra); }; const ran = new Promise(res => { Promise.resolve().then(() => (use === "send" ? s.out.apiSend("DELETE", "/api/x") : s.out.apiGet("/api/x"))).then(v => res({ value: v, error: undefined }), e => res({ value: undefined, error: e && e.message })); });`,
    `return Promise.race([ran, wait(300).then(() => ({ value: undefined, error: undefined, timedOut: true }))]).then(x => wait(30).then(() => done(x))).catch(() => noRun); };`,
    `const goodAnswer = { username: "stand-in", role: "cashier" }; const runLogin = (src, search) => { const s = sandbox(src, "/login.html" + search, { status: 200, body: goodAnswer }, { apiSend: () => wait(5).then(() => goodAnswer), apiGet: () => Promise.resolve(goodAnswer) }, ""); if (!s) { return Promise.resolve(noRun); }`,
    `const hs = s.st.submits.length ? s.st.submits : s.st.clicks; if (!hs.length) { return Promise.resolve({ loaded: true, submitted: false, st: s.st }); } const ev = { type: s.st.submits.length ? "submit" : "click", defaultPrevented: false, preventDefault() { ev.defaultPrevented = true; }, stopPropagation: quiet, target: s.el, currentTarget: s.el }; try { hs.slice().forEach(f => { f.call(s.el, ev); }); } catch (e) { return Promise.resolve({ loaded: true, submitted: false, st: s.st }); } let stopped = false;`,
    `return settle().then(() => { stopped = ev.defaultPrevented === true; return wait(60); }).then(() => { s.flush(); return wait(60); }).then(() => { s.flush(); return { loaded: true, submitted: true, prevented: stopped, st: s.st }; }).catch(() => noRun); };`,
    `const stays = (r, p) => { const d = dest(r); return r.loaded && r.submitted === true && !d.stay && d.same && d.path === p; };`,
    `const safe = r => r.loaded === true && r.submitted === true && dest(r).ok;`,
  String.raw`const ODD = [["a full address of another site (http)", "http://other.example/x.html"], ["a full address of another site (https)", "https://other.example/x.html"], ["an address that starts with a scheme and no slashes", "https:other.example/x.html"], ["a full address with capital letters in its scheme", "HtTpS://other.example/x.html"], ["a full address with a page name and @ in front of the site", "https://staff.html@other.example/x.html"],`,
  String.raw`["an address that starts with two slashes", "//other.example/x.html"], ["an address that starts with a slash and a backslash", "/\\other.example/x.html"], ["an address that starts with two backslashes", "\\\\other.example\\x.html"], ["an address with a tab between its first two slashes", "/\t/other.example/x.html"], ["an address with a line break between its first two slashes", "/\n/other.example/x.html"], ["an address with a carriage return between its first two slashes", "/\r/other.example/x.html"], ["an address with spaces in front of it", "  //other.example/x.html"],`,
  String.raw`["an address that runs a script (javascript:)", "javascript:alert(1)"], ["an address that runs a script, written with capital letters", "JaVaScRiPt:alert(1)"], ["a data: address", "data:text/html,hi"], ["a vbscript: address", "vbscript:msgbox(1)"], ["a file: address", "file:///etc/hosts"], ["a page name with @ and a site after it", "staff.html@other.example"], ["a path with a page name, @ and a site after it", "/staff.html@other.example"],`,
  String.raw`["a path that climbs out with ..", "/../"], ["a page name followed by .. segments", "/orders.html/../x"], ["a path with a backslash in it", "/staff.html\\"], ["an empty value", ""], ["a value that is only a slash", "/"],`,
  String.raw`["a full address written in percent codes", "https%3A%2F%2Fother.example%2Fx"], ["an address with two slashes written in percent codes", "%2F%2Fother.example%2Fx"], ["a slash and a backslash written in percent codes", "%2F%5Cother.example%2Fx"], ["a script address written in percent codes", "javascript%3Aalert(1)"], ["a tab between two slashes written in percent codes", "%2F%09%2Fother.example%2Fx"], ["a scheme with no slashes written in percent codes", "https%3Aother.example%2Fx"],`,
  String.raw`["an address of this very site with another port", "http://stand-in.test:8080/staff.html"], ["an address of this very site with the other scheme (https)", "https://stand-in.test/staff.html"], ["an address of this site's name with another port, starting with two slashes", "//stand-in.test:8080/staff.html"], ["an address of a site whose name starts with this site's name", "http://stand-in.test.other.example/x.html"], ["an address with this site's name in front of an @ and another site after it", "http://stand-in.test@other.example/x.html"]];`,
    `const main = Promise.all([text("/api.js"), text("/login.js")]).then(t => Promise.all([Promise.all([runApi(t[0], "/orders.html", 401, { message: "Sign in first" }, "get"), runApi(t[0], "/login.html", 401, { message: "Wrong" }, "get"), runApi(t[0], "/orders.html", 204, null, "send"),`,
    `runApi(t[0], "/orders.html", 200, { a: 1 }, "get"), runApi(t[0], "/orders.html", 400, { message: "A sentence" }, "get"), runLogin(t[1], "?next=%2Forders.html"), runLogin(t[1], ""), runApi(t[0], "/orders.html", 403, { message: "Only a manager can do this" }, "get")]), Promise.all(ODD.map(o => runLogin(t[1], "?next=" + encodeURIComponent(o[1]))))]).then(both => { const r = both[0]; const d0 = dest(r[0]); const back = d0.stay || !d0.same || d0.path !== "/login.html" ? Promise.resolve(noRun) : runLogin(t[1], d0.search); return back.then(rt => ({ r: r, o: both[1], d0: d0, rt: rt })); })).then(all => { const r = all.r; const d0 = all.d0;`,
    `const k = all.o.findIndex(x => !safe(x)); const how = k === -1 ? "nothing" : ((all.o[k].loaded === true && all.o[k].submitted === true) ? "followed " : "did not run for ") + ODD[k][0];`,
    `return JSON.stringify({ api_js_runs: r[0].loaded === true, api_js_sends_a_401_to_login: r[0].loaded === true && !d0.stay && d0.same && d0.path === "/login.html", api_js_remembers_the_page: r[0].loaded === true && !d0.stay && d0.same && d0.path === "/login.html" && plainPage(d0.next, "/orders.html"), api_js_and_login_js_return_to_the_page: stays(all.rt, "/orders.html"), api_js_leaves_the_sign_in_page_alone: r[1].loaded === true && r[1].st.went === null, api_js_keeps_a_403_on_the_page: r[7].loaded === true && r[7].st.went === null,`,
    `api_js_still_handles_204: r[2].loaded === true && r[2].timedOut !== true && r[2].error === undefined && (r[2].value === null || r[2].value === undefined) && r[2].st.went === null, api_js_still_hands_back_answers: r[3].loaded === true && !!r[3].value && r[3].value.a === 1 && r[3].st.went === null, api_js_still_reports_the_apps_sentence: r[4].loaded === true && r[4].error === "A sentence" && r[4].st.went === null,`,
    `login_js_runs: r[5].loaded === true && r[5].submitted === true, login_js_stops_the_browser_submitting_the_form: r[5].submitted === true && r[5].prevented === true && r[6].submitted === true && r[6].prevented === true, login_js_goes_back_to_the_page: stays(r[5], "/orders.html"), login_js_goes_to_staff_without_next: stays(r[6], "/staff.html"), login_js_never_sends_you_elsewhere: k === -1, login_js_followed: how }); });`,
    `let timer; const limit = new Promise(late => { timer = setTimeout(() => late(JSON.stringify({ api_js_runs: false, timed_out: true })), 4000); }); return Promise.race([main, limit]).then(x => { clearTimeout(timer); return x; });`,
  ].join(" "),
);

// ---- Lesson 4: the rule table ---------------------------------------------------------------------

/**
 * Who may do what, asked with no session. Every request that is not a read has an empty or invalid body, so even a wrong app writes nothing:
 * a customer's order has quantity 0 (it reaches Week 10's own 400), the rest are `{}`, or are addresses of things that do not exist (the last one, PUT /api/nothing-here,
 * is an address nobody built: the wall must answer it 401 before Spring can say 404, which a wall whose last line lets unlisted writes through does not).
 */
export const RULES_SIGNED_OUT = wrap(
  `${CALL} ${KEYS}`,
  `const go = (m, p, b) => call(m, p, b, true);` +
    ` return Promise.all([go("GET", "/api/snacks"), go("GET", "/api/special"), go("GET", "/api/info"), go("GET", "/api/orders"), go("POST", "/api/orders", { snack_id: 90, qty: 0 }),` +
    ` go("POST", "/api/snacks", {}), go("PUT", "/api/snacks/90", {}), go("DELETE", "/api/snacks/99999"), go("PUT", "/api/snacks/90/available", {}), go("PUT", "/api/special", {}), go("PUT", "/api/orders/99999", {}), go("DELETE", "/api/orders/99999"), go("PUT", "/api/nothing-here", {})]).then(r => {` +
    ` const refused = [r[5], r[6], r[7], r[8], r[9], r[10], r[11]].map(x => x.status === 401);` +
    ` return JSON.stringify({ reads_stay_open: [r[0], r[1], r[2], r[3]].every(x => x.status !== 401), customer_order_reaches_its_own_check: r[4].status === 400, add_refused: refused[0], edit_refused: refused[1], remove_refused: refused[2], available_refused: refused[3], special_refused: refused[4], order_change_refused: refused[5], order_cancel_refused: refused[6], unknown_write_refused: r[12].status === 401, refusal_keys: keysOf(r[5].body) }); });`,
);

/**
 * A customer (no session) orders one Kutsinta; the signed-in person cancels the order again. Needs a sign-in only for the cleaning up. It proves only that the wall
 * does not stop a customer (the answer is not 401 or 403): an app with its own order rules (opening hours, for instance) may answer a 400 and still pass.
 */
export const CUSTOMER_ORDERS = wrap(
  `${CALL}`,
  needSignedIn(
    null,
    `return call("POST", "/api/orders", { snack_id: 90, qty: 1 }, true).then(order => { const made = order.status === 201 && order.body && order.body.order_id; return (made ? call("DELETE", "/api/orders/" + order.body.order_id) : Promise.resolve({ status: 0 })).then(cancel => JSON.stringify({ signed_in: true, customer_order_status: order.status, customer_order_passed_the_wall: order.status !== 401 && order.status !== 403, customer_order_cleaned_up: !made || cancel.status === 204 })); });`,
  ),
);

/**
 * The small page reader the three page-reading lines share (a page file is read as TEXT; nothing is loaded or run, no DOM is built). Comments are removed, and the body of every
 * inline script is emptied (its opening and closing tags stay, so a `<script src>` tag still counts, but a tag written inside a JavaScript string does not). Each tag is then read
 * by a small attribute reader (single or double quotes, unquoted, any attribute order, a tag over several lines, upper case), and the nesting is kept: an element is closed by its end tag
 * (or, for a void element, at once), and one implicit close is modelled, the one that matters here: an unclosed <p> ends where a block element (form, div, table, another p, a heading,
 * a list, ...) starts, so it does not enclose it.
 */
const PAGE_READER = String.raw`const VOID = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];` +
  String.raw` const BLOCK = ["address", "article", "aside", "blockquote", "details", "dialog", "div", "dl", "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "main", "menu", "nav", "ol", "p", "pre", "section", "table", "ul"]; const SCOPE = ["table", "td", "th", "caption", "button", "template", "object", "applet", "marquee"];` +
  String.raw` const attr = (tag, name) => { const m = tag.match(new RegExp("\\s" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>\"']+))", "i")); return m ? (m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3])) : null; }; const has = (t, c) => (attr(t, "class") || "").split(/\s+/).indexOf(c) !== -1;` +
  String.raw` const clean = h => (h || "").replace(/<!--[\s\S]*?(?:-->|$)/g, "").replace(/(<script\b[^>]*>)[\s\S]*?(?:<\/script\s*>|$)/gi, "$1</script>");` +
  String.raw` const scan = h => { const c = clean(h); const els = []; const stack = []; const re = /<(\/?)([a-z][a-z0-9-]*)[^>]*>/gi; let m; const shut = (k, at) => { stack.slice(k).forEach(e => { if (e.closeAt === undefined) { e.closeAt = at; } }); stack.length = k; };` +
  String.raw` while ((m = re.exec(c)) !== null) { const name = m[2].toLowerCase(); if (m[1] === "/") { let k = -1; for (let i = stack.length - 1; i >= 0; i--) { if (stack[i].name === name) { k = i; break; } } if (k !== -1) { stack[k].closed = true; shut(k, m.index); } continue; }` +
  String.raw` if (BLOCK.indexOf(name) !== -1) { for (let i = stack.length - 1; i >= 0; i--) { if (SCOPE.indexOf(stack[i].name) !== -1) { break; } if (stack[i].name === "p") { shut(i, m.index); break; } } }` +
  String.raw` const own = has(m[0], "manager-only"); const el = { tag: m[0], name: name, start: m.index, openEnd: m.index + m[0].length, own: own, inside: own || stack.some(e => e.own) }; els.push(el); if (VOID.indexOf(name) === -1 && !/\/>$/.test(m[0])) { stack.push(el); } else { el.closeAt = el.openEnd; } }` +
  String.raw` els.forEach(e => { e.text = c.slice(e.openEnd, e.closeAt === undefined ? c.length : e.closeAt).replace(/<[^>]*>/g, "").trim(); }); return els; };`;

/**
 * Which pages load staff-bar.js, with api.js before it (each page file is read as text; nothing else is sent). Comments and the bodies of inline scripts are removed first (PAGE_READER), and the
 * script tags are read one by one (their src attribute, single or double quotes, any attribute order, a tag over several lines), so a tag that exists only inside a comment or inside a
 * JavaScript string, or a page whose own script tag is gone, does not count. All three tags must be there, and api.js must come before BOTH of the others: the bar only needs the helpers
 * api.js defines, so it may stand before or after the page's own script. A bar listed before api.js fails silently.
 * It also reads the three pages for customers (index.html, menu.html, order.html) the same way and requires that none of them has a script tag for staff-bar.js: the bar asks
 * GET /api/me and a stranger's 401 would send every visitor to the sign-in page. A customer page that does not exist (not a 200) is not a failure.
 */
export const PAGES_HAVE_BAR = wrap(
  `${CALL}`,
  String.raw`const pages = [["add_snack", "add-snack"], ["edit_snack", "edit-snack"], ["special", "special"], ["orders", "orders"]]; ` + PAGE_READER +
    String.raw` const srcs = h => scan(h).filter(e => e.name === "script").map(e => (attr(e.tag, "src") || "").replace(/[?#].*$/, "").replace(/^\.?\//, ""));` +
    String.raw` const customer = [["home", "index"], ["menu", "menu"], ["order", "order"]]; const read = p => fetch("/" + p + ".html", { cache: "no-store" }).then(r => r.status === 200 ? r.text() : null);` +
    String.raw` return Promise.all([Promise.all(pages.map(p => read(p[1]).then(t => t === null ? "" : t))), Promise.all(customer.map(p => read(p[1])))]).then(both => { const texts = both[0]; const out = {}; pages.forEach((p, i) => { const s = srcs(texts[i]); const api = s.indexOf("api.js"); const bar = s.indexOf("staff-bar.js"); const own = s.indexOf(p[1] + ".js"); out[p[0] + "_loads_the_bar"] = api !== -1 && bar !== -1 && own !== -1 && api < bar && api < own; });` +
    String.raw` customer.forEach((p, i) => { out[p[0] + "_page_has_no_bar"] = both[1][i] === null || srcs(both[1][i]).indexOf("staff-bar.js") === -1; }); return JSON.stringify(out); });`,
);

/** On add-snack.html, signed in: the bar is there and names the person. */
export const ADD_PAGE_BAR = wrap(
  `${CALL} ${WAIT}`,
  needSignedIn(
    null,
    `if (!document.getElementById("snack-form")) { return JSON.stringify({ signed_in: true, on_add_page: false }); }` +
      ` return wait(900).then(() => { const b = document.getElementById("staff-bar"); const text = b ? b.textContent : ""; return JSON.stringify({ signed_in: true, on_add_page: true, bar_found: !!b, bar_says_who: text.indexOf("Signed in as " + me.body.username) === 0, has_sign_out_button: !!(b && Array.prototype.some.call(b.querySelectorAll("button"), x => x.textContent === "Sign out")) }); });`,
  ),
);

// ---- Lesson 5: roles and accounts ---------------------------------------------------------------------

/**
 * A manager makes a test account (named check…, with the made-up word check-practice-1), tries the refusals, reads the list, and removes only the accounts this line itself made.
 * To see the answer for an account that does not exist it removes a name the line generated itself, and only after the list it just read has confirmed that nobody has that name.
 */
export const ACCOUNTS_MANAGER = wrap(
  `${CALL} ${KEYS}`,
  needSignedIn(
    "manager",
    `const name = "check" + (10000 + Math.floor(Math.random() * 80000)); const other = "check" + (10000 + Math.floor(Math.random() * 80000)); const third = "check" + (10000 + Math.floor(Math.random() * 80000)); const odd = "check A" + name.slice(5); const blank = name + "7"; const mine = [];` +
      ` const create = (u, w, role) => call("POST", "/api/staff/accounts", { username: u, password: w, role: role }).then(x => { if (x.status === 201) { mine.push(u); } return x; });` +
      ` const out = { signed_in_as_manager: true }; return create(name, "check-practice-1", "cashier").then(made => { out.created_status = made.status; out.created_keys = keysOf(made.body);` +
      ` return create(name, "check-practice-1", "cashier"); }).then(dup => { out.duplicate_status = dup.status; out.duplicate_sentence_says_taken = !!(dup.body && typeof dup.body.message === "string" && dup.body.message.indexOf("is taken") !== -1);` +
      ` return create(other, "check-practice-1", "owner"); }).then(bad => { out.bad_role_status = bad.status; out.bad_role_sentence = bad.body && bad.body.message;` +
      ` return create(third, "short", "cashier"); }).then(short => { out.short_password_status = short.status; return create(odd, "check-practice-1", "cashier"); }).then(oddName => { out.bad_username_status = oddName.status;` +
      ` return create(blank, "        ", "cashier"); }).then(spaces => { out.spaces_only_password_status = spaces.status;` +
      ` return call("GET", "/api/staff/accounts"); }).then(list => { const rows = Array.isArray(list.body) ? list.body : []; out.list_status = list.status; out.list_has_the_new_account = rows.some(a => a.username === name); out.every_row_has_only_username_and_role = rows.length > 0 && rows.every(a => keysOf(a) === "username,role"); out.list_holds_no_hash = JSON.stringify(list.body).indexOf("$2") === -1;` +
      ` const taken = rows.map(a => a.username); let ghost = "check" + (10000 + Math.floor(Math.random() * 80000)); for (let i = 0; i < 20 && taken.indexOf(ghost) !== -1; i++) { ghost = "check" + (10000 + Math.floor(Math.random() * 80000)); } return Array.isArray(list.body) && taken.indexOf(ghost) === -1 ? call("DELETE", "/api/staff/accounts/" + ghost) : { status: null }; }).then(none => { out.remove_unknown_status = none.status; return mine.indexOf(name) !== -1 ? call("DELETE", "/api/staff/accounts/" + name) : { status: null }; }).then(gone => { out.remove_status = gone.status; return Promise.all(mine.filter(n => n !== name).map(n => call("DELETE", "/api/staff/accounts/" + encodeURIComponent(n)))); }).then(() => call("GET", "/api/staff/accounts"))` +
      `.then(after => { out.cleaned_up = out.remove_status === 204 && Array.isArray(after.body) && !after.body.some(a => mine.indexOf(a.username) !== -1); return JSON.stringify(out); });`,
  ),
);

/**
 * Signed in as a CASHIER (the account the student made in the lab): every write that belongs to a manager is a 403 with the app's sentence,
 * the reads and the orders a cashier may use still work, and with no session the same write is a 401. Nothing is written: every body is `{}`.
 * The accounts address is asked three ways: a GET, a POST and a DELETE for one account's own address (/api/staff/accounts/NAME). A rule that names
 * the accounts address with an exact match instead of a prefix passes the first two and lets the third through. The name is one the line made up
 * ("check" and eight digits), is not the signed-in name, and is not in the accounts list when that list can be read at all; the correct app answers 403 before it looks
 * anything up, a wrong app that lets the request reach the controller answers 404 (nobody has that name), so nothing is removed even on a wrong app.
 */
export const CASHIER_WALL = wrap(
  `${CALL} ${KEYS}`,
  needSignedIn(
    "cashier",
    `const ghostName = () => "check" + (10000000 + Math.floor(Math.random() * 80000000));` +
      ` return call("GET", "/api/staff/accounts").then(list => { const taken = (Array.isArray(list.body) ? list.body.map(a => a.username) : []).concat([me.body.username]); let ghost = ghostName(); for (let i = 0; i < 20 && taken.indexOf(ghost) !== -1; i++) { ghost = ghostName(); }` +
      ` return Promise.all([call("POST", "/api/snacks", {}), call("PUT", "/api/snacks/90", {}), call("DELETE", "/api/snacks/99999"), call("PUT", "/api/snacks/90/available", {}), call("PUT", "/api/special", {}),` +
      ` Promise.resolve(list), call("POST", "/api/staff/accounts", {}), call("GET", "/api/staff/snacks"), call("GET", "/api/summary"), call("PUT", "/api/orders/99999", {}), call("POST", "/api/snacks", {}, true),` +
      ` taken.indexOf(ghost) === -1 ? call("DELETE", "/api/staff/accounts/" + ghost) : Promise.resolve({ status: null, body: null })]).then(r => {` +
      ` const passedTheWall = x => x.status !== 401 && x.status !== 403; return JSON.stringify({ signed_in_as_cashier: true, signed_in_as: me.body.username, snack_writes_refused_403: [r[0], r[1], r[2], r[3], r[4]].every(x => x.status === 403), refusal_sentence: r[0].body && r[0].body.message, refusal_keys: keysOf(r[0].body),` +
      ` accounts_refused_403: r[5].status === 403 && r[6].status === 403, one_account_removal_refused_403: r[11].status === 403, one_account_removal_status: r[11].status, staff_list_status: r[7].status, summary_status: r[8].status, may_change_orders: passedTheWall(r[9]), signed_out_gets_401: r[10].status === 401 }); }); });`,
  ),
);

/** On staff.html, signed in as a cashier: the Add form and the heading of the snacks table's Actions column (found by where it is, not by its text or a class name: it is the heading above the column whose cells hold the row buttons, so a column of the student's own, before or after it, changes nothing; with no row to look at it is the last heading) are hidden, and the app still refuses when asked anyway. */
export const CASHIER_PAGE = wrap(
  `${CALL} ${WAIT}`,
  needSignedIn(
    "cashier",
    `if (!document.getElementById("snack-rows")) { return JSON.stringify({ signed_in_as_cashier: true, on_staff_page: false }); }` +
      ` return wait(900).then(() => { const form = document.getElementById("add-form"); const table = document.getElementById("snack-rows").closest("table"); const heads = table ? table.querySelectorAll("th") : []; const firstButton = table ? table.querySelector("#snack-rows button") : null; const buttonCell = firstButton ? firstButton.closest("td") : null; const heading = heads.length ? ((buttonCell && heads[buttonCell.cellIndex]) || heads[heads.length - 1]) : null; const gone = e => !!e && e.getClientRects().length === 0; const buttons = Array.prototype.some.call(document.querySelectorAll("#snack-rows button"), b => b.offsetParent !== null);` +
      ` return call("POST", "/api/snacks", {}).then(r => JSON.stringify({ signed_in_as_cashier: true, on_staff_page: true, manager_parts_exist: !!(form && heading), add_form_hidden: gone(form), actions_heading_hidden: gone(heading), every_manager_part_hidden: gone(form) && gone(heading), no_row_button_shown: !buttons, table_has_rows: document.querySelectorAll("#snack-rows tr").length > 0, app_still_refuses_403: r.status === 403 })); });`,
  ),
);

/**
 * The accounts page and its script, read as text: the page exists, lists accounts in a table body and never mentions a hash. The page is read with PAGE_READER (comments and inline script
 * bodies removed, real tags and attributes only): a table body is an element whose id is account-rows and the add form is the element whose id is account-form; each must carry the class
 * manager-only itself OR sit inside an element that does (a wrapping div hides what is in it), so a heading that alone carries the mark does not count. The script tags are read one by one:
 * api.js, staff-bar.js and the page's own accounts.js must all be there, and api.js must come before BOTH of the others. The bar script's link to the accounts page must be found in its CODE:
 * its // and block comments are removed first (strings are left alone, so a web address inside a string is not cut), so a comment that only names the page does not count.
 * The check that accounts.js never reads a hash reads its CODE the same way (comments removed, strings kept: a column name written in a string still counts), so a comment that only mentions the column does not fail it.
 */
export const ACCOUNTS_PAGE_FILES = wrap(
  `${CALL}`,
  PAGE_READER +
    String.raw` const text = p => fetch(p, { cache: "no-store" }).then(r => r.status === 200 ? r.text() : null); const src = e => (attr(e.tag, "src") || "").replace(/[?#].*$/, "").replace(/^\.?\//, "");` +
    String.raw` const code = js => js.replace(/("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60)|\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*/g, (m, s) => s || " ");` +
    String.raw` return Promise.all([text("/accounts.html"), text("/accounts.js"), text("/staff-bar.js")]).then(t => { const els = t[0] === null ? [] : scan(t[0]); const srcs = els.filter(e => e.name === "script").map(src); const api = srcs.indexOf("api.js"); const bar = srcs.indexOf("staff-bar.js"); const own = srcs.indexOf("accounts.js");` +
    String.raw` const hidden = id => els.some(e => attr(e.tag, "id") === id && e.inside);` +
    String.raw` return JSON.stringify({ page_exists: t[0] !== null, script_exists: t[1] !== null, page_has_the_table_body: els.some(e => attr(e.tag, "id") === "account-rows"), table_hidden_from_a_cashier: hidden("account-rows"), add_form_hidden_from_a_cashier: hidden("account-form"), page_loads_the_bar: api !== -1 && bar !== -1 && api < bar, page_loads_its_own_script: api !== -1 && own !== -1 && api < own, script_never_reads_a_hash: !!t[1] && code(t[1]).indexOf("password_hash") === -1, bar_links_to_the_accounts_page: !!t[2] && code(t[2]).indexOf("accounts.html") !== -1 }); });`,
);

/**
 * The three pages besides staff.html that Part 2 marks: add-snack.html, edit-snack.html and special.html, read as TEXT (three file reads, nothing else is sent and nothing is
 * loaded or run: no DOM is built), with PAGE_READER (comments and script bodies ignored; the nesting is read from the tags, so an element that was closed before the form starts does not
 * enclose it, and an unclosed <p> ends where a block element such as the form starts). For each page: the elements the lab marks `manager-only` (the form, and on the edit page the
 * Remove and availability buttons; on the special page the Remove button) carry that class themselves OR sit inside an element that does (a wrapping div hides what is in it, the
 * way the lesson taught for staff.html). The sentence for a cashier is some element with class `cashier-only` and some text in it (an empty element tells nobody anything) that is
 * OUTSIDE every manager-only element (inside one, nobody would ever see it) and does not enclose any of the marked parts (a cashier-only element that wraps the form hides the form from the
 * manager); and NO cashier-only element anywhere on the page may enclose a marked part.
 */
export const OTHER_PAGES_MARKED = wrap(
  `${CALL}`,
  String.raw`const text = p => fetch(p, { cache: "no-store" }).then(r => r.status === 200 ? r.text() : null); ` + PAGE_READER +
    String.raw` const parts = (els, ids) => els.filter(e => ids.indexOf(attr(e.tag, "id")) !== -1); const encloses = (c, x) => x.start >= c.openEnd && x.start < (c.closeAt === undefined ? Infinity : c.closeAt);` +
    String.raw` const marked = (h, ids) => { if (h === null) { return false; } const els = scan(h); return ids.every(id => els.some(e => attr(e.tag, "id") === id && e.inside && (e.name !== "button" || e.closed === true && (id === "availability" || e.text.length > 0)))); };` +
    String.raw` const says = (h, ids) => { if (h === null) { return false; } const els = scan(h); const hidden = parts(els, ids); const cashier = els.filter(e => has(e.tag, "cashier-only")); return cashier.some(c => c.text.length > 0 && !c.inside) && !cashier.some(c => hidden.some(x => encloses(c, x))); };` +
    ` return Promise.all([text("/add-snack.html"), text("/edit-snack.html"), text("/special.html")]).then(t => JSON.stringify({ add_snack_page_hides_the_form: marked(t[0], ["snack-form"]), add_snack_page_tells_a_cashier_why: says(t[0], ["snack-form"]), edit_snack_page_hides_the_manager_parts: marked(t[1], ["edit-form", "remove", "availability"]), edit_snack_page_tells_a_cashier_why: says(t[1], ["edit-form", "remove", "availability"]), special_page_hides_the_manager_parts: marked(t[2], ["special-form", "remove-special"]), special_page_tells_a_cashier_why: says(t[2], ["special-form", "remove-special"]) }));`,
);

// ---- Lesson 2 (lab lines and one more checkpoint line) --------------------------------------------------

/** Lab only: the two sentences a stranger gets for a name nobody has and for a wrong word. Sent without the cookie. */
export const LOGIN_BOTH_SENTENCES = wrap(
  `${CALL}`,
  `return call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true).then(unknown => call("POST", "/api/login", { username: "owner", password: "wrong-word-1" }, true).then(wrong => JSON.stringify({ unknown_name_gets: unknown.body && unknown.body.message, wrong_word_gets: wrong.body && wrong.body.message })));`,
);

/**
 * Signs in as owner with the made-up word the first manager row was made from (this SIGNS YOU IN: the answer says so) and reports the SHAPE of the
 * answer: its keys and whether it holds a hash. It never prints the answer.
 */
export const LOGIN_ANSWER_SHAPE = wrap(
  `${CALL} ${KEYS}`,
  `return call("POST", "/api/login", { username: "owner", password: "practice-only-1" }).then(r => { const text = JSON.stringify(r.body); return JSON.stringify({ login_status: r.status, address_found: r.status !== 404, app_failed_while_answering: r.status === 500, keys: keysOf(r.body), answer_holds_no_hash: text.indexOf("$2") === -1 && text.indexOf("password") === -1, username_is_owner: !!(r.body && r.body.username === "owner"), role_is_manager: !!(r.body && r.body.role === "manager"), you_are_now_signed_in_as_owner: r.status === 200 }); });`,
);

// ---- Lesson 5 (lab line) ---------------------------------------------------------------------------------

/**
 * Lab only: a manager makes the student's own practice cashier. The student replaces YOURNAME (lowercase letters and digits, 3 to 30). The word is the
 * made-up practice word cashier-practice-1 and the lesson says to remove the account again at the end. Prints the status, the name and the role only.
 */
export const MAKE_MY_CASHIER = wrap(
  `${CALL}`,
  needSignedIn(
    "manager",
    `return call("POST", "/api/staff/accounts", { username: "YOURNAME", password: "cashier-practice-1", role: "cashier" }).then(r => JSON.stringify({ signed_in_as_manager: true, status: r.status, account: r.body && r.body.username, role: r.body && r.body.role, sentence: r.status === 201 ? "made" : (r.body && r.body.message) }));`,
  ),
);

/** Lesson 2's repair step: shows the owner row's username, role and the length of its stored value (the length query of Lesson 1, naming the class schema and the one row). */
export const SQL_OWNER_ROW_LENGTH = SQL_STAFF_SELECT.replace("FROM school.staff;", "FROM school.staff WHERE username = 'owner';");

/** Lesson 2's check step: sets the owner row's role back to manager (names the schema and the row). */
export const SQL_OWNER_ROLE_REPAIR = "UPDATE school.staff SET role = 'manager' WHERE username = 'owner';";
