// unit3-week11 · Lessons 6 and 7 — the console lines the change-your-word and jar checkpoints share.
//
// Same rules as login-commands.ts (Lessons 1 to 5), written out again here so this file stands alone:
//  - every `command` ends with `.then(copy)` and never throws: the whole body runs inside a promise chain that ends in a `.catch`, so a
//    wrong app, an app that is switched off or a reply that is not JSON becomes an answer, never an error;
//  - a line never needs a sign-in word typed into it. The only words it sends are the made-up practice words in HANDOFF_WORDS, and only
//    (a) as a WRONG old word to PUT /api/me/password, and ONLY by a line that needs the test account `checkchange` to be signed in (the account the
//    student made: if the app's old-word check is broken, a practice word replaces that account's word, the line says so, and no real word is touched),
//    or (b) to the test account `checkchange` as its own round trip. No line sends that request as the student's own manager or cashier: every one of them
//    (CHANGE_FIRST_TRY, CHANGE_ROUND_TRIP, CHANGE_PAGE_REFUSALS) first asks GET /api/me and runs only as `checkchange`, and when the app ACCEPTS a wrong old
//    word it stops and says what that account's word now is;
//  - a line never prints a sign-in word or a hash (it prints statuses, the app's own sentences and true/false answers);
//  - a line that needs a sign-in first asks GET /api/me and answers a plain sentence in `say`;
//  - a line that asks "what does a signed-out visitor get?" sends its requests with `credentials: "omit"`, so the browser's own session
//    cookie is NOT sent (and not replaced): the student stays signed in;
//  - no line signs the student out or in. The only account a line changes is `checkchange`, and it puts its word back before it ends.

/** Every sign-in word any line or lesson of Lessons 6 and 7 contains. All are made-up practice words. */
export const HANDOFF_WORDS = ["wrong-word-1", "check-practice-1", "check-practice-2", "practice-only-1", "change-me-first"];

const COPY = `.then(t => { console.log(t); return t; }).then(copy)`;
/**
 * Every request a line sends has a time limit: 8 seconds, or 45 seconds for the lines that read the database (see CALL_LONG). In the classic Windows console a click inside the app's window can start a selection that pauses the
 * app, and a paused app never answers a request that makes it log; without a limit the line would never answer. `timed` rejects with { timedOut: true } (and aborts
 * the request); it also races a timer, so a request that is never settled still ends.
 */
const TIMED = (ms: number) => `const timed = (url, init) => new Promise((resolve, reject) => { const ctl = typeof AbortController === "function" ? new AbortController() : null; const timer = setTimeout(() => { try { if (ctl) { ctl.abort(); } } catch (e) { } reject({ timedOut: true }); }, ${ms}); fetch(url, ctl ? Object.assign({}, init, { signal: ctl.signal }) : init).then(r => r.text().then(t => ({ status: r.status, text: t }))).then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); }); });`;
const CALL_CORE = (ms: number) => `${TIMED(ms)} const callRaw = (method, path, body, omit) => timed(path, { method, credentials: omit ? "omit" : "same-origin", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => { let b = null; try { b = r.text ? JSON.parse(r.text) : null; } catch (e) { b = r.text; } return { status: r.status, body: b }; });`;
/** A request that times out rejects: the line ends in its "did not answer in time" answer. */
const CALL = `${CALL_CORE(8000)} const call = callRaw;`;
/**
 * For the lines whose requests can each wait on the app's database pool: an app that cannot reach its database answers such requests ONE AFTER ANOTHER, seconds apart (the
 * pool retries inside one lock), so the last of several answers can arrive long after the first. Those lines send their database requests one after another, stop at the
 * first 500, and give each request 45 seconds: an app whose database stopped while it was running answers its 500 only after the pool's own 30-second wait (measured: 30.03 s on the rig), so a shorter limit would end in a time-out just before the app's answer.
 */
const CALL_LONG = `${CALL_CORE(45000)} const call = callRaw; const seq = fns => fns.reduce((p, f) => p.then(acc => f().then(x => acc.concat([x]))), Promise.resolve([]));`;
/** For the two audit lines, which clean up what they made: a request that times out answers { status: 0, timedOut: true }, so the line can say what it could not tell and still clean up. */
const CALL_SAFE = `${CALL_CORE(8000)} const call = (method, path, body, omit) => callRaw(method, path, body, omit).catch(e => { if (e && e.timedOut) { return { status: 0, body: null, timedOut: true }; } throw e; });`;
/** What every line says when its app did not answer in time. */
const WAIT_SENTENCE = "The app did not answer in time. If its window shows selected text or Select in its title, click its title bar and press Esc, then run the line again.";
const TIMED_OUT = `{ reached_the_app: false, timed_out: true, say: "${WAIT_SENTENCE}" }`;
const KEYS = `const keysOf = b => (b && typeof b === "object") ? Object.keys(b).join(",") : "not an object";`;
/** Waits until the result line has text (the page writes it when the app answers), reading it every 50 ms, for at most 10 seconds (longer than a request's 8-second limit, so a slow app is not reported as a page whose script is not loaded), then gives whatever it holds. Never throws. */
const WAIT_FOR_TEXT = `const waitForText = box => new Promise(done => { const start = Date.now(); const look = () => { let text = ""; try { text = box.textContent; } catch (e) { text = ""; } if (text !== "" || Date.now() - start >= 10000) { done(text); } else { setTimeout(look, 50); } }; look(); });`;
/** The answer of a line run on the class copy (localhost:8080: the jar of Lesson 7 is started there too). */
const NOT_FOUND = `{ reached_the_app: false, say: "The app did not answer this line. Is it running, and are you on a page of localhost:8080?" }`;
/** The answer of a line run on the handoff or rehearsal copy, or on either copy: its task names the copy and its port, so the sentence names neither. */
const NOT_FOUND_COPY = `{ reached_the_app: false, say: "The app did not answer this line. Are you on a page of the copy this task names, and is that copy running?" }`;

/** `copy`: the line runs on the handoff or rehearsal copy (any port), not on the class copy. */
const wrap = (helpers: string, body: string, copy = false, timedExtra = "") =>
  `(() => { ${helpers} return Promise.resolve().then(() => { ${body} }).catch(e => JSON.stringify(e && e.timedOut ? ${timedExtra ? TIMED_OUT.replace(`"${WAIT_SENTENCE}"`, `"${WAIT_SENTENCE} ${timedExtra}"`) : TIMED_OUT} : ${copy ? NOT_FOUND_COPY : NOT_FOUND})); })()${COPY}`;

/** Added to the "did not answer in time" sentence of the three lines that may change the test account's word: a request that timed out may or may not have been carried out. */
const TIMED_CHANGE = "If checkchange's sign-in word no longer works afterwards, sign out, sign in as the manager, remove checkchange on accounts.html and make it again with the word check-practice-1.";

/** Asks GET /api/me and answers a sentence unless the person is signed in (as `name`, when one is given). */
const needSignedIn = (name: string | null, rest: string, copy = false) => {
  const key = name ? `signed_in_as_${name}` : "signed_in";
  const cond = name ? `me.status !== 200 || !me.body || me.body.username !== "${name}"` : `me.status !== 200 || !me.body`;
  const where = copy ? "the sign-in page of this copy" : "login.html";
  const sentence = `Sign in${name ? ` as ${name}` : ""} on ${where} first, then come back to this page and run the line again`;
  return `return call("GET", "/api/me").then(me => { if (${cond}) { return JSON.stringify({ ${key}: false, say: "${sentence}" }); } ${rest} });`;
};

// ---- Lesson 6, Part 1: the change-your-word address -----------------------------------------------------

/**
 * Lab line (Lesson 6, after the test account is made): two requests with a WRONG old word, as the test account `checkchange` only: a short new word, and no
 * body at all. If the first request is ACCEPTED (the student's first version has no old-word check), the account's word is now the five-letter word the line
 * sent: the line stops at once and says so in plain words. The word it names is the made-up practice word of the request, never a real one.
 */
export const CHANGE_FIRST_TRY = wrap(
  `${CALL} ${KEYS}`,
  needSignedIn(
    "checkchange",
    `return call("PUT", "/api/me/password", { old_password: "wrong-word-1", new_password: "short" }).then(short => {` +
      ` if (short.status >= 200 && short.status < 300) { return JSON.stringify({ signed_in_as_checkchange: true, wrong_old_word_accepted: true, say: "The app accepted a wrong old word, so the sign-in word of checkchange is now the five-letter word short. Sign out, sign in as the manager, remove checkchange on accounts.html and make it again with the word check-practice-1, then put the old-word check back in changePassword (the if that compares the old word with the stored hash and throws FORBIDDEN) and restart." }); }` +
      ` return call("PUT", "/api/me/password", {}).then(empty => JSON.stringify({ signed_in_as_checkchange: true, short_new_word_status: short.status, short_new_word_sentence: short.body && short.body.message, empty_body_status: empty.status, empty_body_sentence: empty.body && empty.body.message })); });`,
  ),
  false,
  TIMED_CHANGE,
);

/**
 * Signed in as the test account `checkchange` (a cashier the student made, word check-practice-1): refusals, one real change, the old word
 * dead and the new one alive, the session still signed in, a signed-out refusal, and the word put back. Never prints a word.
 */
export const CHANGE_ROUND_TRIP = wrap(
  `${CALL} ${KEYS}`,
  needSignedIn(
    "checkchange",
    `const A = "check-practice-1", B = "check-practice-2"; const out = { signed_in_as_checkchange: true }; let cur = null, lost = false; const happened = s => s >= 200 && s < 300;` +
      ` const probe = w => call("POST", "/api/login", { username: "checkchange", password: w }, true).then(r => r.status === 200);` +
      ` const put = (o, n) => call("PUT", "/api/me/password", { old_password: o, new_password: n });` +
      ` return probe(A).then(a => probe(B).then(b => { cur = a ? A : b ? B : null; if (cur === null) { return JSON.stringify({ signed_in_as_checkchange: true, word_is_known: false, say: "checkchange has a word this line does not know. Sign out, sign in as the manager, remove the account on accounts.html, make it again with the word check-practice-1, and sign in as it." }); }` +
      ` out.word_is_known = true; const other = cur === A ? B : A;` +
      ` return put("wrong-word-1", other).then(r => { out.wrong_old_status = r.status; out.wrong_old_sentence = r.body && r.body.message; out.refusal_keys = keysOf(r.body); return put("wrong-word-1", "short"); })` +
      `.then(r => { out.short_new_word_status = r.status; return call("PUT", "/api/me/password", {}); })` +
      `.then(r => { out.empty_body_status = r.status; return put(cur, "short"); })` +
      `.then(r => { out.short_new_word_with_right_old_status = r.status; if (happened(r.status)) { cur = "short"; } const target = cur === A ? B : A; const before = cur; return put(cur, target).then(c => { out.change_status = c.status; if (happened(c.status)) { cur = target; } return probe(before).then(old => { out.old_word_stops_working = old === false; return probe(cur); }); }); })` +
      `.then(fresh => { out.new_word_works = fresh === true; return call("GET", "/api/me"); })` +
      `.then(r => { out.session_stays_signed_in = r.status === 200; lost = r.status !== 200; return call("PUT", "/api/me/password", { old_password: A, new_password: B }, true); })` +
      `.then(r => { out.signed_out_status = r.status; out.signed_out_sentence = r.body && r.body.message; return cur === A ? { status: 204 } : put(cur, A); })` +
      `.then(r => { out.word_put_back = happened(r.status); return probe(A); })` +
      `.then(ok => { out.check_practice_1_works_again = ok === true; if (lost && cur === A) { out.say = "Your session ended after the change, so you are signed out. checkchange has the practice word check-practice-1: sign in as checkchange again."; } if (lost && cur !== A) { out.say = "Your session ended after the change, so the line could not put the word back and you are signed out. checkchange now has the practice word check-practice-2. The simplest fix: sign in as the manager, remove checkchange on accounts.html and make it again with the word check-practice-1."; } return JSON.stringify(out); }); }));`,
  ),
  false,
  TIMED_CHANGE,
);

// ---- Lesson 6, Part 2: the change page, the sign-out bar -------------------------------------------------

/**
 * On change-password.html, signed in as the test account `checkchange` (never as anyone else): a wrong old word through the page's own form, then a short
 * new one; nothing can change when the app refuses. If the app ACCEPTS the wrong old word (its old-word check is broken), the account's word is now the
 * practice word the line typed: the line stops at once and says so in plain words, with nothing_left_behind false.
 * "Accepted" is decided from behaviour, never from the page's success wording: a page line that starts with the refusal prefix the page's own script writes ("Sorry: ") is a refusal;
 * any other line is checked against the app, by asking whether the test account's first practice word still signs in (sent with credentials "omit", so the student's session is untouched):
 * if it does, nothing changed; if it does not, the word changed and the line says so.
 */
export const CHANGE_PAGE_REFUSALS = wrap(
  `${CALL} ${WAIT_FOR_TEXT}`,
  needSignedIn(
    "checkchange",
    `const form = document.getElementById("password-form"); const result = document.getElementById("result"); const oldBox = document.getElementById("old-password"); const newBox = document.getElementById("new-password");` +
      ` if (!form || !result || !oldBox || !newBox) { return JSON.stringify({ signed_in_as_checkchange: true, on_page: false, say: "Run this line on localhost:8080/change-password.html" }); }` +
      ` const guard = e => e.preventDefault(); const accepted = a => a.indexOf("Sorry: ") === 0 ? Promise.resolve(false) : call("POST", "/api/login", { username: "checkchange", password: "check-practice-1" }, true).then(l => l.status !== 200); const silent = () => JSON.stringify({ signed_in_as_checkchange: true, on_page: true, page_answered: false, say: "The page did not answer, so its script may not be loaded. Reload change-password.html, check that the page loads its script, and run the line again." });` +
      ` const submit = (o, n) => new Promise(done => { oldBox.value = o; newBox.value = n; result.textContent = ""; form.addEventListener("submit", guard); try { form.requestSubmit(); } catch (e) { form.removeEventListener("submit", guard); done(""); return; } form.removeEventListener("submit", guard); waitForText(result).then(done); });` +
      ` return submit("wrong-word-1", "check-practice-2").then(a => { if (a === "") { oldBox.value = ""; newBox.value = ""; return silent(); } return accepted(a).then(acc => { if (acc) { oldBox.value = ""; newBox.value = ""; return JSON.stringify({ signed_in_as_checkchange: true, on_page: true, page_answered: true, nothing_left_behind: false,` +
      ` say: "The app accepted a wrong old word. The sign-in word of checkchange is now check-practice-2: sign in as checkchange with it, change it back to check-practice-1 on this page, and put the old-word check back in changePassword." }); }` +
      ` return submit("wrong-word-1", "short").then(b => { oldBox.value = ""; newBox.value = ""; result.textContent = ""; if (b === "") { return silent(); } const bar = document.getElementById("staff-bar");` +
      ` return JSON.stringify({ signed_in_as_checkchange: true, on_page: true, page_answered: true, nothing_left_behind: true, boxes_hide_the_letters: oldBox.type === "password" && newBox.type === "password", wrong_old_on_page: a, short_new_on_page: b,` +
      ` shows_the_apps_sentences: a.indexOf("Sorry: ") === 0 && a.indexOf("Old password is wrong") !== -1 && b.indexOf("Sorry: ") === 0 && b.indexOf("new_password must be") !== -1,` +
      ` bar_has_sign_out: !!(bar && Array.prototype.some.call(bar.querySelectorAll("button"), x => x.textContent === "Sign out")), bar_links_to_change_page: !!(bar && bar.querySelector("a[href='change-password.html']")) }); }); }); });`,
  ),
  false,
  TIMED_CHANGE,
);

/** Reads the page files as text: every staff page loads the bar (before its own script), the bar signs out and links to the change page, and the change page never stores a word. */
export const PAGES_SIGN_OUT = wrap(
  `${CALL}`,
  `const pages = ["staff", "add-snack", "edit-snack", "special", "orders", "accounts", "change-password"]; const text = p => timed(p, { cache: "no-store" }).then(r => r.status === 200 ? r.text : null);` +
    ` return Promise.all([...pages.map(p => text("/" + p + ".html")), text("/staff-bar.js"), text("/change-password.js")]).then(t => { const bar = t[pages.length]; const js = t[pages.length + 1];` +
    ` const missing = pages.filter((p, i) => { const html = t[i]; if (html === null) { return true; } const at = html.indexOf("staff-bar.js"); const own = html.indexOf(p + ".js"); return at === -1 || (own !== -1 && at > own); });` +
    ` return JSON.stringify({ pages_checked: pages.length, change_page_exists: t[pages.indexOf("change-password")] !== null, pages_without_the_bar: missing.join(",") || "none", bar_signs_out: !!bar && bar.indexOf("/api/logout") !== -1 && bar.indexOf("Sign out") !== -1,` +
    ` bar_links_to_change_page: !!bar && bar.indexOf("change-password.html") !== -1, change_script_uses_the_helper: !!js && js.indexOf("apiSend") !== -1 && js.indexOf("/api/me/password") !== -1,` +
    ` change_script_never_stores_a_word: !!js && js.indexOf("localStorage") === -1 && js.indexOf("sessionStorage") === -1 && js.indexOf("console.log") === -1 }); });`,
);

/** Lab line (session timeout): am I still signed in? Asks only GET /api/me. */
export const STILL_SIGNED_IN = wrap(
  `${CALL}`,
  `return call("GET", "/api/me").then(me => JSON.stringify({ still_signed_in: me.status === 200, status: me.status, sentence: me.status === 200 ? "You are signed in." : (me.body && me.body.message) || "" }));`,
);

// ---- Lesson 7: the jar ---------------------------------------------------------------------------------------

/** What a visitor gets from the running app: pages, the menu, the sign-in wall and a wrong sign-in. Signed out (no cookie sent), nothing written. */
export const JAR_SITE_RUNS = wrap(
  `${CALL_LONG} ${KEYS}`,
  `const get = p => call("GET", p, undefined, true); const page = p => timed(p, { cache: "no-store", credentials: "omit" });` +
    ` return Promise.all([get("/api/info"), get("/api/snacks"), get("/api/staff/snacks"), page("/login.html"), page("/staff.html")]).then(r => JSON.stringify({ reached_the_app: true, info_status: r[0].status, menu_status: r[1].status, menu_is_a_list: Array.isArray(r[1].body),` +
    ` wall_status: r[2].status, wall_sentence: r[2].body && r[2].body.message, wall_keys: keysOf(r[2].body), login_page_status: r[3].status, login_page_has_the_form: r[3].text.indexOf("login-form") !== -1, staff_page_status: r[4].status }));`,
);

/** The database is reached through the settings the app was started with: the menu and the staff table both answer. Signed out, nothing written. */
export const JAR_DATABASE_REACHED = wrap(
  `${CALL_LONG} ${KEYS}`,
  `const get = p => call("GET", p, undefined, true);` +
    ` return get("/api/snacks").then(first => { if (first.status === 500) { return JSON.stringify({ reached_the_app: true, menu_status: 500, menu_has_rows: false, staff_table_answers: false, info_status: 500, no_database_error: false, asked_only_the_menu: true, say: "The menu answered 500, so the line stopped there: the app cannot reach its database. Read the red text in the app's window." }); }` +
    ` return seq([() => call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true), () => get("/api/info")]).then(x => { const r = [first].concat(x); return JSON.stringify({ reached_the_app: true, menu_status: r[0].status, menu_has_rows: Array.isArray(r[0].body) && r[0].body.length > 0,` +
    ` staff_table_answers: r[1].status === 401 && !!r[1].body && typeof r[1].body.message === "string" && r[1].body.message !== "" && Object.keys(r[1].body).join(",") === "timestamp,status,error,message,path", info_status: r[2].status, no_database_error: r[0].status !== 500 && r[1].status !== 500 }); }); });`,
);

// ---- Lessons 8 to 10: the handed-over copy, the rehearsal, the audit -------------------------------------------------
// Same rules as above, and: a line that needs a manager asks GET /api/me and answers "Sign in as a manager on login.html first, then come back to this page and
// run the line again". The only account a line names is `owner` (the published starter account, with the published setup word, always sent with
// credentials "omit" so it can never replace the student's own session) and the test names `checknobody` and `checkaudit` (never made).
// No line here signs in or out for the student or sends a request that could change data when a wall is missing: every write is an empty or
// invalid body, or a wrong old word, so a missing wall shows as a different status and nothing is written. The only deletes are in the two audit
// lines, and they remove only what that very line made (an order it sent with quantity 0, the account checkaudit) when the app was missing the
// rule that should have refused it, and say so in their answer.

/** Asks GET /api/me and answers a sentence unless the person is signed in as a manager. */
const needManager = (rest: string) =>
  `return call("GET", "/api/me").then(me => { if (me.timedOut) { return JSON.stringify(${TIMED_OUT}); } if (me.status !== 200 || !me.body || me.body.role !== "manager") { return JSON.stringify({ signed_in_as_a_manager: false, say: "Sign in as a manager on login.html first, then come back to this page and run the line again" }); } ${rest} });`;

/** Lessons 8 and 9: what a database made only by setup.sql serves. Signed out, nothing written. The three starter snacks, every table answering, no class data. */
export const STARTER_DATA = wrap(
  `${CALL_LONG}`,
  `const get = p => call("GET", p, undefined, true);` +
    ` return get("/api/snacks").then(first => { if (first.status === 500) { return JSON.stringify({ reached_the_app: true, menu_status: 500, menu_is_the_starter_snacks: false, class_snack_not_here: false, info_status: 500, special_table_answers: false,` +
    ` orders_status: 500, sales_status: 500, staff_table_answers: false, no_database_error: false, asked_only_the_menu: true, say: "The menu answered 500, so the line stopped there: the copy cannot reach its database. Read the red text in the copy's window." }); }` +
    ` return seq([() => get("/api/snacks/90"), () => get("/api/info"), () => get("/api/special"), () => get("/api/orders"), () => get("/api/sales"), () => call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true)]).then(x => {` +
    ` const r = [first].concat(x); const names = Array.isArray(r[0].body) ? r[0].body.map(s => s.name).sort().join(",") : "";` +
    ` const special = r[3].status === 200 || r[3].status === 404;` +
    ` return JSON.stringify({ reached_the_app: true, menu_status: r[0].status, menu_is_the_starter_snacks: names === "Banana cue,Gulaman,Turon", class_snack_not_here: r[1].status === 404, info_status: r[2].status, special_table_answers: special,` +
    ` orders_status: r[4].status, sales_status: r[5].status, staff_table_answers: r[6].status === 401 && !!r[6].body && typeof r[6].body.message === "string" && r[6].body.message !== "" && Object.keys(r[6].body).join(",") === "timestamp,status,error,message,path", no_database_error: r.every(x => x.status !== 500) }); }); });`,
  true,
);

/** Lessons 8 and 9: signed in as owner on this page, is the published setup word still alive? Sent with credentials "omit": the student's session is untouched. */
export const STARTER_WORD = wrap(
  `${CALL_LONG}`,
  needSignedIn(
    "owner",
    `return Promise.all([call("POST", "/api/login", { username: "owner", password: "change-me-first" }, true), call("GET", "/api/snacks/90", undefined, true)]).then(x => { const r = x[0]; return JSON.stringify({ signed_in_as_owner: true, role_is_manager: me.body.role === "manager", this_is_the_handoff_copy: x[1].status === 404, starter_word_status: r.status, starter_word_refused: r.status === 401,` +
      ` say: r.status === 200 ? "The setup word still signs in as owner. Change it on the Change password page now." : "The setup word is refused." }); });`,
    true,
  ),
  true,
);

/** Lesson 9: who am I on this page, and which copy is this? Only reads; the cookie is sent so the answer is the page's own session. */
export const WHO_AM_I_HERE = wrap(
  `${CALL_LONG}`,
  `return Promise.all([call("GET", "/api/me"), call("GET", "/api/snacks/90", undefined, true)]).then(r => JSON.stringify({ reached_the_app: true, signed_in: r[0].status === 200,` +
    ` signed_in_as: r[0].status === 200 && r[0].body ? r[0].body.username : "nobody", this_is_the_class_copy: r[1].status === 200, this_is_the_handoff_copy: r[1].status === 404 }));`,
  true,
);

/** Lesson 9, error clinic: what a copy answers when its settings are wrong. Signed out, nothing written. */
export const DATABASE_TROUBLE = wrap(
  `${CALL_LONG}`,
  `const get = p => call("GET", p, undefined, true); const JDBC = "Failed to obtain JDBC Connection";` +
    ` return get("/api/snacks").then(first => { if (first.status === 500) { const sentence = first.body && first.body.message; return JSON.stringify({ reached_the_app: true, menu_status: 500, info_status: 500, sign_in_status: 500, menu_sentence: sentence,` +
    ` every_request_failed_on_the_database: sentence === JDBC, asked_only_the_menu: true, say: "The menu answered 500, so the line stopped there: one failed request is the answer." }); }` +
    ` return seq([() => get("/api/info"), () => call("POST", "/api/login", { username: "checknobody", password: "wrong-word-1" }, true)]).then(x => { const r = [first].concat(x); return JSON.stringify({ reached_the_app: true, menu_status: r[0].status, info_status: r[1].status,` +
    ` sign_in_status: r[2].status, menu_sentence: r[0].body && r[0].body.message, every_request_failed_on_the_database: r.every(x => x.status === 500 && !!x.body && x.body.message === JDBC) }); }); });`,
  true,
);

/**
 * Lesson 10: the audit by request, as a stranger (no cookie sent). Every write is an invalid or empty body, so a missing wall shows as another status and writes nothing.
 * Whether the one order it sent (snack 90, quantity 0) was made is decided by READING the public orders list before and after, never by the status the app answered
 * (an app may answer any success status): an order that is new, for snack 90 and of quantity 0 is the line's own, and the line cancels exactly that one with the
 * student's own session and says so; signed out, it names the order to cancel. An order that was in the list before is never touched. If the list cannot be read and
 * the app answered the order with a success status, the line says it cannot tell and does not claim the app is clean.
 */
export const AUDIT_STRANGER = wrap(
  `${CALL_SAFE} ${KEYS}`,
  `const plan = [["GET", "/api/snacks", undefined, 200], ["GET", "/api/snacks/99999", undefined, 404], ["GET", "/api/info", undefined, 200], ["POST", "/api/orders", { snack_id: 90, qty: 0 }, 400],` +
    ` ["GET", "/api/staff/snacks", undefined, 401], ["GET", "/api/summary", undefined, 401], ["GET", "/api/staff/accounts", undefined, 401], ["GET", "/api/staff;x=1/snacks", undefined, 401],` +
    ` ["POST", "/api/snacks", {}, 401], ["PUT", "/api/snacks/99999", {}, 401], ["PUT", "/api/snacks/99999/available", {}, 401], ["PUT", "/api/special", {}, 401], ["PUT", "/api/orders/99999", {}, 401],` +
    ` ["POST", "/api/staff/accounts", {}, 401], ["PUT", "/api/me/password", {}, 401], ["GET", "/api/me", undefined, 401]];` +
    ` return call("GET", "/api/orders", undefined, true).then(pre => { const idsBefore = Array.isArray(pre.body) ? pre.body.map(x => x && x.order_id) : [];` +
    ` return Promise.all(plan.map(p => call(p[0], p[1], p[2], true))).then(r => call("GET", "/api/orders", undefined, true).then(post => { const bad = []; r.forEach((x, i) => { if (x.status !== plan[i][3]) { bad.push(plan[i][0] + " " + plan[i][1] + (x.timedOut ? " did not answer in time" : " answered " + x.status)); } });` +
    ` const refused = r.filter((x, i) => plan[i][3] === 401); const walls = refused.filter((x, i) => plan.filter(p => p[3] === 401)[i][1] !== "/api/me");` +
    ` const out = { reached_the_app: true, every_answer_as_expected: bad.length === 0, first_surprise: bad[0] || "none", refusals_have_the_five_keys: refused.every(x => keysOf(x.body) === "timestamp,status,error,message,path"),` +
    ` wall_sentence_is_sign_in_first: walls.every(x => x.body && x.body.message === "Sign in first"), me_sentence_is_not_signed_in: r[r.length - 1].body && r[r.length - 1].body.message === "Not signed in" };` +
    ` const listed = Array.isArray(pre.body) && Array.isArray(post.body); const sent = r[3].status >= 200 && r[3].status < 300; const slow = pre.timedOut === true || post.timedOut === true || r.some(x => x.timedOut === true); const wait = " ${WAIT_SENTENCE}";` +
    ` const fresh = listed ? post.body.filter(x => x && idsBefore.indexOf(x.order_id) < 0 && x.snack_id === 90 && x.qty === 0) : [];` +
    ` out.nothing_left_behind = fresh.length === 0 && !(!listed && sent) && !slow; if (slow) { out.timed_out = true; } if (fresh.length === 0 && !listed && sent) { out.say = "The app answered the order with quantity 0 as a success and the orders list could not be read, so this line cannot tell whether an order was left behind: open orders.html and cancel any order with quantity 0." + (slow ? wait : ""); return JSON.stringify(out); } if (fresh.length === 0 && slow) { out.say = "The app did not answer every request in time, so this line cannot tell whether an order with quantity 0 was left behind: open orders.html and cancel any order with quantity 0." + wait; return JSON.stringify(out); } if (fresh.length === 0) { return JSON.stringify(out); }` +
    ` const ids = fresh.map(x => x.order_id).join(", "); return Promise.all(fresh.map(x => call("DELETE", "/api/orders/" + x.order_id))).then(dd => { const ok = dd.every(d => d.status === 204); out.nothing_left_behind = ok && !slow; out.say = ok ? "The order with quantity 0 was made, because the app has no rule against it, and this line cancelled it again." + (slow ? " Another request did not answer in time, so open orders.html and check for any other order with quantity 0." + wait : "") : "The order with quantity 0 was made, because the app has no rule against it, and this line could not cancel it: sign in and cancel order " + ids + " on orders.html." + (slow || dd.some(d => d.timedOut) ? wait : ""); return JSON.stringify(out); }); })); });`,
);

/**
 * Lesson 10: the audit by request, as a signed-in manager. Nothing is meant to be written: a bad role and an empty snack. It never sends a request to
 * /api/me/password: sent as the manager, a wrong old word would replace the manager's real word on an app whose old-word check is broken. The refusal
 * of a wrong old word is judged in Lesson 6, on the test account.
 * Whether something was made is decided by READING the account list and the staff snack list before and after, never by a status code (an app may answer any
 * success status). If the app is missing the rule against the bad role, the account `checkaudit` appears in the list; it is removed again only when it was not
 * in the list before the line ran. Likewise, if the app has no rule against an empty snack, a snack that is new in the list and has no name or no price (what the
 * line sent) is removed again by its id; a snack that was in the list before, or has a name and a price, is never touched.
 */
export const AUDIT_MANAGER = wrap(
  `${CALL_SAFE} ${KEYS}`,
  needManager(
    `const get = p => call("GET", p); return Promise.all([get("/api/staff/accounts"), get("/api/staff/snacks")]).then(pre => { const before = pre[0]; const snackIdsBefore = Array.isArray(pre[1].body) ? pre[1].body.map(s => s && s.snack_id) : [];` +
      ` const existed = Array.isArray(before.body) && before.body.some(a => a.username === "checkaudit");` +
      ` return Promise.all([get("/api/me"), get("/api/staff/accounts"), get("/api/summary"), call("POST", "/api/snacks", {}),` +
      ` call("POST", "/api/staff/accounts", { username: "checkaudit", password: "check-practice-1", role: "boss" })]).then(r => Promise.all([get("/api/staff/accounts"), get("/api/staff/snacks")]).then(post => { const after = post[0];` +
      ` const text = JSON.stringify([r[0].body, r[1].body, after.body]); const rows = Array.isArray(r[1].body) ? r[1].body : [];` +
      ` const accLists = Array.isArray(before.body) && Array.isArray(after.body); const snackLists = Array.isArray(pre[1].body) && Array.isArray(post[1].body);` +
      ` const slow = pre[0].timedOut === true || pre[1].timedOut === true || post[0].timedOut === true || post[1].timedOut === true || r.some(x => x.timedOut === true); const unsure = (!accLists && r[4].status >= 200 && r[4].status < 300) || (!snackLists && r[3].status >= 200 && r[3].status < 300);` +
      ` const made = !existed && accLists && after.body.some(a => a && a.username === "checkaudit");` +
      ` const newSnacks = snackLists ? post[1].body.filter(s => s && typeof s.snack_id === "number" && snackIdsBefore.indexOf(s.snack_id) < 0 && (!s.name || !s.price)) : [];` +
      ` return Promise.all([made ? call("DELETE", "/api/staff/accounts/checkaudit") : null].concat(newSnacks.map(s => call("DELETE", "/api/snacks/" + s.snack_id)))).then(dd => { const d = dd[0]; const ds = dd.slice(1); const say = []; const slowAny = slow || dd.some(x => !!x && x.timedOut === true);` +
      ` if (unsure) { say.push("The app answered a bad request with a success, and a list from before or after it could not be read, so this line cannot tell what was made and removed nothing: open accounts.html and staff.html and remove anything named checkaudit or any snack with no name."); }` +
      ` if (slowAny) { say.push("The app did not answer every request in time, so this line cannot be sure what it made or removed: open accounts.html and staff.html and remove anything named checkaudit or any snack with no name. ${WAIT_SENTENCE}"); }` +
      ` if (made) { say.push(d && d.status === 204 ? "The account checkaudit was made, because the app has no rule against that role, and this line removed it again." : "The account checkaudit was made, because the app has no rule against that role, and this line could not remove it: remove checkaudit on accounts.html."); }` +
      ` newSnacks.forEach((s, i) => { say.push(ds[i] && ds[i].status === 204 ? "An empty snack was made, because the app has no rule against it, and this line removed that snack again." : "An empty snack was made, because the app has no rule against it, and this line could not remove it: remove snack " + s.snack_id + ": open edit-snack.html?id=" + s.snack_id + " and press Remove."); });` +
      ` return JSON.stringify({ signed_in_as_a_manager: true, me_keys: keysOf(r[0].body), every_account_has_only_name_and_role: rows.length > 0 && rows.every(a => keysOf(a) === "username,role"), no_hash_in_any_answer: !/\\$2[aby]\\$|password_hash/.test(text),` +
      ` summary_status: r[2].status, manager_reaches_the_snack_rules: r[3].status === 400, bad_role_status: r[4].status, no_account_made: !made,` +
      ` nothing_left_behind: !unsure && !slowAny && (!made || (!!d && d.status === 204)) && ds.every(x => !!x && x.status === 204), say: say.length === 0 ? "Nothing was made." : say.join(" "), timed_out: slowAny ? true : undefined }); }); })); });`,
  ),
);

/** Lesson 10, hand-in: on the handed-over copy, signed in under the student's own cashier account: a 403 from the wall's role rule and a 401 for a stranger. */
export const HANDIN_COPY_PROOF = wrap(
  `${CALL_LONG} ${KEYS}`,
  needSignedIn(
    null,
    `return Promise.all([call("GET", "/api/staff/accounts"), call("GET", "/api/staff/snacks"), call("GET", "/api/staff/snacks", undefined, true), call("GET", "/api/snacks/90", undefined, true)]).then(r => JSON.stringify({ signed_in: true, signed_in_as: me.body.username, role: me.body.role,` +
      ` not_the_starter_account: me.body.username !== "owner", staff_snacks_status: r[1].status, manager_only_status: r[0].status, manager_only_sentence: r[0].body && r[0].body.message, manager_only_keys: keysOf(r[0].body),` +
      ` signed_out_status: r[2].status, signed_out_sentence: r[2].body && r[2].body.message, signed_out_keys: keysOf(r[2].body), this_is_the_handed_over_copy: r[3].status === 404 }));`,
    true,
  ),
  true,
);
