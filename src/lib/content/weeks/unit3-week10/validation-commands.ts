// unit3-week10 · Lessons 6 to 10 — console lines the validation checkpoints share.
//
// Same rules as commands.ts: every `command` ends with `.then(copy)`; every command that changes data does it
// to a row it made (a snack numbered 20000 or more, chosen at random) or puts the value back in the same
// command, and it does so even when the app it runs against is a WRONG one (a stage that accepts a bad snack
// writes it, and the command removes it again), so each can be run twice on any stage. Kutsinta (snack 90) is
// never taken off the menu here. A 204 has no body, so no command calls response.json() on a DELETE.

const COPY = `.then(t => { console.log(t); return t; }).then(copy)`;
const WAIT = `const wait = ms => new Promise(done => setTimeout(done, ms));`;
/** One request: resolves with the status and the body (parsed when it is JSON, the plain text when it is not, null when there is none). */
const CALL = `const call = (method, path, body) => fetch(path, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.text().then(t => { let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; } return { status: r.status, body: b }; }));`;
/** The Accept header a browser's address bar sends. A handler that answers JSON answers it whatever is asked; Spring's own fallback answers an HTML page. */
const BROWSER_ACCEPT = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";
/** Like call(), but asks the way an address bar does, and says whether the answer came back as JSON. */
const CALLB = `const callB = (method, path, body) => fetch(path, { method, headers: { "Accept": "${BROWSER_ACCEPT}", "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.text().then(t => { let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; } return { status: r.status, json: (r.headers.get("content-type") || "").indexOf("application/json") === 0, body: b }; }));`;
const GETJ = `const getj = path => fetch(path).then(r => r.json());`;
const BASE = `const base = 20000 + Math.floor(Math.random() * 60000);`;
const KEYS = `const keysOf = b => (b && typeof b === "object") ? Object.keys(b).join(",") : "not an object";`;
/** A name of exactly n characters that starts with "Check " so the cleanup statement finds it if a line is interrupted. */
const NAME_OF = `const nameOf = n => "Check " + "A".repeat(n - 6);`;
const ERROR_KEYS = "timestamp,status,error,message,path";

// ---- Lesson 6: the rules on the record -------------------------------------------------------

/**
 * Six bad snacks (a blank name, no name, a name of 51 characters, price 0, price 1001, snack_id 0) are each sent. A wrong app (no @Valid) writes
 * them, so every number is removed again at the end. `refusal_keys` are the keys of the first refusal.
 */
export const BAD_SNACKS_REFUSED =
  `(() => { ${CALL} ${GETJ} ${BASE} ${KEYS} ${NAME_OF}` +
  ` const bad = [{ snack_id: base + 1, name: "", price: 10 }, { snack_id: base + 2, price: 10 }, { snack_id: base + 3, name: nameOf(51), price: 10 }, { snack_id: base + 4, name: nameOf(20), price: 0 }, { snack_id: base + 5, name: nameOf(20), price: 1001 }, { snack_id: 0, name: nameOf(20), price: 10 }];` +
  ` const statuses = []; let first = null; return bad.reduce((p, b) => p.then(() => call("POST", "/api/snacks", b).then(r => { statuses.push(r.status); if (first === null) first = r; })), Promise.resolve())` +
  `.then(() => getj("/api/snacks")).then(list => { const out = { statuses: statuses.join(","), all_refused: statuses.every(s => s === 400), none_written: !list.some(s => bad.some(b => b.snack_id === s.snack_id)), refusal_keys: keysOf(first.body), refusal_message: first.body.message, refusal_has_message: typeof first.body.message === "string" && first.body.message.length > 0 };` +
  ` return Promise.all(bad.map(b => fetch("/api/snacks/" + b.snack_id, { method: "DELETE" }))).then(dels => { out.cleaned_up = dels.every(d => d.status === 204 || d.status === 404); return JSON.stringify(out); }); }); })()${COPY}`;

/** The edges of the rules: 50 characters, price 1 and price 1000 are fine; 51 characters, price 1001 and price 0 are not. */
export const SNACK_EDGES =
  `(() => { ${CALL} ${BASE} ${NAME_OF}` +
  ` const tries = [["accepts_50_characters", { snack_id: base + 1, name: nameOf(50), price: 10 }, 201], ["accepts_price_1", { snack_id: base + 2, name: nameOf(20), price: 1 }, 201], ["accepts_price_1000", { snack_id: base + 3, name: nameOf(20), price: 1000 }, 201], ["refuses_51_characters", { snack_id: base + 4, name: nameOf(51), price: 10 }, 400], ["refuses_price_1001", { snack_id: base + 5, name: nameOf(20), price: 1001 }, 400], ["refuses_price_0", { snack_id: base + 6, name: nameOf(20), price: 0 }, 400]];` +
  ` const out = {}; return tries.reduce((p, t) => p.then(() => call("POST", "/api/snacks", t[1]).then(r => { out[t[0]] = r.status === t[2]; if (t[0] === "refuses_51_characters") out.refusal_message = r.body && r.body.message; })), Promise.resolve())` +
  `.then(() => Promise.all(tries.map(t => fetch("/api/snacks/" + t[1].snack_id, { method: "DELETE" })))).then(dels => { out.cleaned_up = dels.every(d => d.status === 204 || d.status === 404); return JSON.stringify(out); }); })()${COPY}`;

// ---- Lesson 7: the same sentence, the same shape ------------------------------------------------

/** The sentence and the keys of each of the five ways addSnack refuses a snack. */
export const ADD_SENTENCES =
  `(() => { ${CALL} ${GETJ} ${BASE} ${KEYS} ${NAME_OF}` +
  ` const tries = [["blank_name", { snack_id: base + 1, name: "", price: 10 }], ["long_name", { snack_id: base + 2, name: nameOf(51), price: 10 }], ["price_low", { snack_id: base + 3, name: nameOf(20), price: 0 }], ["price_high", { snack_id: base + 4, name: nameOf(20), price: 1001 }], ["id_low", { snack_id: 0, name: nameOf(20), price: 10 }]];` +
  ` const out = {}; return tries.reduce((p, t) => p.then(() => call("POST", "/api/snacks", t[1]).then(r => { out[t[0]] = r.status === 400 && r.body && typeof r.body === "object" ? r.body.message : "status " + r.status + ": " + JSON.stringify(r.body); if (t[0] === "blank_name") out.keys = keysOf(r.body); if (t[0] === "blank_name") out.timestamp_looks_right = !!(r.body && typeof r.body.timestamp === "string" && /^\\d{4}-\\d\\d-\\d\\dT[\\d:.]+Z$/.test(r.body.timestamp)); })), Promise.resolve())` +
  `.then(() => Promise.all(tries.map(t => fetch("/api/snacks/" + t[1].snack_id, { method: "DELETE" })))).then(dels => { out.cleaned_up = dels.every(d => d.status === 204 || d.status === 404); return JSON.stringify(out); }); })()${COPY}`;

/** updateSnack: a snack is made, three bad changes are refused with the old sentences and leave it alone, a good change is saved. */
export const UPDATE_SENTENCES =
  `(() => { ${CALL} ${CALLB} ${BASE} ${NAME_OF}` +
  ` const out = {}; const url = "/api/snacks/" + base; return call("POST", "/api/snacks", { snack_id: base, name: nameOf(20), price: 14 })` +
  `.then(() => call("PUT", url, { name: "", price: 14 })).then(r => { out.update_blank_name = r.status === 400 ? r.body.message : "status " + r.status; return callB("PUT", url, { name: "", price: 14 }); })` +
  `.then(r => { out.update_to_a_browser_is_json = r.json; return call("PUT", url, { name: nameOf(51), price: 14 }); })` +
  `.then(r => { out.update_long_name = r.status === 400 ? r.body.message : "status " + r.status; return call("PUT", url, { name: nameOf(20), price: 0 }); })` +
  `.then(r => { out.update_price_low = r.status === 400 ? r.body.message : "status " + r.status; return call("PUT", url, { name: nameOf(20), price: 1001 }); })` +
  `.then(r => { out.update_price_high = r.status === 400 ? r.body.message : "status " + r.status; return call("GET", url); })` +
  `.then(r => { out.snack_left_alone = r.body && r.body.price === 14; return call("PUT", url, { name: nameOf(20), price: 15 }); })` +
  `.then(r => { out.good_update_status = r.status; return call("PUT", "/api/snacks/99999", { name: "", price: 14 }); })` +
  `.then(r => { out.rules_before_lookup = r.status === 400; return fetch(url, { method: "DELETE" }); }).then(del => { out.cleaned_up = del.status === 204; return JSON.stringify(out); }); })()${COPY}`;

/** A page-driven bad add: the add page's form is filled with a blank name and submitted the way a script can (the browser's own checks are skipped). */
const addPageCommand = (field: { form: string; id: string; name: string; price: string; line: string; rows?: string }) =>
  `(() => { ${WAIT} const form = document.getElementById("${field.form}"); const line = document.getElementById("${field.line}"); if (!form || !line) { return Promise.resolve(JSON.stringify({ on_page: false })); }` +
  ` const id = 20000 + Math.floor(Math.random() * 60000); const count = () => ${field.rows ? `document.querySelectorAll("${field.rows}").length` : "0"}; const before = count();` +
  ` document.getElementById("${field.id}").value = id; document.getElementById("${field.name}").value = ""; document.getElementById("${field.price}").value = 10;` +
  ` form.dispatchEvent(new Event("submit", { cancelable: true })); return wait(900).then(() => fetch("/api/snacks/" + id)).then(look => { const out = { on_page: true, message_on_page: line.textContent, starts_with_sorry: line.textContent.startsWith("Sorry:"), nothing_added: look.status === 404${field.rows ? ", rows_unchanged: count() === before" : ""} };` +
  ` return (look.status === 200 ? fetch("/api/snacks/" + id, { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify(out)); }); })()${COPY}`;

/** add-snack.html with a blank name. */
export const ADD_PAGE_BLANK_NAME = addPageCommand({ form: "snack-form", id: "snack-id", name: "snack-name", price: "snack-price", line: "result" });
/** staff.html's Add form with a blank name. */
export const STAFF_ADD_BLANK_NAME = addPageCommand({ form: "add-form", id: "new-id", name: "new-name", price: "new-price", line: "message", rows: "#snack-rows tr" });

/** edit-snack.html?id=90: the price box is set to 5000 and Save is pressed; Kutsinta's price is put back if the app let it change. */
export const EDIT_PAGE_PRICE_TOO_HIGH =
  `(() => { ${WAIT} ${CALL} const form = document.getElementById("edit-form"); const line = document.getElementById("result"); const box = document.getElementById("snack-price"); if (!form || !line || !box) { return Promise.resolve(JSON.stringify({ on_edit_page: false })); }` +
  ` return wait(600).then(() => call("GET", "/api/snacks/90")).then(before => { box.value = 5000; form.dispatchEvent(new Event("submit", { cancelable: true })); return wait(900).then(() => call("GET", "/api/snacks/90")).then(after => { const out = { on_edit_page: true, message_on_page: line.textContent, price_unchanged: after.body.price === before.body.price };` +
  ` return (after.body.price === before.body.price ? Promise.resolve() : call("PUT", "/api/snacks/90", { name: before.body.name, price: before.body.price })).then(() => JSON.stringify(out)); }); }); })()${COPY}`;

// ---- Lesson 8: orders, the special price, sort, and 404 and 409 ----------------------------------

/**
 * An order is placed (qty 2), then two bad quantities are refused on the way in and two on a change. A wrong app (no @Valid) writes the bad ones: every
 * order the line makes is cancelled again at the end.
 */
export const ORDER_SENTENCES =
  `(() => { ${CALL} ${CALLB}` +
  ` const made = []; const out = {}; const keep = r => { if (r.status === 201 && r.body && r.body.order_id) made.push(r.body.order_id); return r; };` +
  ` return call("POST", "/api/orders", { snack_id: 90, qty: 2 }).then(keep).then(r => { out.place_good_status = r.status; const id = r.body.order_id; out.place_zero_first = null;` +
  ` return call("POST", "/api/orders", { snack_id: 90, qty: 0 }).then(keep).then(z => { out.place_zero = z.status === 400 ? z.body.message : "status " + z.status; return callB("POST", "/api/orders", { snack_id: 90, qty: 0 }); })` +
  `.then(keep).then(z => { out.place_zero_to_a_browser_is_json = z.json; return call("POST", "/api/orders", { snack_id: 90, qty: 21 }); })` +
  `.then(keep).then(z => { out.place_21 = z.status === 400 ? z.body.message : "status " + z.status; return call("PUT", "/api/orders/" + id, { qty: 0 }); })` +
  `.then(z => { out.change_zero = z.status === 400 ? z.body.message : "status " + z.status; return call("PUT", "/api/orders/" + id, { qty: 21 }); })` +
  `.then(z => { out.change_21 = z.status === 400 ? z.body.message : "status " + z.status; return call("GET", "/api/orders/" + id); })` +
  `.then(z => { out.order_left_alone = z.body && z.body.qty === 2; return call("PUT", "/api/orders/99999", { qty: 21 }); })` +
  `.then(z => { out.rules_before_lookup = z.status === 400; return call("PUT", "/api/orders/" + id, { qty: 3 }); })` +
  `.then(z => { out.good_change_status = z.status; return Promise.all(made.map(m => fetch("/api/orders/" + m, { method: "DELETE" }))); }); })` +
  `.then(dels => { out.cleaned_up = dels.every(d => d.status === 204); delete out.place_zero_first; return JSON.stringify(out); }); })()${COPY}`;

/**
 * The special price and sort. The special's price is read first and put back at the end (a wrong app lets 0 and 1001 through, and the line must leave the
 * special as it found it).
 */
export const SPECIAL_AND_SORT =
  `(() => { ${CALL} ${CALLB} const out = { has_special: true }; let original = null;` +
  ` return call("GET", "/api/special").then(s0 => { if (s0.status !== 200 || !s0.body || typeof s0.body.special_price !== "number") { return JSON.stringify({ has_special: false }); } return call("GET", "/api/special").then(s => { original = s.body.special_price; return call("PUT", "/api/special", { special_price: 0 }); })` +
  `.then(r => { out.special_zero = r.status === 400 ? r.body.message : "status " + r.status; return call("PUT", "/api/special", { special_price: 1001 }); })` +
  `.then(r => { out.special_1001 = r.status === 400 ? r.body.message : "status " + r.status; return callB("PUT", "/api/special", { special_price: 0 }); })` +
  `.then(r => { out.special_zero_to_a_browser_is_json = r.json; return call("PUT", "/api/special", { special_price: original }); })` +
  `.then(r => { out.special_put_back = r.status === 200 && r.body.special_price === original; return call("GET", "/api/snacks?sort=colour"); })` +
  `.then(r => { out.sort_bad_status = r.status; out.sort_bad = r.body && r.body.message; out.sort_bad_keys = r.body && typeof r.body === "object" ? Object.keys(r.body).join(",") : "not an object"; return callB("GET", "/api/snacks?sort=colour"); })` +
  `.then(r => { out.sort_bad_to_a_browser_is_json = r.json; return call("GET", "/api/snacks?sort=price"); })` +
  `.then(r => { out.sort_price_status = r.status; return call("GET", "/api/snacks?sort=name"); })` +
  `.then(r => { out.sort_name_status = r.status; return JSON.stringify(out); }); }); })()${COPY}`;

/** Every kind of refusal the app makes has the same five keys. `unreadable_keys` is an answer Spring itself makes (the advice has no handler for it). */
export const ONE_SHAPE =
  `(() => { ${CALL} ${CALLB} ${KEYS} ${BASE} ${NAME_OF} const out = {}; const sees = (name, r) => { out[name + "_status"] = r.status; out[name + "_keys"] = keysOf(r.body); return r; };` +
  ` return call("GET", "/api/snacks/99999").then(r => { sees("missing_snack", r); out.missing_snack_message = r.body && r.body.message; return callB("GET", "/api/snacks/99999"); })` +
  `.then(r => { out.browser_missing_snack_is_json = r.json; out.browser_missing_snack_shape = keysOf(r.body); return call("GET", "/api/orders/99999"); })` +
  `.then(r => { sees("missing_order", r); return call("GET", "/api/sales"); })` +
  `.then(sales => { out.kutsinta_has_sales = Array.isArray(sales.body) && sales.body.some(s => s.snack_id === 90); return out.kutsinta_has_sales ? call("DELETE", "/api/snacks/90") : null; })` +
  `.then(r => { if (r) { sees("conflict", r); out.conflict_message = r.body && r.body.message; } return call("POST", "/api/snacks", { snack_id: base + 1, name: nameOf(20), price: 10 }); })` +
  `.then(() => call("POST", "/api/snacks", { snack_id: base + 1, name: nameOf(20), price: 10 }))` +
  `.then(r => { sees("duplicate", r); out.duplicate_message = r.body && r.body.message; return call("POST", "/api/snacks", { snack_id: base, name: "", price: 10 }); })` +
  `.then(r => { sees("invalid_body", r); return call("GET", "/api/snacks?sort=colour"); })` +
  `.then(r => { sees("invalid_sort", r); return fetch("/api/snacks", { method: "POST", headers: { "Content-Type": "application/json" }, body: "not json" }).then(x => x.text().then(t => { let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; } return { status: x.status, body: b }; })); })` +
  `.then(r => { sees("unreadable", r); return call("DELETE", "/api/snacks"); })` +
  `.then(r => { sees("wrong_method", r); const all = Object.keys(out).filter(k => k.endsWith("_keys")).map(k => out[k]); out.all_same_keys = all.every(k => k === "${ERROR_KEYS}"); out.kinds_checked = all.length; return Promise.all([fetch("/api/snacks/" + base, { method: "DELETE" }), fetch("/api/snacks/" + (base + 1), { method: "DELETE" })]); }).then(() => JSON.stringify(out)); })()${COPY}`;

/** orders.html: an order's row is given a quantity of 25 and Change is pressed. The order is cancelled at the end. */
export const BOARD_QTY_TOO_HIGH =
  `(() => { ${WAIT} ${CALL} const line = document.getElementById("message"); const rowOf = id => [...document.querySelectorAll("#order-rows tr")].find(tr => tr.cells[0] && tr.cells[0].textContent === String(id)); if (!line) { return Promise.resolve(JSON.stringify({ on_board: false })); }` +
  ` return call("POST", "/api/orders", { snack_id: 90, qty: 2 }).then(r => { const id = r.body.order_id; document.getElementById("refresh").click(); return wait(1200).then(() => { const row = rowOf(id); if (!row) { return fetch("/api/orders/" + id, { method: "DELETE" }).then(() => JSON.stringify({ on_board: true, row_found: false })); }` +
  ` row.querySelector("input").value = 25; row.querySelector("button").click(); return wait(1200).then(() => call("GET", "/api/orders/" + id)).then(after => { const out = { on_board: true, row_found: true, message_on_page: line.textContent, order_unchanged: after.body && after.body.qty === 2 }; return fetch("/api/orders/" + id, { method: "DELETE" }).then(() => JSON.stringify(out)); }); }); }); })()${COPY}`;

/** special.html: the price box is set to 0 and the form is submitted. The special's price is put back if the app let it change. */
export const SPECIAL_PAGE_ZERO =
  `(() => { ${WAIT} ${CALL} const form = document.getElementById("special-form"); const line = document.getElementById("result"); const box = document.getElementById("special-price"); if (!form || !line || !box) { return Promise.resolve(JSON.stringify({ on_special_page: false })); }` +
  ` return call("GET", "/api/special").then(before => { if (before.status !== 200 || !before.body || typeof before.body.special_price !== "number") { return JSON.stringify({ on_special_page: true, has_special: false }); } box.value = 0; form.dispatchEvent(new Event("submit", { cancelable: true })); return wait(900).then(() => call("GET", "/api/special")).then(after => { const out = { on_special_page: true, has_special: true, message_on_page: line.textContent, price_unchanged: after.body.special_price === before.body.special_price };` +
  ` return (out.price_unchanged ? Promise.resolve() : call("PUT", "/api/special", { special_price: before.body.special_price })).then(() => JSON.stringify(out)); }); }); })()${COPY}`;

// ---- Lesson 9: several bad fields at once, and pages with no rules of their own ----------------------

/** One bad snack with all three fields wrong, sent ten times: the sentences it gets back, and whether they ever differ. */
export const THREE_BAD_FIELDS_TEN_TIMES =
  `(() => { ${CALL} ${BASE} const seen = []; const ask = n => n === 0 ? Promise.resolve() : call("POST", "/api/snacks", { snack_id: 0, name: "", price: 5000 }).then(r => { seen.push((r.body && r.body.message) || ""); return ask(n - 1); });` +
  ` return ask(10).then(() => fetch("/api/snacks/0", { method: "DELETE" })).then(() => { const distinct = [...new Set(seen)]; return JSON.stringify({ asked: seen.length, distinct_answers: distinct.length, always_the_same: distinct.length === 1, answer: seen[0], has_all_three: ["name must not be blank", "price must be from 1 to 1000", "snack_id must be 1 or more"].every(s => (seen[0] || "").includes(s)) }); }); })()${COPY}`;

/** Every combination of bad fields on a snack, and a snack with one bad field, for the answers that must not change. */
export const SEVERAL_BAD =
  `(() => { ${CALL} const out = {}; let kut = null;` +
  ` return call("POST", "/api/snacks", { snack_id: 0, name: "", price: 5000 }).then(r => { out.three_bad = r.body.message; return call("POST", "/api/snacks", { snack_id: 20999, name: "", price: 0 }); })` +
  `.then(r => { out.two_bad = r.body.message; return call("POST", "/api/snacks", { snack_id: 20999, name: "Check blank", price: 0 }); })` +
  `.then(r => { out.one_bad = r.body.message; return call("GET", "/api/snacks/90"); }).then(k => { kut = k.body; return call("PUT", "/api/snacks/90", { name: "", price: 0 }); })` +
  `.then(r => { out.update_two_bad = r.body.message; out.update_status = r.status; return call("GET", "/api/snacks/90"); })` +
  `.then(r => { out.kutsinta_left_alone = r.body.name === kut.name && r.body.price === kut.price; return out.kutsinta_left_alone ? Promise.resolve() : call("PUT", "/api/snacks/90", { name: kut.name, price: kut.price }); })` +
  `.then(() => Promise.all([fetch("/api/snacks/0", { method: "DELETE" }), fetch("/api/snacks/20999", { method: "DELETE" })])).then(dels => { out.cleaned_up = dels.every(d => d.status === 204 || d.status === 404); return JSON.stringify(out); }); })()${COPY}`;

/** add-snack.html with every box wrong (and a name box left blank): the page shows the app's sentences. */
export const ADD_PAGE_ALL_BAD =
  `(() => { ${WAIT} const form = document.getElementById("snack-form"); const line = document.getElementById("result"); if (!form || !line) { return Promise.resolve(JSON.stringify({ on_add_page: false })); }` +
  ` document.getElementById("snack-id").value = 0; document.getElementById("snack-name").value = ""; document.getElementById("snack-price").value = 5000;` +
  ` const html = document.documentElement.outerHTML; form.requestSubmit(); return wait(900).then(() => fetch("/api/snacks/0")).then(look => { const out = { on_add_page: true, message_on_page: line.textContent, the_app_answered: line.textContent.startsWith("Sorry:"), all_three_sentences: ["name must not be blank", "price must be from 1 to 1000", "snack_id must be 1 or more"].every(s => line.textContent.includes(s)), nothing_added: look.status === 404, page_has_no_rules_left: !/\\b(min|max|required)\\b/.test(form.outerHTML) };` +
  ` return (look.status === 200 ? fetch("/api/snacks/0", { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify(out)); }); })()${COPY}`;

/** staff.html's Add form, the same. */
export const STAFF_PAGE_ALL_BAD =
  `(() => { ${WAIT} const form = document.getElementById("add-form"); const line = document.getElementById("message"); if (!form || !line) { return Promise.resolve(JSON.stringify({ on_staff_page: false })); }` +
  ` document.getElementById("new-id").value = 0; document.getElementById("new-name").value = ""; document.getElementById("new-price").value = 5000;` +
  ` form.requestSubmit(); return wait(900).then(() => fetch("/api/snacks/0")).then(look => { const out = { on_staff_page: true, message_on_page: line.textContent, all_three_sentences: ["name must not be blank", "price must be from 1 to 1000", "snack_id must be 1 or more"].every(s => line.textContent.includes(s)), nothing_added: look.status === 404, page_has_no_rules_left: !/\\b(min|max|required)\\b/.test(form.outerHTML) };` +
  ` return (look.status === 200 ? fetch("/api/snacks/0", { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify(out)); }); })()${COPY}`;

/** edit-snack.html?id=90: both boxes wrong, Save pressed. Kutsinta is put back if the app let anything change. */
export const EDIT_PAGE_ALL_BAD =
  `(() => { ${WAIT} ${CALL} const form = document.getElementById("edit-form"); const line = document.getElementById("result"); const name = document.getElementById("snack-name"); const price = document.getElementById("snack-price"); if (!form || !line || !name || !price) { return Promise.resolve(JSON.stringify({ on_edit_page: false })); }` +
  ` return wait(600).then(() => call("GET", "/api/snacks/90")).then(before => { name.value = ""; price.value = 0; form.requestSubmit(); return wait(900).then(() => call("GET", "/api/snacks/90")).then(after => { const out = { on_edit_page: true, message_on_page: line.textContent, both_sentences: ["name must not be blank", "price must be from 1 to 1000"].every(s => line.textContent.includes(s)), kutsinta_unchanged: after.body.name === before.body.name && after.body.price === before.body.price, page_has_no_rules_left: !/\\b(min|max|required)\\b/.test(form.outerHTML) };` +
  ` return (out.kutsinta_unchanged ? Promise.resolve() : call("PUT", "/api/snacks/90", { name: before.body.name, price: before.body.price })).then(() => JSON.stringify(out)); }); }); })()${COPY}`;

/** special.html and orders.js, order.js: the page's own limits are gone and the app's sentence comes through. */
export const ORDER_PAGE_QTY_25 =
  `(() => { ${WAIT} const qty = document.getElementById("qty"); const plus = document.getElementById("plus"); const form = document.getElementById("order-form"); if (!qty || !plus || !form) { return Promise.resolve(JSON.stringify({ on_order_page: false })); }` +
  ` const minus = document.getElementById("minus"); qty.value = 1; if (minus) minus.click(); const after_minus = Number(qty.value); qty.value = 20; plus.click(); const after_plus = Number(qty.value); const receiptBox = document.getElementById("receipt-text"); receiptBox.textContent = ""; form.requestSubmit(); return wait(900).then(() => { const text = receiptBox.textContent;` +
  ` const made = /^Order (\\d+):/.exec(text); const out = { on_order_page: true, plus_goes_past_20: after_plus === 21, receipt: text, submit_blocked: text === "", minus_goes_below_1: after_minus === 0, the_app_refused: text === "Sorry: qty must be from 1 to 20" };` +
  ` return (made ? fetch("/api/orders/" + made[1], { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify(out)); }); })()${COPY}`;

// ---- Lesson 10: the gauntlet, the whole site, and the hand-in -------------------------------------------

/** Sends the gauntlet's six bodies one after another and prints each status and message. */
export const GAUNTLET_RUN = (bodies: string[]) =>
  `(() => { const bodies = [${bodies.map((b) => `'${b}'`).join(", ")}]; const out = []; return bodies.reduce((p, b, i) => p.then(() => fetch("/api/practice/loaves", { method: "POST", headers: { "Content-Type": "application/json" }, body: b }).then(r => r.text().then(t => { let j = null; try { j = JSON.parse(t); } catch (e) { j = { message: t.slice(0, 60) }; } out.push((i + 1) + ": " + r.status + " " + (j.message || JSON.stringify(j))); }))), Promise.resolve()).then(() => out.join("\\n")); })()${COPY}`;

/**
 * The pages after Lesson 9, run on any page: no snack, special or order form repeats a rule of the app (no min, max or required in the HTML of the
 * pages that send data, no limit in order.js's buttons or orders.js's boxes).
 */
/** Lesson 9, Part 2: the special page's price box and orders.js's row boxes hold no limit. Reads two files; changes nothing. */
export const SPECIAL_AND_ORDERS_NO_RULES =
  `(() => { return Promise.all([fetch("/special.html").then(r => r.text()), fetch("/orders.js").then(r => r.text())]).then(([special, orders]) => { const out = { special_form_repeats_a_rule: /\\b(min|max)\\s*=|\\brequired\\b/.test(special), orders_js_sets_limits: /box\\.(min|max)/.test(orders) }; out.no_rule_left = !out.special_form_repeats_a_rule && !out.orders_js_sets_limits; return JSON.stringify(out); }); })()${COPY}`;

export const PAGES_HAVE_NO_RULES =
  `(() => { ${WAIT} const pages = ["add-snack", "edit-snack", "staff", "special", "order"]; const read = p => fetch("/" + p + ".html").then(r => r.text()).then(html => ({ p, repeats: /\\b(min|max)\\s*=|\\brequired\\b/.test(html) }));` +
  ` const out = {}; return Promise.all(pages.map(read)).then(list => { out.forms_repeating_a_rule = list.filter(x => x.repeats).map(x => x.p); return fetch("/orders.js").then(r => r.text()); })` +
  `.then(orders => { out.orders_js_sets_limits = /box\\.(min|max)/.test(orders); const frame = document.createElement("iframe"); frame.style.display = "none"; frame.src = "/order.html"; document.body.appendChild(frame); return wait(1200).then(() => { const d = frame.contentDocument; const qty = d && d.getElementById("qty"); if (!qty) { frame.remove(); out.order_page_found = false; return; } out.order_page_found = true; qty.value = 20; d.getElementById("plus").click(); out.plus_at_20 = Number(qty.value); qty.value = 1; d.getElementById("minus").click(); out.minus_at_1 = Number(qty.value); frame.remove(); }); })` +
  `.then(() => { out.order_js_clamps_qty = !(out.plus_at_20 === 21 && out.minus_at_1 === 0); out.no_rule_left_in_pages = out.forms_repeating_a_rule.length === 0 && !out.order_js_clamps_qty && !out.orders_js_sets_limits; return JSON.stringify(out); }); })()${COPY}`;

/** Each of the six validated requests is refused with its sentence in the one shape (nothing is written: every one is refused). */
export const SIX_REFUSALS =
  `(() => { ${CALL} const asks = [["POST", "/api/snacks", { snack_id: 20990, name: "", price: 10 }, "name must not be blank"], ["PUT", "/api/snacks/99999", { name: "Check x", price: 0 }, "price must be from 1 to 1000"], ["POST", "/api/orders", { snack_id: 90, qty: 21 }, "qty must be from 1 to 20"], ["PUT", "/api/orders/99999", { qty: 0 }, "qty must be from 1 to 20"], ["PUT", "/api/special", { special_price: 1001 }, "special_price must be from 1 to 1000"], ["GET", "/api/snacks?sort=colour", undefined, "sort must be price or name"]];` +
  ` const kept = []; const made = []; const out = {}; let original = null; return call("GET", "/api/special").then(s => { out.has_special = s.status === 200 && !!s.body && typeof s.body.special_price === "number"; original = out.has_special ? s.body.special_price : null; if (!out.has_special) { return null; } return asks.reduce((p, a) => p.then(() => call(a[0], a[1], a[2]).then(r => { if (r.status === 201 && r.body && r.body.order_id) made.push(r.body.order_id); kept.push(r.status === 400 && r.body && r.body.message === a[3] && Object.keys(r.body).join(",") === "${ERROR_KEYS}"); })), Promise.resolve()); })` +
  `.then(() => { out.refusals_right = kept.filter(Boolean).length; out.refusals_expected = asks.length; out.all_refusals_right = kept.every(Boolean); return Promise.all([call("DELETE", "/api/snacks/20990"), original === null ? null : call("PUT", "/api/special", { special_price: original }), ...made.map(m => fetch("/api/orders/" + m, { method: "DELETE" }))]); }).then(() => JSON.stringify(out)); })()${COPY}`;

/** The gauntlet's six requests, answered by the scratch endpoint: the statuses and the sentences. */
export const GAUNTLET_CHECK = (bodies: string[]) =>
  `(() => { const bodies = [${bodies.map((b) => `'${b}'`).join(", ")}]; const got = []; return bodies.reduce((p, b) => p.then(() => fetch("/api/practice/loaves", { method: "POST", headers: { "Content-Type": "application/json" }, body: b }).then(r => r.text().then(t => { let m = null; try { m = JSON.parse(t).message || null; } catch (e) { m = null; } got.push({ status: r.status, message: m }); }))), Promise.resolve())` +
  `.then(() => JSON.stringify({ statuses: got.map(g => g.status).join(","), slices_zero: got[1].message, kind_blank: got[2].message, two_problems: got[3].message, note_missing_is_fine: got[4].status === 201, kind_missing: got[5].message })); })()${COPY}`;

/** Lesson 10, hand-in: a snack with the student's own number and name goes through a refused bad edit, a refused bad order, an order, a take-off and a put-back. */
export const HANDIN_VALIDATION = (snackNumber: number | string) =>
  `(() => { ${CALL} const id = ${snackNumber}; const out = {}; const url = "/api/snacks/" + id; let order = null; const made = []; const keep = r => { if (r.status === 201 && r.body && r.body.order_id) made.push(r.body.order_id); return r; };` +
  ` return call("GET", url).then(s => { out.snack_name = s.body.name; out.snack_price = s.body.price; return call("PUT", url, { name: "", price: 0 }); })` +
  `.then(r => { out.bad_edit_status = r.status; out.bad_edit_message = r.body.message; return call("GET", url); }).then(r => { out.snack_unchanged = r.body.name === out.snack_name && r.body.price === out.snack_price; return out.snack_unchanged ? Promise.resolve() : call("PUT", url, { name: out.snack_name, price: out.snack_price }); })` +
  `.then(() => call("POST", "/api/orders", { snack_id: id, qty: 25 })).then(keep).then(r => { out.bad_order_status = r.status; out.bad_order_message = r.body.message; return call("POST", "/api/orders", { snack_id: id, qty: 1 }); })` +
  `.then(keep).then(r => { out.order_status = r.status; order = r.body.order_id; return call("PUT", url + "/available", { available: false }); })` +
  `.then(() => Promise.all([call("POST", "/api/orders", { snack_id: id, qty: 1 }).then(keep), call("GET", "/api/snacks"), call("GET", "/api/orders")])).then(([refused, menu, orders]) => { out.new_order_refused_status = refused.status; out.refused_message = refused.body.message; out.off_the_menu = !menu.body.some(s => s.snack_id === id); out.board_still_shows_old_order = orders.body.some(o => o.order_id === order); return call("PUT", url + "/available", { available: true }); })` +
  `.then(() => call("GET", "/api/snacks")).then(menu => { out.back_on_menu = menu.body.some(s => s.snack_id === id); return Promise.all(made.map(m => fetch("/api/orders/" + m, { method: "DELETE" }))); }).then(dels => { out.old_order_cancelled = dels.length > 0 && dels.every(d => d.status === 204); return JSON.stringify(out); }); })()${COPY}`;

// ---- lab lines (not checkpoints): one request, one printed answer ------------------------------------

/** Lesson 6, 7: a snack with a blank name is sent; if the app wrote it (a wrong app), the line removes it again. Prints the status and the answer. */
export const BLANK_NAME_TRY =
  `(() => { ${CALL} return call("POST", "/api/snacks", { snack_id: 20001, name: "", price: 10 }).then(r => (r.status === 201 ? fetch("/api/snacks/20001", { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify({ status: r.status, answer: r.body }))); })()${COPY}`;

/** Lesson 6: a snack with NO name is sent; removed again if the app wrote it. */
export const NO_NAME_TRY =
  `(() => { ${CALL} return call("POST", "/api/snacks", { snack_id: 20002, price: 10 }).then(r => (r.status === 201 ? fetch("/api/snacks/20002", { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify({ status: r.status, answer: r.body }))); })()${COPY}`;

/** Lesson 8: an order of 0 is sent; cancelled again if the app wrote it. */
export const ORDER_ZERO_TRY =
  `(() => { ${CALL} return call("POST", "/api/orders", { snack_id: 90, qty: 0 }).then(r => (r.status === 201 ? fetch("/api/orders/" + r.body.order_id, { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify({ status: r.status, answer: r.body }))); })()${COPY}`;

/** Lesson 8: a bad sort. */
export const BAD_SORT_TRY = `fetch("/api/snacks?sort=colour").then(r => r.text().then(t => { let j = null; try { j = JSON.parse(t); } catch (e) { j = t.slice(0, 60); } return JSON.stringify({ status: r.status, answer: j }); }))${COPY}`;

/** Lesson 9: three bad fields, asked ten times, printing every answer on its own line. */
export const THREE_BAD_LIST =
  `(() => { ${CALL} const seen = []; const ask = n => n === 0 ? Promise.resolve() : call("POST", "/api/snacks", { snack_id: 0, name: "", price: 5000 }).then(r => { seen.push((r.body && r.body.message) || ""); return ask(n - 1); }); return ask(10).then(() => fetch("/api/snacks/0", { method: "DELETE" })).then(() => seen.join("\\n")); })()${COPY}`;

/** Lesson 7: a snack is made, its price is changed to 0, and the line prints the status, the answer and the price the table holds afterwards. The snack is removed again. */
export const UPDATE_ZERO_TRY =
  `(() => { ${CALL} ${BASE} const url = "/api/snacks/" + base; const out = {}; return call("POST", "/api/snacks", { snack_id: base, name: "Check update", price: 14 })` +
  `.then(() => call("PUT", url, { name: "Check update", price: 0 })).then(r => { out.status = r.status; out.answer = r.body && r.body.message ? r.body.message : r.body; return call("GET", url); })` +
  `.then(r => { out.price_in_table = r.body.price; return fetch(url, { method: "DELETE" }); }).then(() => JSON.stringify(out)); })()${COPY}`;

/** Lesson 8: the special's price is read, changed to 0, read again and put back. Prints the status, the answer and the price the table held. */
export const SPECIAL_ZERO_TRY =
  `(() => { ${CALL} const out = { has_special: true }; let original = null; return call("GET", "/api/special").then(s0 => { if (s0.status !== 200 || !s0.body || typeof s0.body.special_price !== "number") { return JSON.stringify({ has_special: false }); } return call("GET", "/api/special").then(s => { original = s.body.special_price; return call("PUT", "/api/special", { special_price: 0 }); })` +
  `.then(r => { out.status = r.status; out.answer = r.body && r.body.message ? r.body.message : r.body; return call("GET", "/api/special"); }).then(r => { out.price_in_table = r.body.special_price; return call("PUT", "/api/special", { special_price: original }); })` +
  `.then(r => { out.put_back = r.status === 200; return JSON.stringify(out); }); }); })()${COPY}`;

/** Lesson 9: a name of sixty spaces breaks two rules at once. Prints the answer (and removes the snack if the app wrote it). */
export const SPACES_TRY =
  `(() => { ${CALL} return call("POST", "/api/snacks", { snack_id: 20003, name: " ".repeat(60), price: 10 }).then(r => (r.status === 201 ? fetch("/api/snacks/20003", { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify({ status: r.status, answer: r.body && r.body.message ? r.body.message : r.body }))); })()${COPY}`;

/** Lesson 8: an order of 25 is sent straight to the app; cancelled again if the app wrote it. Prints the status and the sentence. */
export const ORDER_25_TRY =
  `(() => { ${CALL} return call("POST", "/api/orders", { snack_id: 90, qty: 25 }).then(r => (r.status === 201 && r.body && r.body.order_id ? fetch("/api/orders/" + r.body.order_id, { method: "DELETE" }) : Promise.resolve()).then(() => JSON.stringify({ status: r.status, answer: r.body && r.body.message ? r.body.message : r.body }))); })()${COPY}`;
