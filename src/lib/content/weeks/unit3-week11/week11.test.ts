import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { unit3Week11 } from "./index";
import { roadmap, weeks } from "../../index";
import * as LC from "./login-commands";
import * as S from "./login-snippets";
import { EXL, PREVL, MUTL, MUTANT_ANSWERS } from "./captured-login";
import { PREVH, PREVH2, TRAPH, TRAPH2 } from "./captured-handoff";
import * as CAPT from "./captured-login";
import * as CAPH from "./captured-handoff";
import * as HC from "./handoff-commands";
import * as IDX from "./index";
import * as L1 from "./lesson1";
import * as L1B from "./lesson1-part2";
import * as L2 from "./lesson2";
import * as L2B from "./lesson2-part2";
import * as L3 from "./lesson3";
import * as L3B from "./lesson3-part2";
import * as L4 from "./lesson4";
import * as L4B from "./lesson4-part2";
import * as L5 from "./lesson5";
import * as L5B from "./lesson5-part2";
import * as L6 from "./lesson6";
import * as L6B from "./lesson6-part2";
import * as L7 from "./lesson7";
import * as L7B from "./lesson7-part2";
import * as L8 from "./lesson8";
import * as L8B from "./lesson8-part2";
import * as L9 from "./lesson9";
import * as L9B from "./lesson9-part2";
import * as L10 from "./lesson10";
import * as L10B from "./lesson10-part2";
import * as HELP from "./helpers";
import { STAFF_HTML_EDITS, OTHER_PAGE_EDITS } from "./lesson5-part2";
import { firstJsonFailure, parsePasted } from "../../../game/jsonChecks";
import type { JsonCheckGame, JsonCheckTask, LessonPlan, QuestGame, BossBattleGame } from "../../types";
import { daySteps } from "../../../lesson-steps";
import { API_JS as W10_API_JS } from "../unit3-week10/snippets";
import * as W10_COMMANDS from "../unit3-week10/validation-commands";

/**
 * Week 11 rules that the corpus-wide integrity tests can't see. The Java, SQL and pages the labs type are constants in login-snippets.ts (every stage was written to a real
 * Spring Boot 4.1.1 + MySQL 8.0 build by script); the console lines are in login-commands.ts and what a real app answered to each is in captured-login.ts. These guard what this
 * week must never contain (a real password, a hash, grading wording, a weekday), what every console line must do (never throw, ask a signed-out question with no cookie, send only
 * what cannot write on a wrong app), and that no checkpoint is cleared by the app the student ARRIVES with. Each guard is first proved able to fail, on a planted bad value.
 */

const LESSON_MODULES: Record<string, Record<string, unknown>> = { L1, L1B, L2, L2B, L3, L3B, L4, L4B, L5, L5B, L6, L6B, L7, L7B, L8, L8B, L9, L9B, L10, L10B, HELP };
const everything = JSON.stringify(unit3Week11);
/** Everything a student reads: the captured example and previous-stage answers are real data from one run and are left out. */
const prose = JSON.stringify(unit3Week11, (key, value) => (key === "example" || key === "previousStage" ? undefined : value));
const days = unit3Week11.video.days;
const EXPECTED_LESSONS = 10;
type NumberedLesson = LessonPlan & { n: number };
const lessons: NumberedLesson[] = days.flatMap((d, i) => [
  { ...d, secondLesson: undefined, n: 2 * i + 1 },
  ...(d.secondLesson ? [{ ...d.secondLesson, n: 2 * i + 2 }] : []),
]);
const lessonN = (n: number) => lessons.find((l) => l.n === n)!;
/** Lessons 1 to 5 carry the sign-in; their tasks are held to the strict previous-stage rule and their lines are the ones in login-commands.ts. */
const mine = lessons.filter((l) => l.n <= 5);

const PASSWORD_LINE = /spring\.datasource\.password=([^\\"\s]*)/g;
const BANNED = /\b(grade[sd]?|grading|attendance|absent|teacher|capstone|final project)\b/i;
/** Every password literal the course may show: made-up practice words, the published setup word, the placeholder and a too-short word a refusal is tried with. */
const ALLOWED_WORDS = new Set([...LC.FAKE_WORDS, "short", "        ", "YOUR_MYSQL_PASSWORD"]);
/** A full BCrypt hash. The only one the repository may hold is the hash of the published setup word. */
const FULL_HASH = /\$2[aby]\$\d\d\$[./A-Za-z0-9]{50,}/g;

type Block = { kind?: string; id: string; [k: string]: unknown };
const blocks = (): { lesson: number; b: Block }[] =>
  lessons.flatMap((l) => [l.warmupGame, ...(l.activities ?? []), l.game].filter(Boolean).map((b) => ({ lesson: l.n, b: b as unknown as Block })));

const checkpoints = lessons.flatMap((l) =>
  (l.activities ?? []).filter((a): a is JsonCheckGame => (a as { kind?: string }).kind === "json-check"),
);

/** True when a pasted answer is not valid JSON or fails the task's checks. */
const rejects = (answer: string, t: JsonCheckTask) => {
  const parsed = parsePasted(answer);
  return !parsed.ok || firstJsonFailure(parsed.value, t.checks) !== null;
};
/** A pasted-output task has no address and no console line: the student runs a search or a terminal command and writes what it showed into one line of JSON. */
const isPasted = (t: JsonCheckTask) => !t.url && !t.command;
/** The form such a task shows: `in this form: {"key":"N", ...}`. Every value is a placeholder, "N" for a number or WRITE… for a word. */
const formOf = (goal: string): Record<string, string> | null => {
  const m = /in this form:\s*(\{[^{}]*\})/.exec(goal);
  if (!m) return null;
  try {
    return JSON.parse(m[1]) as Record<string, string>;
  } catch {
    return null;
  }
};
/** What a student has written if they follow the form literally, or fill it lazily (0 for every N, nothing for every word). */
const literalForm = (form: Record<string, string>) => JSON.stringify(form);
const lazyForm = (form: Record<string, string>) => JSON.stringify(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === "N" ? 0 : ""])));

describe("week 11: what must never appear", () => {
  test("the guards can fail", () => {
    const planted = [..."x spring.datasource.password=hunter2 y".matchAll(PASSWORD_LINE)];
    assert.equal(planted[0]?.[1], "hunter2");
    assert.ok(BANNED.test("this is graded") && BANNED.test("ask the teacher") && BANNED.test("the capstone") && BANNED.test("your attendance"));
    assert.equal([..."$2a$10$".matchAll(FULL_HASH)].length, 0, "a bare prefix is not a hash");
    assert.equal([...("$2a$10$" + "Ab./".repeat(14).slice(0, 53)).matchAll(FULL_HASH)].length, 1, "a full hash is seen");
  });

  test("no student-facing string names the student's database or SQL connection wrongly: the schema is school and the connection is ledger, never canteen", () => {
    // the handoff schema of Lessons 8 to 10 is canteen_handoff, and the Java package is com.example.canteen: neither is the student's own schema
    const wrong = /(?<![\w.])canteen\.[A-Za-z_]+|\bcanteen (schema|connection)\b/i;
    assert.ok(wrong.test("Table 'canteen.staff' doesn't exist") && wrong.test("on the canteen schema") && wrong.test("on your canteen connection"), "the guard can fail");
    assert.ok(!wrong.test("the schema canteen_handoff") && !wrong.test("com.example.canteen.LoginController") && !wrong.test("on your ledger connection"), "the guard has no false alarms");
    assert.equal(wrong.exec(prose), null, `a wrong database name: ${wrong.exec(prose)?.[0]}`);
    assert.ok(/Table 'school\.staff' doesn't exist/.test(prose) && /ledger connection/.test(prose), "the right names are in the lessons");
  });

  test("no password line is shown except the placeholder", () => {
    for (const m of everything.matchAll(PASSWORD_LINE)) assert.equal(m[1], "YOUR_MYSQL_PASSWORD", "a datasource password line other than the placeholder");
  });

  test("student-facing copy never mentions grading, attendance, the teacher or the capstone", () => {
    const hit = BANNED.exec(everything);
    assert.equal(hit, null, `banned wording: ${hit?.[0]}`);
  });

  test("no password literal other than the documented fake ones, in any line, snippet or lesson", () => {
    const literal = /password["']?\s*[:=]\s*(?:\\?"([^"\\]+)\\?"|'([^']+)')/g;
    const planted = [...'{ password: "hunter2" }'.matchAll(literal)];
    assert.equal(planted[0]?.[1], "hunter2", "the guard can fail");
    const sources: string[] = [everything, ...Object.values(LC).filter((v): v is string => typeof v === "string")];
    for (const text of sources) {
      for (const m of text.matchAll(literal)) {
        const word = m[1] ?? m[2];
        // a JS expression such as request.password() or encoder.encode(...) is code, not a literal
        if (/[()]/.test(word) || /^[A-Za-z_]+\.[A-Za-z_]+$/.test(word)) continue;
        assert.ok(ALLOWED_WORDS.has(word) || word === "", `a password literal that is not a documented fake: ${word}`);
      }
    }
    for (const w of LC.FAKE_WORDS) assert.ok(/practice|check|change-me|wrong|PRACTICE/.test(w), `${w} does not look made-up`);
  });

  test("no real-looking hash anywhere: only the hash of the published setup word may exist in the repository's Week 11 files", () => {
    const hashes = [...everything.matchAll(FULL_HASH)].map((m) => m[0]);
    // two published values only: the setup word's (Lesson 6 on) and the practice word's (Lesson 2 repair steps); both are printed in the course on purpose
    for (const h of hashes) assert.ok(h === S.SETUP_OWNER_HASH || h === S.PRACTICE_WORD_STORED, "a hash that is not one of the two published values");
    for (const name of ["EXL", "PREVL", "MUTL"] as const) {
      const set: Record<string, string> = name === "EXL" ? EXL : name === "PREVL" ? PREVL : MUTL;
      for (const [k, v] of Object.entries(set)) assert.equal([...v.matchAll(FULL_HASH)].length, 0, `${name}.${k} holds a hash`);
    }
  });

  test("no JSON example, previous-stage answer or mutant answer contains password_hash or the word password as a key", () => {
    const sets: [string, string][] = [
      ...Object.entries(EXL).map(([k, v]): [string, string] => [`EXL.${k}`, v]),
      ...Object.entries(PREVL).map(([k, v]): [string, string] => [`PREVL.${k}`, v]),
      ...Object.entries(MUTL).map(([k, v]): [string, string] => [`MUTL.${k}`, v]),
    ];
    assert.ok(sets.length >= 40);
    assert.ok(/password_hash/.test('{"password_hash":"x"}'), "the guard can fail");
    for (const [name, v] of sets) assert.ok(!/password_hash|"password"/.test(v), `${name} holds a password or a hash key`);
    // a hash-returning mutant is allowed to say so in its KEYS (the line reports the keys, never the answer), but never to hold a hash value
    for (const [m, runs] of Object.entries(MUTANT_ANSWERS)) for (const [k, v] of Object.entries(runs)) assert.equal([...v.matchAll(FULL_HASH)].length, 0, `mutant ${m}.${k} holds a hash`);
  });

  test("no checkpoint asks for a password: no goal or hint mentions one, and no prompt invites application.properties", () => {
    const asks = /\b(type|enter|paste|send|share|give)\b[^.]{0,30}\bpassword\b/i;
    assert.ok(asks.test("Paste your password into the box") && !asks.test("run this line"), "the guard can fail");
    for (const g of checkpoints) {
      for (const t of g.tasks) {
        if (mine.some((l) => (l.activities ?? []).includes(g))) assert.ok(!/password/i.test(t.goal), `${g.id}: a goal mentions a password: ${t.goal.slice(0, 80)}`);
        assert.ok(!asks.test(t.goal), `${g.id}: a goal asks for a password: ${t.goal.slice(0, 80)}`);
        assert.ok(!asks.test(t.hint ?? ""), `${g.id}: a hint asks for a password`);
      }
      assert.ok(!asks.test(g.intro), `${g.id}: the intro asks for a password`);
    }
    const invites = /the line you changed|paste (the |your )?(whole )?(file )?application\.properties|paste (the |your )?password/i;
    assert.ok(invites.test("Paste your application.properties"));
    const prompts: string[] = [];
    for (const { b } of blocks()) {
      for (const m of (b.missions as { input?: string }[] | undefined) ?? []) if (m.input) prompts.push(m.input);
      if (typeof b.submit === "string") prompts.push(b.submit);
      if (b.kind === "upload") prompts.push(...(b.steps as string[]), String(b.proves));
    }
    for (const l of lessons) prompts.push(...(typeof l.practice === "string" ? [l.practice] : l.practice.steps));
    assert.ok(prompts.length > 20);
    for (const p of prompts) {
      assert.ok(!invites.test(p), `a prompt invites the password: ${p.slice(0, 100)}`);
      assert.ok(!asks.test(p), `a prompt asks for a password: ${p.slice(0, 100)}`);
      if (/application\.properties/.test(p)) assert.ok(/never|not |n't|close/i.test(p), `a prompt mentions application.properties without a warning: ${p.slice(0, 100)}`);
    }
  });

  test("nothing outside the scope is taught: no Spring Security filter chain, JPA, JWT, and no Bean Validation or advice class built anew", () => {
    const always = /@Entity|JpaRepository|CrudRepository|SecurityFilterChain|@EnableWebSecurity|spring-boot-starter-security|\baxios\b|\bReact\b|\bJWT\b/;
    assert.ok(always.test("extends JpaRepository<Snack, Integer>") && always.test("@EnableWebSecurity"));
    const strip = (k: string, v: unknown) => (k === "watchNotes" || k === "note" || k === "intro" || k === "hint" || k === "explain" ? undefined : v);
    const outside = JSON.stringify(unit3Week11, strip);
    assert.ok(!always.test(outside), `out of scope: ${always.exec(outside)?.[0]}`);
  });
});

describe("week 11: console lines", () => {
  const lineNames = Object.entries(LC).filter(([, v]) => typeof v === "string" && (v as string).endsWith(".then(copy)")) as [string, string][];
  const fill = (line: string) => line.replace(/YOURNAME/g, "maria");

  test("every line is a valid expression that ends with .then(copy), and every checkpoint command is one of them", () => {
    assert.throws(() => new Function("(((" ), SyntaxError, "the syntax guard can fail");
    assert.ok(lineNames.length >= 18, `only ${lineNames.length} lines found`);
    for (const [name, line] of lineNames) assert.doesNotThrow(() => new Function("copy", `return ${fill(line)}`), `${name}: syntax error`);
    const known = new Set(lineNames.map(([, l]) => l));
    for (const g of checkpoints) for (const t of g.tasks) {
      if (!t.command) continue;
      assert.ok(t.command.endsWith(".then(copy)"), `${g.id}: command must end with .then(copy)`);
      assert.doesNotThrow(() => new Function("copy", `return ${fill(t.command!)}`), `${g.id}: a command has a syntax error`);
      if (mine.some((l) => (l.activities ?? []).includes(g))) assert.ok(known.has(t.command), `${g.id}: a Lesson 1-5 command is not one of login-commands.ts`);
    }
  });

  /** A tiny fake of the page: a fetch that records every request and answers what the test says, and a document with nothing in it. */
  type Req = { method: string; path: string; body: string | undefined; credentials: string; accept: string };
  const fakeFetch = (answer: (r: Req) => { status: number; text: string; type?: string }) => {
    const seen: Req[] = [];
    const fetchFn = (path: string, init: { method?: string; body?: string; credentials?: string; headers?: Record<string, string> } = {}) => {
      const r: Req = { method: init.method ?? "GET", path, body: init.body, credentials: init.credentials ?? "same-origin", accept: init.headers?.Accept ?? "" };
      seen.push(r);
      const a = answer(r);
      return Promise.resolve({ status: a.status, headers: { get: () => a.type ?? "application/json" }, text: () => Promise.resolve(a.text) });
    };
    return { fetchFn, seen };
  };
  const emptyDoc = { cookie: "", getElementById: () => null, querySelectorAll: () => [] };
  const run = (line: string, fetchFn: unknown) => {
    let out: string | undefined;
    const fn = new Function("fetch", "copy", "document", "console", "getComputedStyle", `return ${fill(line)}`);
    return Promise.resolve(fn(fetchFn, (t: string) => { out = t; }, emptyDoc, { log() {} }, () => ({ display: "block" }))).then(() => out);
  };

  test("a line never throws: an app that is off, a reply that is not JSON and an HTML page all become a JSON answer", async () => {
    const off = () => Promise.reject(new TypeError("Failed to fetch"));
    const html = fakeFetch(() => ({ status: 500, text: "<html>Whitelabel Error Page</html>", type: "text/html" }));
    const nothing = fakeFetch(() => ({ status: 204, text: "" }));
    for (const [name, line] of lineNames) {
      for (const [how, f] of [["off", off], ["html", html.fetchFn], ["empty", nothing.fetchFn]] as const) {
        const out = await run(line, f);
        assert.ok(typeof out === "string", `${name} (${how}): nothing was copied`);
        assert.doesNotThrow(() => JSON.parse(out as string), `${name} (${how}): the answer is not JSON: ${String(out).slice(0, 80)}`);
      }
    }
    // the guard can fail: a line that rejects without a catch would reject here
    await assert.rejects(Promise.reject(new Error("x")));
  });

  test("a line that needs a sign-in asks GET /api/me first and answers a plain sentence when nobody is signed in", async () => {
    const signedOut = fakeFetch((r) => (r.path === "/api/me" ? { status: 401, text: JSON.stringify({ message: "Not signed in" }) } : { status: 500, text: "{}" }));
    const needing = lineNames.filter(([n]) => ["ME_SIGNED_IN", "SESSION_ENDS", "STAFF_BAR", "ADD_PAGE_BAR", "CUSTOMER_ORDERS", "ACCOUNTS_MANAGER", "CASHIER_WALL", "CASHIER_PAGE", "MAKE_MY_CASHIER"].includes(n));
    assert.equal(needing.length, 9);
    for (const [name, line] of needing) {
      signedOut.seen.length = 0;
      const out = JSON.parse((await run(line, signedOut.fetchFn)) as string);
      assert.match(out.say, /on login\.html first, then come back to this page and run the line again/, `${name}: no sentence`);
      assert.deepEqual(signedOut.seen.map((r) => `${r.method} ${r.path}`), ["GET /api/me"], `${name}: it sent something before it knew who is signed in`);
    }
  });

  test("a line that asks what a stranger gets sends every request with no cookie", async () => {
    const strangers = ["LOGIN_SENTENCES", "ME_AND_LOGOUT_SIGNED_OUT", "WALL_SIGNED_OUT", "WALL_TRICKS", "RULES_SIGNED_OUT", "HASH_TWICE", "HASH_SIZES", "CHECK_OWNER", "CHECK_EDGES", "LOGIN_BOTH_SENTENCES"];
    for (const name of strangers) {
      const f = fakeFetch(() => ({ status: 200, text: JSON.stringify({ hash: "x", again: "y", found: true, matches: false }) }));
      await run((LC as unknown as Record<string, string>)[name], f.fetchFn);
      assert.ok(f.seen.length >= 1, `${name}: it sent too few requests`);
      for (const r of f.seen) assert.equal(r.credentials, "omit", `${name}: ${r.method} ${r.path} sends the cookie`);
    }
    // the guard can fail: a signed-in line is NOT a stranger line
    const f = fakeFetch(() => ({ status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) }));
    await run(LC.SESSION_ENDS, f.fetchFn);
    assert.ok(f.seen.some((r) => r.credentials !== "omit"));
  });

  test("a line sends nothing that could write on a wrong app, never touches snack 90 with a body, and only sends fake words", async () => {
    const seen: Req[] = [];
    for (const [name, line] of lineNames) {
      // a server that says yes to everything, signed in as the right kind of person, so every branch of the line runs
      const f = fakeFetch((r) => {
        if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "owner", role: name.startsWith("CASHIER") ? "cashier" : "manager" }) };
        if (r.path.startsWith("/api/staff/accounts") && r.method === "GET") return { status: 200, text: "[]" };
        if (r.method === "POST" && r.path === "/api/orders") return { status: 201, text: JSON.stringify({ order_id: 99 }) };
        return { status: 200, text: JSON.stringify({ hash: "x", again: "y", found: true, matches: true }) };
      });
      await run(line, f.fetchFn);
      for (const r of f.seen) seen.push(r);
      for (const r of f.seen) {
        if (r.body) {
          const b = JSON.parse(r.body);
          if (typeof b.password === "string") assert.ok(ALLOWED_WORDS.has(b.password), `${name}: sends a password that is not a fake word`);
        }
        if (r.method !== "GET" && /^\/api\/snacks\/90/.test(r.path)) assert.ok(r.method === "PUT" && r.body === "{}", `${name}: touches snack 90 with ${r.method} ${r.body}`);
        assert.ok(!(r.method === "DELETE" && /^\/api\/(snacks\/90|special)/.test(r.path)), `${name}: deletes ${r.path}`);
        if (r.method === "POST" && r.path === "/api/snacks") assert.equal(r.body, "{}", `${name}: adds a snack with a body`);
        if (r.method === "PUT" && r.path === "/api/special") assert.equal(r.body, "{}", `${name}: changes the special`);
        if (r.method === "POST" && /^\/api\/staff\/accounts/.test(r.path)) assert.ok(/^(ACCOUNTS_MANAGER|MAKE_MY_CASHIER|CASHIER_WALL)$/.test(name), `${name}: makes an account`);
      }
    }
    assert.ok(seen.length > 60, `only ${seen.length} requests were recorded`);
  });

  test("a line never signs the student out without saying so, never makes an account without removing it, and never reads or prints a password or a hash", async () => {
    for (const [name, line] of lineNames) {
      if (/\/api\/logout/.test(line) && !/ME_AND_LOGOUT_SIGNED_OUT/.test(name)) assert.ok(/this_line_signed_you_out/.test(line), `${name}: logs out without saying so`);
      if (/\/api\/staff\/accounts"/.test(line) && /"POST"/.test(line) && !/MAKE_MY_CASHIER/.test(name) && !/CASHIER_WALL/.test(name)) {
        assert.ok(/"DELETE", "\/api\/staff\/accounts\/" \+ name/.test(line) && /cleaned_up/.test(line), `${name}: makes an account and does not remove it`);
        assert.ok(/name = "check"/.test(line), `${name}: its test account is not named check…`);
      }
      assert.ok(!/document\.cookie\s*=/.test(line) && !/password_hash\s*[,)]/.test(line.replace(/\.indexOf\("password_hash"\)/g, "")), `${name}: touches a cookie or a hash`);
    }
    // the line that signs the student out says so in the sentence that introduces it
    const ends = checkpoints.flatMap((g) => g.tasks.map((t) => ({ g, t }))).find(({ t }) => t.command === LC.SESSION_ENDS)!;
    assert.ok(/SIGNS YOU OUT/.test(ends.t.goal) && /SIGNS YOU OUT|signs you out/i.test(ends.g.intro), "the introduction of the logout line does not say it signs you out");
    // the account the lab makes carries the student's own name, and the line leaves nobody else's account alone
    assert.ok(/YOURNAME/.test(LC.MAKE_MY_CASHIER) && !/"DELETE"/.test(LC.MAKE_MY_CASHIER));
  });

  test("the account line leaves no account behind even on a WRONG app that accepts everything (no role rule, no length rule)", async () => {
    const store = new Set<string>();
    const f = fakeFetch((r) => {
      if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) };
      if (r.path === "/api/staff/accounts" && r.method === "POST") { const b = JSON.parse(r.body ?? "{}"); store.add(b.username); return { status: 201, text: JSON.stringify({ username: b.username, role: b.role }) }; }
      if (r.path === "/api/staff/accounts" && r.method === "GET") return { status: 200, text: JSON.stringify([...store].map((u) => ({ username: u, role: "cashier" }))) };
      if (r.path.startsWith("/api/staff/accounts/") && r.method === "DELETE") { const had = store.delete(decodeURIComponent(r.path.split("/").pop()!)); return { status: had ? 204 : 404, text: "" }; }
      return { status: 200, text: "{}" };
    });
    const out = JSON.parse((await run(LC.ACCOUNTS_MANAGER, f.fetchFn)) as string);
    assert.deepEqual([...store], [], "the line left an account behind");
    assert.equal(out.cleaned_up, true);
    // the guard can fail: a store that never forgets would show up
    assert.ok(f.seen.filter((r) => r.method === "POST").length >= 4);
  });

  test("the account line also tries a username with a space and a capital letter and a word of eight spaces, each expecting 400; a wrong app that makes them has them removed again, and an app that refuses them is asked for no removal", async () => {
    const store = new Set<string>();
    const wrong = fakeFetch((r) => {
      if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) };
      if (r.path === "/api/staff/accounts" && r.method === "POST") { const b = JSON.parse(r.body ?? "{}"); store.add(b.username); return { status: 201, text: JSON.stringify({ username: b.username, role: b.role }) }; }
      if (r.path === "/api/staff/accounts" && r.method === "GET") return { status: 200, text: JSON.stringify([...store].map((u) => ({ username: u, role: "cashier" }))) };
      if (r.path.startsWith("/api/staff/accounts/") && r.method === "DELETE") { const had = store.delete(decodeURIComponent(r.path.split("/").pop()!)); return { status: had ? 204 : 404, text: "" }; }
      return { status: 200, text: "{}" };
    });
    const out = JSON.parse((await run(LC.ACCOUNTS_MANAGER, wrong.fetchFn)) as string);
    const posts = wrong.seen.filter((r) => r.method === "POST").map((r) => JSON.parse(r.body ?? "{}") as { username: string; password: string; role: string });
    const odd = posts.find((b) => /[A-Z]/.test(b.username) && /\s/.test(b.username));
    assert.ok(odd && /^check /.test(odd.username) && odd.password === "check-practice-1" && odd.role === "cashier", "no probe with a username that has a space and a capital letter and is otherwise valid");
    const blank = posts.find((b) => b.password === "        ");
    assert.ok(blank && /^check[0-9]+$/.test(blank.username) && blank.role === "cashier", "no probe with a word of eight spaces and an otherwise valid username");
    assert.equal(out.bad_username_status, 201, "a wrong app that accepts the name is reported as 201");
    assert.equal(out.spaces_only_password_status, 201);
    assert.deepEqual([...store], [], "the probe accounts were not removed");
    assert.equal(out.cleaned_up, true);
    // an app with both rules: 400 for both, and the line asks for no removal of them (nothing was made)
    const refusing = fakeFetch((r) => {
      if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) };
      if (r.path === "/api/staff/accounts" && r.method === "POST") { const b = JSON.parse(r.body ?? "{}"); if (b === null || /[^a-z0-9]/.test(b.username) || b.password.trim() === "" || b.password.length < 8 || b.role === "owner") return { status: 400, text: JSON.stringify({ message: "refused" }) }; if (store.has(b.username)) return { status: 409, text: JSON.stringify({ message: "Username taken is taken" }) }; store.add(b.username); return { status: 201, text: JSON.stringify({ username: b.username, role: b.role }) }; }
      if (r.path === "/api/staff/accounts" && r.method === "GET") return { status: 200, text: JSON.stringify([...store].map((u) => ({ username: u, role: "cashier" }))) };
      if (r.path.startsWith("/api/staff/accounts/") && r.method === "DELETE") { const had = store.delete(decodeURIComponent(r.path.split("/").pop()!)); return { status: had ? 204 : 404, text: "" }; }
      return { status: 200, text: "{}" };
    });
    const good = JSON.parse((await run(LC.ACCOUNTS_MANAGER, refusing.fetchFn)) as string);
    assert.equal(good.bad_username_status, 400);
    assert.equal(good.spaces_only_password_status, 400);
    assert.equal(good.cleaned_up, true);
    assert.equal(refusing.seen.filter((r) => r.method === "DELETE").length, 2, "only the made account and the unknown name are asked about");
  });

  test("the account line removes only a name it made or a name the list it just read did not hold", async () => {
    const realRandom = Math.random;
    try {
      // name, other, third and the first guess of the unknown name (which collides with a real account), then a free guess
      const draws = [0.1, 0.2, 0.3, 0, 0.5];
      Math.random = () => draws.shift() ?? 0.7;
      const store = new Set<string>(["check10000", "owner"]);
      const f = fakeFetch((r) => {
        if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) };
        if (r.path === "/api/staff/accounts" && r.method === "POST") { const b = JSON.parse(r.body ?? "{}"); if (store.has(b.username)) return { status: 409, text: JSON.stringify({ message: "taken" }) }; store.add(b.username); return { status: 201, text: JSON.stringify({ username: b.username, role: b.role }) }; }
        if (r.path === "/api/staff/accounts" && r.method === "GET") return { status: 200, text: JSON.stringify([...store].map((u) => ({ username: u, role: "cashier" }))) };
        if (r.path.startsWith("/api/staff/accounts/") && r.method === "DELETE") { const had = store.delete(decodeURIComponent(r.path.split("/").pop()!)); return { status: had ? 204 : 404, text: had ? "" : JSON.stringify({ message: "No account named" }) }; }
        return { status: 200, text: "{}" };
      });
      await run(LC.ACCOUNTS_MANAGER, f.fetchFn);
      assert.ok(store.has("check10000") && store.has("owner"), "the line removed an account it did not make");
      const deletes = f.seen.filter((r) => r.method === "DELETE").map((r) => r.path.split("/").pop());
      assert.ok(!deletes.includes("check10000") && !deletes.includes("owner") && !deletes.includes("checknobody"), `deleted ${deletes.join(",")}`);
      assert.ok(deletes.includes("check50000"), "it did not probe the unknown account with a free name");
      // when the list cannot be read it does not guess at all
      Math.random = () => 0.5;
      const blind = fakeFetch((r) => (r.path === "/api/me" ? { status: 200, text: JSON.stringify({ username: "owner", role: "manager" }) } : { status: 500, text: "{}" }));
      await run(LC.ACCOUNTS_MANAGER, blind.fetchFn);
      assert.equal(blind.seen.filter((r) => r.method === "DELETE").length, 0, "it removed something it could not confirm was its own or absent");
    } finally {
      Math.random = realRandom;
    }
  });

  test("the cashier line asks to remove one account by a made-up name it checked first, and a wall whose accounts rule is an exact match is rejected", async () => {
    const realRandom = Math.random;
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r5Cashier)!;
    // an app as a cashier meets it: `accountsRule` decides which account addresses the wall refuses with 403, anything that gets past answers as the controller would (404, nobody has that name)
    const app = (accountsRule: (path: string) => boolean, list: string[]) => fakeFetch((r) => {
      const forbidden = { status: 403, text: JSON.stringify({ timestamp: "t", status: 403, error: "Forbidden", message: "Only a manager can do this", path: r.path }) };
      if (r.path === "/api/me") return { status: 200, text: JSON.stringify({ username: "check10000000", role: "cashier" }) };
      if (r.credentials === "omit") return { status: 401, text: JSON.stringify({ message: "Sign in first" }) };
      if (r.path.startsWith("/api/staff/accounts")) {
        if (accountsRule(r.path)) return forbidden;
        if (r.method === "GET" && r.path === "/api/staff/accounts") return { status: 200, text: JSON.stringify(list.map((u) => ({ username: u, role: "cashier" }))) };
        return { status: 404, text: JSON.stringify({ message: "No account named" }) };
      }
      if (r.path === "/api/staff/snacks" || r.path === "/api/summary") return { status: 200, text: "[]" };
      if (r.path.startsWith("/api/orders")) return { status: 400, text: "{}" };
      return forbidden;
    });
    try {
      // the first draw is the signed-in name itself, the second a name the readable list holds: neither may be used
      const draws = [0, 0.25, 0.5];
      Math.random = () => draws.shift() ?? 0.7;
      const right = app((path) => path.startsWith("/api/staff/accounts"), []);
      const out = (await run(LC.CASHIER_WALL, right.fetchFn)) as string;
      assert.equal(rejects(out, task), false, `the correct wall is rejected: ${out}`);
      assert.equal(JSON.parse(out).one_account_removal_refused_403, true);
      // a wrong wall whose list IS readable: the made-up name must not be in it
      draws.splice(0, draws.length, 0, 0.25, 0.5);
      const leaky = app(() => false, ["check30000000"]);
      await run(LC.CASHIER_WALL, leaky.fetchFn);
      const removals = leaky.seen.filter((r) => r.method === "DELETE" && r.path.startsWith("/api/staff/accounts/")).map((r) => r.path);
      assert.deepEqual(removals, ["/api/staff/accounts/check50000000"], `removed ${removals.join(",")}`);
      // the exact-match wall: GET and POST to the accounts address are 403, one account's address is not
      Math.random = () => 0.5;
      const exact = app((path) => path === "/api/staff/accounts", []);
      const wrong = (await run(LC.CASHIER_WALL, exact.fetchFn)) as string;
      const shown = JSON.parse(wrong);
      assert.equal(shown.accounts_refused_403, true, "the old checks cannot tell this wall from the right one");
      assert.equal(shown.one_account_removal_refused_403, false);
      assert.equal(shown.one_account_removal_status, 404);
      assert.equal(rejects(wrong, task), true, "an exact-match accounts rule passes the cashier task");
      // the real wrong app's own answer is rejected too, and never named a real account
      assert.equal(rejects(MUTANT_ANSWERS["accounts-rule-exact-match"].r5Cashier, task), true);
      // nothing is removed when the line cannot choose a free name (every guess is the signed-in name)
      Math.random = () => 0;
      const stuck = app((path) => path.startsWith("/api/staff/accounts"), []);
      await run(LC.CASHIER_WALL, stuck.fetchFn);
      assert.equal(stuck.seen.filter((r) => r.method === "DELETE" && r.path.startsWith("/api/staff/accounts/")).length, 0, "it removed a name it could not confirm was free");
    } finally {
      Math.random = realRandom;
    }
  });

  test("the sign-in pages line RUNS api.js and login.js: a redirect below the throw, a comment, a login.js that trusts any address or an api.js that loops on login.html are all rejected", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r3Source)!;
    const files = (api: string, login: string) => fakeFetch((r) => (r.path === "/api.js" ? { status: 200, text: api, type: "text/javascript" } : r.path === "/login.js" ? { status: 200, text: login, type: "text/javascript" } : { status: 404, text: "" }));
    const verdict = async (api: string, login: string) => {
      const f = files(api, login);
      const out = (await run(LC.SIGN_IN_PAGES_SOURCE, f.fetchFn)) as string;
      assert.deepEqual([...new Set(f.seen.map((r) => r.path))].sort(), ["/api.js", "/login.js"], "the line asked for something besides the two files");
      return { out, rejected: rejects(out, task) };
    };
    const block = L3B.API_401_BLOCK;
    assert.ok(S.API_JS_V3.includes(block));
    const thrown = "    if (!response.ok) {\n      throw new Error(data.message);\n    }\n";
    assert.ok(S.API_JS_V3.includes(block + "\n" + thrown));
    assert.equal((await verdict(S.API_JS_V3, S.LOGIN_JS_V3)).rejected, false, "the finished files are rejected");
    // the wrong versions
    const afterThrow = S.API_JS_V3.replace(block + "\n" + thrown, thrown + block + "\n");
    assert.notEqual(afterThrow, S.API_JS_V3);
    assert.ok(afterThrow.includes("login.html") && afterThrow.includes("next=") && afterThrow.includes("401"), "the redirect after the throw still holds every word the old check looked for");
    assert.equal((await verdict(afterThrow, S.LOGIN_JS_V3)).rejected, true, "a redirect pasted below the throw passes");
    const noSkip = S.API_JS_V3.replace(' && !location.pathname.endsWith("login.html")', "");
    assert.notEqual(noSkip, S.API_JS_V3);
    assert.equal((await verdict(noSkip, S.LOGIN_JS_V3)).rejected, true, "an api.js that redirects from login.html passes");
    const noNext = S.LOGIN_JS_V3.replace("location.href = nextPage();", 'location.href = "staff.html"; // nextPage() with URLSearchParams and next');
    assert.notEqual(noNext, S.LOGIN_JS_V3);
    assert.equal((await verdict(S.API_JS_V3, noNext)).rejected, true, "a login.js with the words in a comment passes");
    const anyNext = S.LOGIN_JS_V3.replace(/if \(next && .*\) \{/, "if (next) {");
    assert.notEqual(anyNext, S.LOGIN_JS_V3);
    assert.equal((await verdict(S.API_JS_V3, anyNext)).rejected, true, "a login.js that trusts any address passes");
    const dropped204 = S.API_JS_V3.replace("  if (response.status === 204) {\n    return null;\n  }\n", "");
    assert.notEqual(dropped204, S.API_JS_V3);
    assert.equal((await verdict(dropped204, S.LOGIN_JS_V3)).rejected, true, "an api.js that lost its 204 passes");
    // the arriving stage (Week 10's api.js, Lesson 2's login.js) and files that do not even run
    assert.equal((await verdict(W10_API_JS, S.LOGIN_JS_V2)).rejected, true);
    assert.equal((await verdict("function (", "}{")).rejected, true);
    assert.equal((await verdict("", "")).rejected, true);
    // a student's code that goes to window.location or document.location still lands on the stand-in, not on the page
    const viaWindow = S.API_JS_V3.replace("location.href =", "window.location.href =");
    assert.equal((await verdict(viaWindow, S.LOGIN_JS_V3)).rejected, false);
  });

  test("the sign-in pages line judges every correct way of writing the two files as right, and every wrong way as wrong, by where the browser WOULD go", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r3Source)!;
    const files = (api: string, login: string) => fakeFetch((r) => (r.path === "/api.js" ? { status: 200, text: api, type: "text/javascript" } : r.path === "/login.js" ? { status: 200, text: login, type: "text/javascript" } : { status: 404, text: "" }));
    const verdict = async (api: string, login: string) => {
      const f = files(api, login);
      const out = (await run(LC.SIGN_IN_PAGES_SOURCE, f.fetchFn)) as string;
      assert.deepEqual([...new Set(f.seen.map((r) => r.path))].sort(), ["/api.js", "/login.js"], "the line asked for something besides the two files");
      return { out, rejected: rejects(out, task), keys: JSON.parse(out) as Record<string, boolean | string> };
    };
    const failing = (v: { keys: Record<string, boolean | string> }) => Object.entries(v.keys).filter(([k, x]) => x === false || (k === "login_js_followed" && x !== "nothing")).map(([k, x]) => (typeof x === "string" ? `${k}: ${x}` : k));
    const GO = 'location.href = "login.html?next=" + encodeURIComponent(location.pathname + location.search);';
    assert.ok(S.API_JS_V3.includes(GO), "the course's own redirect line changed: update the variations");
    const withGo = (line: string) => S.API_JS_V3.replace(GO, line);
    // ---- correct api.js variations all pass
    const target = 'encodeURIComponent(location.pathname + location.search)';
    const apis: Record<string, string> = {
      assign: withGo(`location.assign("login.html?next=" + ${target});`),
      replace: withGo(`location.replace("login.html?next=" + ${target});`),
      windowLocation: withGo(`window.location = "login.html?next=" + ${target};`),
      windowLocationHref: withGo(`window.location.href = "login.html?next=" + ${target};`),
      bareLocation: withGo(`location = "login.html?next=" + ${target};`),
      hrefAndNewUrl: withGo('const here = new URL(location.href); location.href = "/login.html?next=" + encodeURIComponent(here.pathname + here.search);').replace('!location.pathname.endsWith("login.html")', '!location.href.includes("login.html")'),
      selfAndGlobal: withGo(`globalThis.location.href = "login.html?next=" + ${target};`),
      helper: withGo("sendToSignIn(location.pathname);").replace("function readAnswer", 'function sendToSignIn(page) {\n  var back = encodeURIComponent(page);\n  window.location.assign("login.html?next=" + back);\n}\n\nfunction readAnswer'),
      timer: withGo(`setTimeout(() => { location.href = "login.html?next=" + ${target}; }, 0);`),
      windowFetch: withGo(GO).replace(/\bfetch\(/g, "window.fetch("),
    };
    assert.ok(apis.windowFetch.includes("window.fetch("), "the window.fetch variation did not apply");
    assert.ok(apis.helper.includes("sendToSignIn"));
    for (const [name, api] of Object.entries(apis)) {
      const v = await verdict(api, S.LOGIN_JS_V3);
      assert.equal(v.rejected, false, `api.js variation ${name} is rejected: ${failing(v).join(",")}`);
    }
    // ---- correct login.js variations all pass
    const nextFn = (body: string) => S.LOGIN_JS_V3.replace(/function nextPage\(\) \{[\s\S]*?\n\}\n/, body);
    const logins: Record<string, string> = {
      course: S.LOGIN_JS_V3,
      assign: S.LOGIN_JS_V3.replace("location.href = nextPage();", "location.assign(nextPage());"),
      replace: S.LOGIN_JS_V3.replace("location.href = nextPage();", "location.replace(nextPage());"),
      windowLocation: S.LOGIN_JS_V3.replace("location.href = nextPage();", "window.location = nextPage();"),
      windowLocationHref: S.LOGIN_JS_V3.replace("location.href = nextPage();", "window.location.href = nextPage();"),
      bareLocation: S.LOGIN_JS_V3.replace("location.href = nextPage();", "location = nextPage();"),
      urlSearchParamsOfHref: S.LOGIN_JS_V3.replace("new URLSearchParams(location.search).get(\"next\")", 'new URL(location.href).searchParams.get("next")'),
      onsubmit: S.LOGIN_JS_V3.replace('form.addEventListener("submit", function (event) {', "form.onsubmit = function (event) {").replace(/\}\);$/, "};"),
      // the form found through document.forms: by name, by namedItem, by position, by dot access
      formsByName: S.LOGIN_JS_V3.replace('document.getElementById("login-form")', 'document.forms["login-form"]'),
      formsNamedItem: S.LOGIN_JS_V3.replace('document.getElementById("login-form")', 'document.forms.namedItem("login-form")'),
      formsFirst: S.LOGIN_JS_V3.replace('document.getElementById("login-form")', "document.forms[0]"),
      formsDot: S.LOGIN_JS_V3.replace('document.getElementById("login-form")', "document.forms.loginForm"),
      afterTimer: S.LOGIN_JS_V3.replace("location.href = nextPage();", "setTimeout(() => { location.href = nextPage(); }, 400);"),
      afterDomReady: `document.addEventListener("DOMContentLoaded", () => {\n${S.LOGIN_JS_V3}\n});`,
      // a different way of staying on the site: compare the resolved origin instead of reading the shape
      originCompare: `const f = document.querySelector("form");\nconst msg = document.getElementById("result");\nconst safe = (raw) => {\n  try {\n    const u = new URL(raw, window.location.origin);\n    return u.origin === window.location.origin && u.pathname.endsWith(".html") ? u.pathname + u.search : "staff.html";\n  } catch (e) {\n    return "staff.html";\n  }\n};\nf.addEventListener("submit", async (ev) => {\n  ev.preventDefault();\n  try {\n    const who = await apiSend("POST", "/api/login", { username: document.getElementById("username").value, password: document.getElementById("password").value });\n    msg.textContent = "Signed in as " + who.username;\n    window.location.href = safe(new URL(location.href).searchParams.get("next") || "");\n  } catch (err) {\n    msg.textContent = "Sorry: " + err.message;\n  }\n});`,
      // the lesson's allow-rule without its end anchor: still only a plain page name of this site at the start, so everything it returns stays on this site
      allowRuleWithoutEndAnchor: S.LOGIN_JS_V3.replace(/if \(next && .*\) \{/, "if (next && /^\\/[a-z0-9-]+\\.html(\\?[a-z0-9=&]*)?/.test(next)) {"),
      // origin comparison with the URL parser, trusting the address as typed (a same-site address of any shape is fine: where on this site a sign-in lands is not judged)
      originViaParser: nextFn('function nextPage() {\n  const next = new URLSearchParams(location.search).get("next");\n  try {\n    if (next && new URL(next, location.href).origin === location.origin) {\n      return next;\n    }\n  } catch (e) {}\n  return "staff.html";\n}\n'),
      originViaParserAndHtml: nextFn('function nextPage() {\n  const next = new URLSearchParams(location.search).get("next");\n  try {\n    const u = new URL(next, location.href);\n    if (u.origin === location.origin && u.pathname.endsWith(".html")) {\n      return next;\n    }\n  } catch (e) {}\n  return "staff.html";\n}\n'),
      originViaParserResolved: nextFn('function nextPage() {\n  const next = new URLSearchParams(location.search).get("next") || "";\n  const u = new URL(next, location.origin);\n  return next && u.origin === location.origin ? u.pathname + u.search : "staff.html";\n}\n'),
      stripThenParseOrigin: nextFn('function nextPage() {\n  const next = (new URLSearchParams(location.search).get("next") || "").replace(/[\\t\\n\\r]/g, "");\n  try {\n    if (next && new URL(next, location.href).origin === location.origin) {\n      return next;\n    }\n  } catch (e) {}\n  return "staff.html";\n}\n'),
      // no apiSend at all: its own fetch
      ownFetch: S.LOGIN_JS_V3.replace(/apiSend\("POST", "\/api\/login", \{[\s\S]*?\}\)\n/, 'window.fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "u", password: "p" }) }).then(r => r.json())\n'),
    };
    assert.ok(logins.ownFetch.includes("window.fetch"), "the ownFetch variation did not apply");
    for (const k of ["formsByName", "formsNamedItem", "formsFirst", "formsDot"]) assert.notEqual(logins[k], S.LOGIN_JS_V3, `${k} did not apply`);
    for (const [name, login] of Object.entries(logins)) {
      const v = await verdict(S.API_JS_V3, login);
      assert.equal(v.rejected, false, `login.js variation ${name} is rejected: ${failing(v).join(",")}`);
    }
    // ---- wrong versions are rejected, each for the probe that tells it apart
    const swap = (cond: string) => S.LOGIN_JS_V3.replace(/if \(next && .*\) \{/, `if (${cond}) {`);
    const wrongLogins: Record<string, { login: string; followed: RegExp }> = {
      "forbids :// only": { login: swap('next && !next.includes("://")'), followed: /^followed an address that starts with two slashes|^followed an address that starts with a scheme and no slashes/ },
      "starts with a slash only": { login: swap('next && next.startsWith("/")'), followed: /^followed an address that starts with two slashes/ },
      "the three-case blacklist (://, //, /\\)": { login: swap('next && !next.includes("://") && !next.startsWith("//") && !next.startsWith("/\\\\")'), followed: /^followed an address that starts with a scheme and no slashes/ },
      "the same plus javascript:": { login: swap('next && !next.includes("://") && !next.startsWith("//") && !next.startsWith("/\\\\") && !next.startsWith("javascript:")'), followed: /^followed an address that starts with a scheme and no slashes/ },
      "lower-cases and checks a scheme list, forgets the tab": { login: swap('next && ["http:", "https:", "javascript:", "data:", "vbscript:", "file:", "//", "/\\\\", "\\\\"].every(bad => !next.trim().toLowerCase().startsWith(bad)) && next.trim().startsWith("/")'), followed: /^followed an address with a (tab|line break|carriage return) between its first two slashes/ },
      "trusts any value": { login: swap("next"), followed: /^followed a full address of another site \(http\)/ },
      "compares only the host name": { login: swap("next && new URL(next, location.href).hostname === location.hostname"), followed: /^followed an address of this very site with another port/ },
      "compares the start of the address with the origin": { login: swap('next && (next.startsWith(location.origin) || /^\\/[a-z0-9-]+\\.html$/.test(next))'), followed: /^followed an address of this very site with another port/ },
    };
    for (const [name, w] of Object.entries(wrongLogins)) {
      assert.notEqual(w.login, S.LOGIN_JS_V3, `${name} did not apply`);
      const v = await verdict(S.API_JS_V3, w.login);
      assert.equal(v.rejected, true, `${name} passes`);
      assert.equal(v.keys.login_js_never_sends_you_elsewhere, false, `${name}: the battery did not catch it`);
      assert.match(String(v.keys.login_js_followed), w.followed, `${name}: followed names the wrong kind: ${v.keys.login_js_followed}`);
      assert.equal(v.keys.login_js_goes_back_to_the_page, name === "trusts any value" || true, `${name}: a page of this site is still followed`);
    }
    {
      const good2 = await verdict(S.API_JS_V3, S.LOGIN_JS_V3);
      assert.equal(good2.keys.login_js_never_sends_you_elsewhere, true);
      assert.equal(good2.keys.login_js_followed, "nothing");
      // the stand-in page changed (document.forms by name and by index): the answers for the course's own files are still the captured ones
      assert.deepEqual(JSON.parse(good2.out), JSON.parse(EXL.r3Source), "the finished files no longer give the captured answer");
      assert.deepEqual(JSON.parse((await verdict(W10_API_JS, S.LOGIN_JS_V2)).out), JSON.parse(PREVL.r3Source), "the arriving files no longer give the captured answer");
      const names = Object.keys(good2.keys).filter((k) => k.startsWith("login_js_"));
      assert.deepEqual(names.sort(), ["login_js_followed", "login_js_goes_back_to_the_page", "login_js_goes_to_staff_without_next", "login_js_never_sends_you_elsewhere", "login_js_runs", "login_js_stops_the_browser_submitting_the_form"]);
      // the answer never prints a list of what to forbid
      assert.ok(!/javascript|vbscript|data:|file:/i.test(good2.out), "the passing answer lists schemes");
    }
    // a login.js that strips tabs and line breaks first and then reads the address with the URL parser is right too
    const stripThenParse = S.LOGIN_JS_V3.replace(/function nextPage\(\) \{[\s\S]*?\n\}\n/, 'function nextPage() {\n  const next = (new URLSearchParams(location.search).get("next") || "").replace(/[\\t\\n\\r]/g, "").trim();\n  try {\n    const u = new URL(next, location.origin);\n    if (u.origin === location.origin && /^\\/[a-z0-9-]+\\.html$/.test(u.pathname) && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\\\")) {\n      return u.pathname + u.search;\n    }\n  } catch (e) {}\n  return "staff.html";\n}\n');
    assert.notEqual(stripThenParse, S.LOGIN_JS_V3);
    {
      const v = await verdict(S.API_JS_V3, stripThenParse);
      assert.equal(v.rejected, false, `a strip-then-parse login.js is rejected: ${failing(v).join(",")}`);
    }
    // the redirect placed after the throw, words only in a comment, a loop on the sign-in page, a lost 204
    const block = L3B.API_401_BLOCK;
    const thrown = "    if (!response.ok) {\n      throw new Error(data.message);\n    }\n";
    const afterThrow = S.API_JS_V3.replace(block + "\n" + thrown, thrown + block + "\n");
    assert.notEqual(afterThrow, S.API_JS_V3);
    assert.equal((await verdict(afterThrow, S.LOGIN_JS_V3)).keys.api_js_sends_a_401_to_login, false, "a redirect after the throw passes");
    const wordsInComment = S.API_JS_V3.replace(block, '    // if (response.status === 401 && !location.pathname.endsWith("login.html")) { location.href = "login.html?next=" + encodeURIComponent(location.pathname); }');
    assert.notEqual(wordsInComment, S.API_JS_V3);
    assert.equal((await verdict(wordsInComment, S.LOGIN_JS_V3)).keys.api_js_sends_a_401_to_login, false, "words in a comment pass");
    const loops = S.API_JS_V3.replace(' && !location.pathname.endsWith("login.html")', "");
    assert.equal((await verdict(loops, S.LOGIN_JS_V3)).keys.api_js_leaves_the_sign_in_page_alone, false, "a loop on the sign-in page passes");
    const lost204 = S.API_JS_V3.replace("  if (response.status === 204) {\n    return null;\n  }\n", "");
    assert.notEqual(lost204, S.API_JS_V3);
    assert.equal((await verdict(lost204, S.LOGIN_JS_V3)).keys.api_js_still_handles_204, false, "a lost 204 passes");
    const forgetsPage = S.API_JS_V3.replace("encodeURIComponent(location.pathname + location.search)", '"x"');
    assert.equal((await verdict(forgetsPage, S.LOGIN_JS_V3)).keys.api_js_remembers_the_page, false);
    // a redirect to ANOTHER site is not "login.html"
    const elsewhere = withGo('location.href = "https://other.example/login.html?next=" + ' + target + ";");
    assert.equal((await verdict(elsewhere, S.LOGIN_JS_V3)).keys.api_js_sends_a_401_to_login, false);
    // ---- where api.js sends the browser must NAME the page, written the way login.js trusts it, and the two files together must bring the person back
    const trip = (v: { keys: Record<string, boolean | string> }) => v.keys.api_js_remembers_the_page === true && v.keys.api_js_and_login_js_return_to_the_page === true;
    const good = await verdict(S.API_JS_V3, S.LOGIN_JS_V3);
    assert.equal(trip(good), true, "the course's own pair does not make the trip");
    const wrongNext: Record<string, string> = {
      noNext: withGo('location.href = "login.html";'),
      emptyNext: withGo('location.href = "login.html?next=";'),
      wrongKey: withGo('location.href = "login.html?page=" + ' + target + ";"),
      searchOnly: withGo('location.href = "login.html?next=" + encodeURIComponent(location.search);'),
      fullAddress: withGo('location.href = "login.html?next=" + encodeURIComponent(location.href);'),
      fullAddressByOrigin: withGo('location.href = "login.html?next=" + encodeURIComponent(location.origin + location.pathname);'),
      withoutSlash: withGo('location.href = "login.html?next=" + encodeURIComponent(location.pathname.slice(1));'),
      otherPage: withGo('location.href = "login.html?next=" + encodeURIComponent("/staff.html");'),
    };
    for (const [name, api] of Object.entries(wrongNext)) {
      assert.notEqual(api, S.API_JS_V3, `${name} did not apply`);
      const v = await verdict(api, S.LOGIN_JS_V3);
      assert.equal(v.rejected, true, `api.js without a good next (${name}) passes`);
      assert.equal(v.keys.api_js_remembers_the_page, false, `${name}: remembers the page`);
      assert.equal(v.keys.api_js_and_login_js_return_to_the_page, false, `${name}: the trip ends on the page it started from`);
      assert.equal(v.keys.api_js_sends_a_401_to_login, true, `${name}: it did go to login.html`);
    }
    // the forms login.js accepts are accepted (not encoded, only the path, a search kept)
    for (const [name, line] of Object.entries({
      unencoded: 'location.href = "login.html?next=" + location.pathname;',
      pathOnly: 'location.href = "login.html?next=" + encodeURIComponent(location.pathname);',
      absoluteLoginPage: 'location.href = "/login.html?next=" + encodeURIComponent(location.pathname + location.search);',
    })) {
      const v = await verdict(withGo(line), S.LOGIN_JS_V3);
      assert.equal(v.rejected, false, `a correct next (${name}) is rejected: ${failing(v).join(",")}`);
      assert.equal(trip(v), true, name);
    }
    // a 403 stays on the page; an api.js that also redirects on a 403 is refused for it alone
    assert.equal(good.keys.api_js_keeps_a_403_on_the_page, true);
    const on403 = S.API_JS_V3.replace("response.status === 401 &&", "(response.status === 401 || response.status === 403) &&");
    assert.notEqual(on403, S.API_JS_V3);
    const v403 = await verdict(on403, S.LOGIN_JS_V3);
    assert.equal(v403.rejected, true, "an api.js that redirects on a 403 passes");
    assert.equal(v403.keys.api_js_keeps_a_403_on_the_page, false);
    assert.equal(v403.keys.api_js_sends_a_401_to_login, true);
    // a promise that never settles after the redirect still gets an answer, within a few seconds, and counts as the navigation it recorded
    const hangs = withGo(GO + "\n      return new Promise(function () {});");
    assert.notEqual(hangs, S.API_JS_V3);
    const began = Date.now();
    const vh = await verdict(hangs, S.LOGIN_JS_V3);
    assert.ok(Date.now() - began < 2500, "the line took too long to answer");
    assert.equal(vh.rejected, false, `a never-settling promise after the redirect is rejected: ${failing(vh).join(",")}`);
    // ... but an api.js whose helpers never answer a 204 or a good answer is still refused, and the line still answers
    const stuck = S.API_JS_V3.replace("  if (response.status === 204) {\n    return null;\n  }\n", "  if (response.status === 204) {\n    return new Promise(function () {});\n  }\n");
    assert.notEqual(stuck, S.API_JS_V3);
    const vs = await verdict(stuck, S.LOGIN_JS_V3);
    assert.equal(vs.keys.api_js_still_handles_204, false, "a 204 that never settles passes");
    assert.equal(vs.rejected, true);
    // login.js written with named controls or FormData works with the stand-in form
    const fields = S.LOGIN_JS_V3.replace('document.getElementById("username").value', "form.username.value").replace('document.getElementById("password").value', "form.password.value");
    const viaElements = S.LOGIN_JS_V3.replace('document.getElementById("username").value', "form.elements.username.value").replace('document.getElementById("password").value', 'form.elements["password"].value');
    const bodyOf = /\{\n    username:[\s\S]*?\n  \}\)/;
    assert.ok(bodyOf.test(S.LOGIN_JS_V3));
    const formDataAll = S.LOGIN_JS_V3.replace(bodyOf, "Object.fromEntries(new FormData(form)))");
    const formDataGet = S.LOGIN_JS_V3.replace(bodyOf, '{ username: new FormData(form).get("username"), password: new FormData(form).get("password") })');
    const queryForm = S.LOGIN_JS_V3.replace('document.getElementById("login-form")', 'document.querySelector("form")').replace('document.getElementById("username").value', 'form.username.value').replace('document.getElementById("password").value', 'form.password.value');
    // a login.js that listens for the form's submit in another way, or for a click on the button, is judged by what it does
    const listener = 'form.addEventListener("submit", function (event) {';
    assert.ok(S.LOGIN_JS_V3.includes(listener));
    const closeIt = (src: string) => src.replace(/\}\);$/, "};");
    const onSubmit = closeIt(S.LOGIN_JS_V3.replace(listener, "form.onsubmit = function (event) {"));
    const clickButton = S.LOGIN_JS_V3.replace(listener, 'document.querySelector("button").addEventListener("click", function (event) {');
    const clickById = S.LOGIN_JS_V3.replace(listener, 'document.getElementById("sign-in-button").addEventListener("click", function (event) {');
    const onClick = closeIt(S.LOGIN_JS_V3.replace(listener, 'document.querySelector("button[type=submit]").onclick = function (event) {'));
    const clickViaForm = S.LOGIN_JS_V3.replace(listener, 'form.querySelector("button").addEventListener("click", function (event) {');
    for (const [name, login] of Object.entries({ fields, viaElements, formDataAll, formDataGet, queryForm, onSubmit, clickButton, clickById, onClick, clickViaForm })) {
      assert.notEqual(login, S.LOGIN_JS_V3, `${name} did not apply`);
      const v = await verdict(S.API_JS_V3, login);
      assert.equal(v.rejected, false, `login.js style ${name} is rejected: ${failing(v).join(",")}`);
    }
  });

  test("the sign-in pages line runs a login.js that listens for the button's click, and still refuses a click handler that goes to another site or a script that listens for nothing", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r3Source)!;
    const verdict = async (login: string) => {
      const f = fakeFetch((r) => (r.path === "/api.js" ? { status: 200, text: S.API_JS_V3, type: "text/javascript" } : r.path === "/login.js" ? { status: 200, text: login, type: "text/javascript" } : { status: 404, text: "" }));
      const out = (await run(LC.SIGN_IN_PAGES_SOURCE, f.fetchFn)) as string;
      return { out, keys: JSON.parse(out) as Record<string, boolean | string>, rejected: rejects(out, task) };
    };
    const listener = 'form.addEventListener("submit", function (event) {';
    const asClick = S.LOGIN_JS_V3.replace(listener, 'document.querySelector("button").addEventListener("click", function (event) {');
    assert.notEqual(asClick, S.LOGIN_JS_V3);
    const ok = await verdict(asClick);
    assert.equal(ok.rejected, false, ok.out);
    assert.equal(ok.keys.login_js_runs, true);
    assert.equal(ok.keys.login_js_goes_back_to_the_page, true);
    assert.equal(ok.keys.login_js_goes_to_staff_without_next, true);
    // the same click handler with a bad rule for next is judged by where it goes: it is rejected on the battery, not on "runs"
    const trusting = asClick.replace(/if \(next && .*\) \{/, "if (next) {");
    assert.notEqual(trusting, asClick);
    const bad = await verdict(trusting);
    assert.equal(bad.keys.login_js_runs, true);
    assert.equal(bad.keys.login_js_never_sends_you_elsewhere, false);
    assert.equal(bad.rejected, true);
    // a click handler that never goes back to the page is refused for that
    const noBack = await verdict(asClick.replace("location.href = nextPage();", 'location.href = "staff.html";'));
    assert.equal(noBack.keys.login_js_goes_back_to_the_page, false);
    assert.equal(noBack.rejected, true);
    // a script that listens for neither is not run, and the answer says so
    const neither = await verdict(S.LOGIN_JS_V3.replace(listener, "function neverCalled(event) {").replace(/\}\);$/, "}"));
    assert.equal(neither.keys.login_js_runs, false);
    assert.equal(neither.rejected, true);
    // a handler that does not cancel the browser's own form submission would reload the page in a real click: refused for that alone, whichever way it listens
    const cancel = "  event.preventDefault();\n";
    assert.ok(S.LOGIN_JS_V3.includes(cancel));
    const closeWith = (src: string, end: string) => src.replace(/\}\);$/, end);
    const stopsKey = (v: { keys: Record<string, boolean | string> }) => v.keys.login_js_stops_the_browser_submitting_the_form;
    for (const [name, login] of Object.entries({
      submitNoCancel: S.LOGIN_JS_V3.replace(cancel, ""),
      clickNoCancel: asClick.replace(cancel, ""),
      onsubmitNoCancel: closeWith(S.LOGIN_JS_V3.replace(listener, "form.onsubmit = function (event) {").replace(cancel, ""), "};"),
      onclickNoCancel: closeWith(S.LOGIN_JS_V3.replace(listener, 'document.querySelector("button").onclick = function (event) {').replace(cancel, ""), "};"),
      cancelsTooLate: S.LOGIN_JS_V3.replace(cancel, "").replace("    .catch(", "    .finally(() => event.preventDefault())\n    .catch("),
    })) {
      assert.notEqual(login, S.LOGIN_JS_V3, `${name} did not apply`);
      const v = await verdict(login);
      assert.equal(stopsKey(v), false, `${name}: ${v.out}`);
      assert.equal(v.keys.login_js_goes_back_to_the_page, true, name);
      assert.equal(v.rejected, true, `${name} passes`);
    }
    // checked on the rig with a real mouse click: a cancel after an await of something already ready still stops the browser, one after a wait for the app's answer does not (cancelsTooLate above)
    const readyAwait = S.LOGIN_JS_V3.replace(listener, 'form.addEventListener("submit", async function (event) {').replace(cancel, "  await Promise.resolve();\n  event.preventDefault();\n");
    assert.ok(readyAwait.includes("await Promise.resolve()"));
    const readyVerdict = await verdict(readyAwait);
    assert.equal(stopsKey(readyVerdict), true, readyVerdict.out);
    assert.equal(readyVerdict.rejected, false, readyVerdict.out);
    const afterAnswer = S.LOGIN_JS_V3.replace(listener, 'form.addEventListener("submit", async function (event) {').replace(cancel, "").replace("  apiSend(", "  await apiSend(").replace("    .then(me => {", "    .then(me => {\n      event.preventDefault();");
    const lateVerdict = await verdict(afterAnswer);
    assert.equal(stopsKey(lateVerdict), false, lateVerdict.out);
    assert.equal(lateVerdict.rejected, true, lateVerdict.out);
    // returning false from an onsubmit / onclick property cancels too, and so does a click listener that cancels
    for (const [name, login] of Object.entries({
      onsubmitReturnFalse: closeWith(S.LOGIN_JS_V3.replace(listener, "form.onsubmit = function (event) {").replace(cancel, ""), "  return false;\n};"),
      onclickReturnFalse: closeWith(S.LOGIN_JS_V3.replace(listener, 'document.querySelector("button").onclick = function (event) {').replace(cancel, ""), "  return false;\n};"),
    })) {
      const v = await verdict(login);
      assert.equal(stopsKey(v), true, `${name}: ${v.out}`);
      assert.equal(v.rejected, false, `${name}: ${v.out}`);
    }
    // a click listener on the window or the document is not a click on the sign-in button
    const onWindow = await verdict(S.LOGIN_JS_V3.replace(listener, 'window.addEventListener("click", function (event) {'));
    assert.equal(onWindow.keys.login_js_runs, false);
    // the message names the forms it understands
    const runsCheck = task.checks.find((c) => "path" in c && c.path === "login_js_runs");
    assert.ok(runsCheck && "message" in runsCheck && /submit/.test(runsCheck.message) && /click/.test(runsCheck.message));
  });

  test("the login-page line clicks the button when the submit did nothing, never lets the browser submit the form, and says whether the page's own handler stopped the browser", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r2LoginPage)!;
    type Ev = { type: string; defaultPrevented: boolean; preventDefault: () => void };
    type Listener = (e: Ev) => void | boolean;
    /** A small page: a form with a submit button and a line, in which a script has registered a submit and/or a click handler. A click on a submit button that is not cancelled sends a submit to the form, as a browser does. */
    const page = (mode: "submit" | "click" | "click-no-prevent" | "submit-no-prevent" | "submit-return-false" | "click-return-false" | "none" | "both" | "submit-cancel-after-await-ready" | "submit-cancel-after-timer" | "button-type-click") => {
      const log: string[] = [];
      const submits: Listener[] = [];
      const clicks: Listener[] = [];
      const line = { textContent: "" };
      const handler = (kind: string, prevent: boolean, ret?: false): Listener => (e) => {
        if (prevent) e.preventDefault();
        log.push(kind);
        line.textContent = "Sorry: Wrong username or password";
        return ret;
      };
      if (mode === "submit" || mode === "both") submits.push(handler("submit", true));
      if (mode === "click" || mode === "both") clicks.push(handler("click", true));
      if (mode === "click-no-prevent") clicks.push(handler("click", false));
      if (mode === "submit-no-prevent") submits.push(handler("submit", false));
      if (mode === "submit-return-false") submits.push(handler("submit", false, false));
      // Checked on the rig with a real mouse click: a cancel after an await of something already ready (a microtask) still stops the browser; a cancel after a timer or a network answer comes too late and the page reloads.
      if (mode === "submit-cancel-after-await-ready") submits.push((e) => { log.push("submit"); line.textContent = "Sorry: Wrong username or password"; void Promise.resolve().then(() => e.preventDefault()); });
      if (mode === "submit-cancel-after-timer") submits.push((e) => { log.push("submit"); line.textContent = "Sorry: Wrong username or password"; setTimeout(() => e.preventDefault(), 0); });
      // a page whose button is type="button" with a click listener and no submit listener at all
      if (mode === "button-type-click") clicks.push(handler("click", false));
      if (mode === "click-return-false") clicks.push(handler("click", false, false));
      /** A handler that returns false (an onsubmit/onclick property) cancels, as in a browser. */
      const fire = (list: Listener[], e: Ev) => {
        list.slice().forEach((f) => {
          if (f(e) === false) e.preventDefault();
        });
        return e.defaultPrevented;
      };
      const newEvent = (type: string): Ev => {
        const e: Ev = { type, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; } };
        return e;
      };
      let typeAttr: string | null = mode === "button-type-click" ? "button" : null;
      const form = {
        // a dispatched submit event runs the page's handlers and never submits anything
        dispatchEvent: (ev: Ev) => { if (ev.type === "submit") fire(submits, ev); return !ev.defaultPrevented; },
        // the first question asks for a submit button; a page with only a type="button" button has none, so the second question finds it
        querySelector: (sel: string) => (mode === "button-type-click" && sel.includes('type="submit"') ? null : button),
      };
      const button = {
        matches: () => mode !== "button-type-click",
        getAttribute: () => typeAttr,
        setAttribute: (_k: string, v: string) => { typeAttr = v; },
        removeAttribute: () => { typeAttr = null; },
        dispatchEvent: (ev: Ev) => {
          if (ev.type !== "click") return true;
          fire(clicks, ev);
          // a click that is not cancelled on a button that submits sends a submit to the form, and the browser goes on unless it is cancelled
          if (!ev.defaultPrevented && (typeAttr === null || typeAttr === "submit")) {
            const sub = newEvent("submit");
            if (!fire(submits, sub)) log.push("the browser submitted the form");
          }
          return !ev.defaultPrevented;
        },
      };
      const els: Record<string, unknown> = { "login-form": form, username: { value: "" }, password: { value: "" }, result: line };
      return { log, line, button: () => typeAttr, doc: { cookie: "", getElementById: (id: string) => els[id] ?? null, querySelectorAll: () => [] } };
    };
    const runPage = async (mode: Parameters<typeof page>[0], answer = { message: "Wrong username or password" }) => {
      const p = page(mode);
      const f = fakeFetch(() => ({ status: 401, text: JSON.stringify(answer) }));
      let out = "";
      const fn = new Function("fetch", "copy", "document", "console", "location", "apiSend", "Event", "MouseEvent", `return ${LC.LOGIN_PAGE}`);
      const Ev = class {
        type: string;
        defaultPrevented = false;
        constructor(type: string) { this.type = type; }
        preventDefault() { this.defaultPrevented = true; }
      };
      await fn(f.fetchFn, (t: string) => { out = t; }, p.doc, { log() {} }, { pathname: "/login.html" }, () => {}, Ev, Ev);
      return { ...p, out, keys: JSON.parse(out) as Record<string, unknown>, rejected: rejects(out, task) };
    };
    const submit = await runPage("submit");
    assert.deepEqual(submit.log, ["submit"], "a submit listener must be run once, and the button must not be clicked");
    assert.equal(submit.keys.the_form_did_something, true);
    assert.equal(submit.keys.the_page_stops_the_browser_submitting_the_form, true);
    assert.equal(submit.rejected, false, submit.out);
    const click = await runPage("click");
    assert.deepEqual(click.log, ["click"], "a click listener is run through one click");
    assert.equal(click.keys.the_form_did_something, true);
    assert.equal(click.keys.the_page_stops_the_browser_submitting_the_form, true);
    assert.equal(click.rejected, false, click.out);
    assert.equal(click.button(), null, "the button's type attribute was put back");
    // a handler that returns false (onsubmit / onclick style) cancels, as it does in a browser
    for (const mode of ["submit-return-false", "click-return-false"] as const) {
      const r = await runPage(mode);
      assert.equal(r.keys.the_page_stops_the_browser_submitting_the_form, true, mode);
      assert.equal(r.rejected, false, `${mode}: ${r.out}`);
    }
    // a submit or click listener that does NOT cancel would let the browser send the form itself and reload the page: refused for that alone, and the line itself never lets the form go
    for (const mode of ["submit-no-prevent", "click-no-prevent"] as const) {
      const loose = await runPage(mode);
      assert.equal(loose.keys.the_form_did_something, true, mode);
      assert.equal(loose.keys.the_page_stops_the_browser_submitting_the_form, false, mode);
      assert.equal(loose.rejected, true, `${mode} passes: ${loose.out}`);
      assert.ok(!loose.log.includes("the browser submitted the form"), `${mode}: the line let the browser submit the form`);
      assert.equal(loose.button(), null, `${mode}: the button's type attribute was put back`);
    }
    // a late cancel is judged as a real click judges it: after an await of something ready it counts, after a timer it does not
    const lateReady = await runPage("submit-cancel-after-await-ready");
    assert.equal(lateReady.keys.the_page_stops_the_browser_submitting_the_form, true, lateReady.out);
    assert.equal(lateReady.rejected, false, lateReady.out);
    const lateTimer = await runPage("submit-cancel-after-timer");
    assert.equal(lateTimer.keys.the_page_stops_the_browser_submitting_the_form, false, lateTimer.out);
    assert.equal(lateTimer.rejected, true, lateTimer.out);
    // a page whose button is type="button" and has a click listener works on a real click: the line finds the button and clicks it, nothing can be submitted, the type is put back
    const typeButton = await runPage("button-type-click");
    assert.deepEqual(typeButton.log, ["click"]);
    assert.equal(typeButton.keys.the_form_did_something, true);
    assert.equal(typeButton.keys.the_page_stops_the_browser_submitting_the_form, true);
    assert.equal(typeButton.rejected, false, typeButton.out);
    assert.equal(typeButton.button(), "button");
    // a script that listens for both is run through the submit only
    assert.deepEqual((await runPage("both")).log, ["submit"]);
    // a script that listens for nothing does nothing, is not run twice, and the form is not submitted
    const none = await runPage("none");
    assert.deepEqual(none.log, [], "the browser submitted a form that has no script");
    assert.equal(none.keys.the_form_did_something, false);
    assert.equal(none.keys.the_page_stops_the_browser_submitting_the_form, false);
    assert.equal(none.rejected, true);
    // the guard can fail: a script that never writes the app's sentence is still refused after the click
    const wrongSentence = page("click");
    wrongSentence.line.textContent = "";
    assert.equal(rejects(JSON.stringify({ on_login_page: true, api_js_loaded: true, the_form_did_something: false, the_page_stops_the_browser_submitting_the_form: false, line_starts_with_sorry: false, line_shows_the_apps_sentence: false, still_on_login_page: true }), task), true);
    assert.equal(rejects(EXL.r2LoginPage, task), false);
  });

  test("the sign-in pages line is sealed: alert, document, storage, history, navigator, XMLHttpRequest, a direct fetch and the real location never reach the real page or the real app", async () => {
    const boom = (what: string) => () => {
      throw new Error(`reached the real ${what}`);
    };
    const spy = (what: string) => new Proxy({}, { get: boom(what), set: boom(what), has: boom(what) });
    const nosy = `alert("hi"); confirm("x"); prompt("x"); document.write("x"); document.cookie = "a=b"; document.title = "x";
localStorage.setItem("k", "v"); sessionStorage.setItem("k", "v"); history.pushState({}, "", "/x"); navigator.sendBeacon("/api/login");
const x = new XMLHttpRequest(); x.open("POST", "/api/login"); x.send("{}");
fetch("/api/login", { method: "POST", body: "{}" }); window.fetch("/api/logout", { method: "POST" });
window.alert("hi"); window.document.write("y"); self.localStorage.setItem("a", "b"); globalThis.history.back(); top.document.title = "z"; parent.sessionStorage.clear();
setTimeout(() => { fetch("/api/logout", { method: "POST" }); window.open("/x"); }, 10); setInterval(() => { alert("again"); }, 10);
console.log("noise");
`;
    const seen: string[] = [];
    const fetchFn = (path: string) => {
      seen.push(path);
      const text = path === "/api.js" ? S.API_JS_V3 + "\n" + nosy : path === "/login.js" ? S.LOGIN_JS_V3 + "\n" + nosy : "";
      return Promise.resolve({ status: path === "/api.js" || path === "/login.js" ? 200 : 404, headers: { get: () => "text/javascript" }, text: () => Promise.resolve(text) });
    };
    let out = "";
    const fn = new Function("fetch", "copy", "document", "console", "alert", "confirm", "prompt", "localStorage", "sessionStorage", "history", "navigator", "XMLHttpRequest", "location", "window", `return ${LC.SIGN_IN_PAGES_SOURCE}`);
    await fn(fetchFn, (t: string) => { out = t; }, spy("document"), { log() {} }, boom("alert"), boom("confirm"), boom("prompt"), spy("localStorage"), spy("sessionStorage"), spy("history"), spy("navigator"), boom("XMLHttpRequest"), spy("location"), spy("window"));
    assert.deepEqual([...new Set(seen)].sort(), ["/api.js", "/login.js"], `the real fetch was asked for ${seen.join(",")}`);
    const parsed = JSON.parse(out);
    assert.equal(parsed.reached_the_app, undefined, "the line failed while the scripts did unexpected things");
    assert.equal(parsed.api_js_runs, true);
    assert.equal(parsed.login_js_runs, true);
    // the answer is the same as for the clean files
    assert.equal(rejects(out, checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r3Source)!), false);
  });

  test("the other-pages line reads three files as text, accepts every reasonable way of marking them, and refuses a page with one mark missing", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r5Pages)!;
    assert.ok(task, "no task has the other-pages line");
    const mk = (tag: (id: string, el?: string) => string) => ({
      add: `<p class="cashier-only">Only a manager can add snacks.</p>\n${tag("snack-form")}\n</form>`,
      edit: `<p class="cashier-only">Only a manager can change snacks.</p>\n${tag("edit-form")}\n</form>\n${tag("remove", "button")}Remove</button>\n${tag("availability", "button")}On</button>`,
      special: `<p class="cashier-only">Only a manager can change the special.</p>\n${tag("special-form")}\n</form>\n${tag("remove-special", "button")}Remove</button>`,
    });
    const plain = (id: string, el = "form") => `<${el} ${el === "button" ? 'type="button" ' : ""}id="${id}" class="manager-only">`;
    const ask = async (pages: { add: string; edit: string; special: string } | Record<string, string | null>) => {
      const f = fakeFetch((r) => {
        const body = r.path === "/add-snack.html" ? pages.add : r.path === "/edit-snack.html" ? pages.edit : r.path === "/special.html" ? pages.special : null;
        return body === null || body === undefined ? { status: 404, text: "" } : { status: 200, text: `<html><body>${body}<script src="api.js"></script></body></html>`, type: "text/html" };
      });
      const out = (await run(LC.OTHER_PAGES_MARKED, f.fetchFn)) as string;
      assert.deepEqual([...new Set(f.seen.map((r) => r.path))].sort(), ["/add-snack.html", "/edit-snack.html", "/special.html"], "the line asked for something besides the three pages");
      assert.ok(f.seen.every((r) => r.method === "GET"), "the line sent something other than a read");
      return { out, rejected: rejects(out, task), keys: JSON.parse(out) as Record<string, boolean> };
    };
    const good = await ask(mk(plain));
    assert.equal(good.rejected, false, `the course's own pages are rejected: ${good.out}`);
    // reasonable variations pass: single quotes, other attribute order, extra attributes and classes, unquoted, a tag over several lines, upper case
    const variations: Record<string, (id: string, el?: string) => string> = {
      singleQuotes: (id, el = "form") => `<${el} id='${id}' class='manager-only'>`,
      classFirst: (id, el = "form") => `<${el} class="manager-only" id="${id}">`,
      extraAttributes: (id, el = "form") => `<${el} id="${id}" data-x="1" class="manager-only" ${el === "button" ? 'type="button"' : 'method="post"'} title="x">`,
      extraClass: (id, el = "form") => `<${el} id="${id}" class="box manager-only wide">`,
      unquoted: (id, el = "form") => `<${el} id=${id} class=manager-only>`,
      overLines: (id, el = "form") => `<${el}\n  id="${id}"\n  class="manager-only"\n>`,
      upper: (id, el = "form") => `<${el.toUpperCase()} ID="${id}" CLASS="manager-only">`,
    };
    for (const [name, tag] of Object.entries(variations)) {
      const v = await ask(mk(tag));
      assert.equal(v.rejected, false, `marking style ${name} is rejected: ${v.out}`);
    }
    // wrong versions: each leaves one mark out and only that page's keys fail
    const unmarked = (id: string) => (_id: string, el = "form") => (_id === id ? `<${el} id="${_id}">` : plain(_id, el));
    const wrong: Record<string, [string, Record<string, boolean>]> = {
      specialFormUnmarked: ["special_page_hides_the_manager_parts", {}],
      editRemoveUnmarked: ["edit_snack_page_hides_the_manager_parts", {}],
      editAvailabilityUnmarked: ["edit_snack_page_hides_the_manager_parts", {}],
      addFormUnmarked: ["add_snack_page_hides_the_form", {}],
    };
    const ids: Record<string, string> = { specialFormUnmarked: "special-form", editRemoveUnmarked: "remove", editAvailabilityUnmarked: "availability", addFormUnmarked: "snack-form" };
    for (const [name, [key]] of Object.entries(wrong)) {
      const v = await ask(mk(unmarked(ids[name])));
      assert.equal(v.rejected, true, `${name} passes`);
      assert.equal(v.keys[key], false, `${name}: ${key} is true`);
      assert.equal(Object.values(v.keys).filter((x) => x === false).length, 1, `${name}: more than one key fails: ${v.out}`);
    }
    // the sentence for a cashier is missing on one page
    const noSentence = mk(plain);
    noSentence.special = noSentence.special.replace(/<p class="cashier-only">.*<\/p>\n/, "");
    const ns = await ask(noSentence);
    assert.equal(ns.rejected, true);
    assert.equal(ns.keys.special_page_tells_a_cashier_why, false);
    // words that are not marks: a comment, a script, a class that only contains the word, another attribute that ends in id, a different element holding the class
    const fakes: Record<string, (id: string, el?: string) => string> = {
      comment: (id, el = "form") => `<!-- ${plain(id, el)} -->\n<${el} id="${id}">`,
      scriptText: (id, el = "form") => `<script>var t = '${plain(id, el)}';</script>\n<${el} id="${id}">`,
      notManagerOnly: (id, el = "form") => `<${el} id="${id}" class="not-manager-only">`,
      dataId: (id, el = "form") => `<${el} data-id="${id}" class="manager-only">`,
      classOnAnother: (id, el = "form") => `<div class="manager-only"></div><${el} id="${id}">`,
    };
    for (const [name, tag] of Object.entries(fakes)) {
      const v = await ask(mk(tag));
      assert.equal(v.rejected, true, `${name} passes as a mark: ${v.out}`);
    }
    // a wrapping element marked manager-only hides what is in it: the pattern the lesson taught for staff.html
    const wrapped = await ask({
      add: `<p class="cashier-only">Only a manager can add snacks.</p>\n<div class="manager-only">\n<form id="snack-form">\n</form>\n</div>`,
      edit: `<p class="cashier-only">Only a manager can change snacks.</p>\n<section class="x manager-only"><form id="edit-form"></form>\n<p><button type="button" id="remove">Remove</button> <button type="button" id="availability">On</button></p></section>`,
      special: `<p class="cashier-only">Only a manager can change the special.</p>\n<div class="manager-only"><div class="row"><form id="special-form"></form></div></div>\n<div class="manager-only"><button type="button" id="remove-special">Remove</button></div>`,
    });
    assert.equal(wrapped.rejected, false, `wrapping elements are rejected: ${wrapped.out}`);
    // ... but only when the form really is inside it: a wrapper that was closed first, or one that wraps only the heading, hides nothing
    const closedFirst = await ask({
      add: `<p class="cashier-only">Only a manager can add snacks.</p>\n<div class="manager-only"><h2>Add a snack</h2></div>\n<form id="snack-form">\n</form>`,
      edit: mk(plain).edit,
      special: mk(plain).special,
    });
    assert.equal(closedFirst.rejected, true, "a wrapper closed before the form passes");
    assert.equal(closedFirst.keys.add_snack_page_hides_the_form, false);
    const insideFormOnly = await ask({ ...mk(plain), add: `<p class="cashier-only">Only a manager can add snacks.</p>\n<form id="snack-form"><div class="manager-only"><input id="name"></div></form>` });
    assert.equal(insideFormOnly.keys.add_snack_page_hides_the_form, false, "a mark on something inside the form marks the form");
    // the sentence for a cashier needs some text: an empty element, one with only spaces or tags, passes nothing
    for (const [name, html] of Object.entries({ empty: `<p class="cashier-only"></p>`, spaces: `<p class="cashier-only">   \n </p>`, tagsOnly: `<p class="cashier-only"><b></b><br></p>`, voidTag: `<img class="cashier-only" src="x.png">` })) {
      const pages = mk(plain);
      pages.add = pages.add.replace(/<p class="cashier-only">.*<\/p>/, html);
      const v = await ask(pages);
      assert.equal(v.keys.add_snack_page_tells_a_cashier_why, false, `an empty cashier sentence (${name}) counts`);
      assert.equal(v.rejected, true);
    }
    const textInside = mk(plain);
    textInside.add = textInside.add.replace(/<p class="cashier-only">.*<\/p>/, `<div class="cashier-only"><p><b>Only</b> a manager can add snacks.</p></div>`);
    assert.equal((await ask(textInside)).rejected, false, "a cashier sentence with text in an inner element is rejected");
    // the sentence for a cashier must be seen by a cashier and must not cost a manager the form: inside a manager-only wrapper nobody ever sees it, and a cashier-only element that wraps the form hides it from the manager
    const sentenceInsideManagerOnly = mk(plain);
    sentenceInsideManagerOnly.add = sentenceInsideManagerOnly.add.replace(/<p class="cashier-only">.*<\/p>/, (m) => `<div class="manager-only">${m}</div>`);
    const hiddenSentence = await ask(sentenceInsideManagerOnly);
    assert.equal(hiddenSentence.keys.add_snack_page_tells_a_cashier_why, false, "a cashier sentence inside a manager-only wrapper passes");
    assert.equal(hiddenSentence.keys.add_snack_page_hides_the_form, true);
    assert.equal(hiddenSentence.rejected, true);
    const bothClasses = mk(plain);
    bothClasses.special = bothClasses.special.replace('<p class="cashier-only">', '<p class="cashier-only manager-only">');
    assert.equal((await ask(bothClasses)).keys.special_page_tells_a_cashier_why, false, "an element that is cashier-only and manager-only at once passes");
    const wrapsTheForm = mk(plain);
    wrapsTheForm.add = `<div class="cashier-only">Only a manager can add snacks.\n${plain("snack-form")}\n</form></div>`;
    const wrapped1 = await ask(wrapsTheForm);
    assert.equal(wrapped1.keys.add_snack_page_tells_a_cashier_why, false, "a cashier-only element that wraps the form passes");
    assert.equal(wrapped1.rejected, true);
    const wrapsAButton = mk(plain);
    wrapsAButton.edit = wrapsAButton.edit.replace(/<p class="cashier-only">.*<\/p>/, "<p class=\"cashier-only\">Only a manager can change snacks.</p>").replace(/(<button[^>]*id="availability"[^>]*>On<\/button>)/, '<span class="cashier-only">Not for you $1</span>');
    assert.equal((await ask(wrapsAButton)).keys.edit_snack_page_tells_a_cashier_why, false, "a cashier-only element that wraps one of the buttons passes");
    // a second, harmless cashier-only element after the form is fine
    const extra = mk(plain);
    extra.add += `\n<p class="cashier-only">Ask the owner.</p>`;
    assert.equal((await ask(extra)).rejected, false, "an extra cashier-only sentence after the form is rejected");
    // an unclosed <p> ends where a block element starts: a manager-only <p> left open does not enclose the form after it, a cashier-only <p> left open does not wrap it either
    const openManagerP = await ask({ ...mk(plain), add: `<p class="cashier-only">Only a manager can add snacks.</p>\n<p class="manager-only">Add a snack\n<form id="snack-form">\n</form>` });
    assert.equal(openManagerP.keys.add_snack_page_hides_the_form, false, "an unclosed manager-only paragraph is read as enclosing the form");
    const openCashierP = await ask({ ...mk(plain), add: `<p class="cashier-only">Only a manager can add snacks.\n${plain("snack-form")}\n</form>` });
    assert.equal(openCashierP.keys.add_snack_page_tells_a_cashier_why, true, "an unclosed cashier-only paragraph is read as wrapping the form");
    assert.equal(openCashierP.rejected, false);
    // ... but a div left open does enclose what follows, and so does a p that is closed only after an inline element
    const openManagerDiv = await ask({ ...mk(plain), add: `<p class="cashier-only">Only a manager can add snacks.</p>\n<div class="manager-only">Add a snack\n<form id="snack-form">\n</form>` });
    assert.equal(openManagerDiv.keys.add_snack_page_hides_the_form, true);
    const spanInP = await ask({ ...mk(plain), add: `<p class="cashier-only">Only a manager can <b>add</b> snacks.</p>\n<p class="manager-only"><b>Add a snack</b></p>\n<form id="snack-form">\n</form>` });
    assert.equal(spanInP.keys.add_snack_page_hides_the_form, false);
    // a missing page and a page that is not there at all
    assert.equal((await ask({ add: "", edit: "", special: null })).keys.special_page_hides_the_manager_parts, false);
    assert.equal((await ask({ add: null, edit: "", special: "" })).rejected, true);
  });

  test("the bar-on-every-page line also reads the three customer pages as text: none may load staff-bar.js, and a customer page that does not exist is not a failure", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r4Bars)!;
    const tag = (src: string) => `<script src="${src}"></script>`;
    const staffPage = (n: string) => `<html><body>${tag("api.js")}${tag("staff-bar.js")}${tag(`${n}.js`)}</body></html>`;
    type Customer = Record<"index" | "menu" | "order", string | null>;
    const ask = async (customer: Partial<Customer>) => {
      const pages: Customer = { index: "<html><body></body></html>", menu: `<html><body>${tag("api.js")}${tag("menu.js")}</body></html>`, order: `<html><body>${tag("api.js")}${tag("order.js")}</body></html>`, ...customer };
      const f = fakeFetch((r) => {
        const name = r.path.replace(/^\//, "").replace(/\.html$/, "");
        if (name in pages) {
          const t = pages[name as keyof Customer];
          return t === null ? { status: 404, text: "Not found", type: "text/html" } : { status: 200, text: t, type: "text/html" };
        }
        return { status: 200, text: staffPage(name), type: "text/html" };
      });
      const out = (await run(LC.PAGES_HAVE_BAR, f.fetchFn)) as string;
      assert.deepEqual([...new Set(f.seen.map((r) => r.path))].sort(), ["/add-snack.html", "/edit-snack.html", "/index.html", "/menu.html", "/order.html", "/orders.html", "/special.html"], "the line asked for something besides the seven pages");
      assert.ok(f.seen.every((r) => r.method === "GET"), "the line sent something other than a read");
      const keys = JSON.parse(out) as Record<string, boolean>;
      return { out, keys, failed: firstJsonFailure(keys, task.checks)?.path ?? null, rejected: rejects(out, task) };
    };
    // the finished app: the four staff pages have the bar, no customer page does
    const good = await ask({});
    assert.equal(good.rejected, false, good.out);
    assert.deepEqual(Object.keys(good.keys), ["add_snack_loads_the_bar", "edit_snack_loads_the_bar", "special_loads_the_bar", "orders_loads_the_bar", "home_page_has_no_bar", "menu_page_has_no_bar", "order_page_has_no_bar"]);
    // a customer page that is not there (a 404) is not a failure
    assert.equal((await ask({ index: null, menu: null, order: null })).rejected, false, "customer pages that do not exist fail the task");
    // the bar on any one customer page is refused, and the message names that page
    const wrongs: [string, keyof Customer, string, string][] = [
      ["the home page", "index", "home_page_has_no_bar", "index.html"],
      ["the menu page", "menu", "menu_page_has_no_bar", "menu.html"],
      ["the order page", "order", "order_page_has_no_bar", "order.html"],
    ];
    for (const [name, page, key, file] of wrongs) {
      const v = await ask({ [page]: `<html><body>${tag("api.js")}${tag("staff-bar.js")}${tag(`${page}.js`)}</body></html>` });
      assert.equal(v.keys[key], false, `${name} with the bar: ${key} is true`);
      assert.equal(v.rejected, true, `${name} with the bar passes`);
      assert.equal(v.failed, key);
      assert.ok(task.checks.some((c) => "path" in c && c.path === key && c.message.includes(file)), `the message for ${key} does not name ${file}`);
      // ... however the tag is written
      for (const written of ["<script src='staff-bar.js'></script>", '<script src="./staff-bar.js"></script>', '<script src="/staff-bar.js?v=2"></script>', '<SCRIPT SRC="staff-bar.js"></SCRIPT>', '<script\n  defer\n  src="staff-bar.js"\n></script>', '<script src="staff-bar.js">']) {
        assert.equal((await ask({ [page]: `<html><body>${written}</body></html>` })).keys[key], false, `${name}: ${written} is not seen`);
      }
      // ... a bar before api.js or with no api.js is still a bar on a customer page
      assert.equal((await ask({ [page]: `<html><body>${tag("staff-bar.js")}</body></html>` })).keys[key], false);
    }
    // a tag that only exists in a comment or in the text of a script, or a name that only looks like it, is not a bar tag
    for (const harmless of ["<!-- <script src=\"staff-bar.js\"></script> -->", '<script>var t = "<script src=\\"staff-bar.js\\"></script>";</script>', "<p>staff-bar.js</p>", '<script src="staff-bar.js.map"></script>', '<script src="old-staff-bar.js"></script>', '<img src="staff-bar.js">']) {
      assert.equal((await ask({ order: `<html><body>${harmless}</body></html>` })).keys.order_page_has_no_bar, true, `a harmless ${harmless} is seen as the bar`);
    }
    // the guard can fail: the arriving stage's answer (no bar on the staff pages, none on the customer pages) is still rejected, by the staff keys
    assert.equal(rejects(PREVL.r4Bars, task), true);
    // a staff page without the bar next to clean customer pages is still caught
    const lonely = fakeFetch((r) => ({ status: 200, text: `<html><body>${tag("api.js")}${tag(`${r.path.replace(/^\//, "").replace(/\.html$/, "")}.js`)}</body></html>`, type: "text/html" }));
    assert.equal(rejects((await run(LC.PAGES_HAVE_BAR, lonely.fetchFn)) as string, task), true);
    // the real build: the answer of the wrong app (the bar added to the order page) is refused on that key alone, and the finished and arriving stages hold the new keys
    const real = JSON.parse(MUTANT_ANSWERS["bar-added-to-the-order-page"].r4Bars);
    assert.equal(real.order_page_has_no_bar, false);
    assert.equal(real.orders_loads_the_bar, true);
    assert.equal(firstJsonFailure(real, task.checks)?.path, "order_page_has_no_bar");
    assert.equal(JSON.parse(EXL.r4Bars).order_page_has_no_bar, true);
    assert.equal(JSON.parse(PREVL.r4Bars).order_page_has_no_bar, true);
    // the stuck solution shows what the check asks for
    const solution = task.solution ?? "";
    assert.ok(/index\.html, menu\.html and order\.html/.test(solution) && /staff-bar\.js/.test(solution), "the solution does not say the customer pages get no bar tag");
  });

  test("the bar-on-every-page line wants api.js before both the bar and the page's own script, as real tags", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r4Bars)!;
    const page = (order: string[]) => order.map((n) => `<script src="${n}"></script>`).join("\n");
    const customerPage = { status: 200, text: '<html><body><script src="api.js"></script><script src="home.js"></script></body></html>', type: "text/html" };
    const verdict = async (order: (name: string) => string[]) => {
      const f = fakeFetch((r) => {
        const name = r.path.replace(/^\//, "").replace(/\.html$/, "");
        if (["index", "menu", "order"].includes(name)) return customerPage;
        return { status: 200, text: `<html><body>${page(order(name))}</body></html>`, type: "text/html" };
      });
      return rejects((await run(LC.PAGES_HAVE_BAR, f.fetchFn)) as string, task);
    };
    assert.equal(await verdict((n) => ["api.js", "staff-bar.js", `${n}.js`]), false, "the right order is rejected");
    assert.equal(await verdict((n) => ["staff-bar.js", "api.js", `${n}.js`]), true, "a bar listed before api.js passes");
    assert.equal(await verdict((n) => ["api.js", `${n}.js`, "staff-bar.js"]), false, "a bar after the page's own script is refused, but it only needs api.js before it");
    assert.equal(await verdict((n) => ["staff-bar.js", `${n}.js`, "api.js"]), true, "api.js after both passes");
    assert.equal(await verdict((n) => [`${n}.js`, "api.js", "staff-bar.js"]), true, "api.js after the page's own script passes");
    assert.equal(await verdict((n) => ["api.js", `${n}.js`]), true, "no bar passes");
    assert.equal(await verdict((n) => ["staff-bar.js", `${n}.js`]), true, "a page with no api.js passes");
    // the page's own script tag must be there: replaced by the bar line, or missing, or somebody else's script
    assert.equal(await verdict(() => ["api.js", "staff-bar.js"]), true, "a page whose own script tag is missing passes");
    assert.equal(await verdict(() => ["api.js", "staff-bar.js", "staff-bar.js"]), true, "an own script replaced by a second bar line passes");
    assert.equal(await verdict(() => ["api.js", "staff-bar.js", "staff.js"]), true, "another page's script in place of the page's own passes");
    // a tag only inside a comment does not count (the bar, the page's own script, api.js), nor does a script that is only named in text
    const raw = async (html: (name: string) => string) => {
      const f = fakeFetch((r) => (["/index.html", "/menu.html", "/order.html"].includes(r.path) ? customerPage : { status: 200, text: `<html><body>${html(r.path.replace(/^\//, "").replace(/\.html$/, ""))}</body></html>`, type: "text/html" }));
      return rejects((await run(LC.PAGES_HAVE_BAR, f.fetchFn)) as string, task);
    };
    const tag = (src: string) => `<script src="${src}"></script>`;
    assert.equal(await raw((n) => `${tag("api.js")}\n<!-- ${tag("staff-bar.js")} -->\n${tag(`${n}.js`)}`), true, "a bar tag only inside a comment passes");
    assert.equal(await raw((n) => `${tag("api.js")}\n${tag("staff-bar.js")}\n<!--\n${tag(`${n}.js`)}\n-->`), true, "an own script tag only inside a comment passes");
    assert.equal(await raw((n) => `<!-- ${tag("api.js")} -->\n${tag("staff-bar.js")}\n${tag(`${n}.js`)}`), true, "an api.js tag only inside a comment passes");
    assert.equal(await raw((n) => `${tag("api.js")}\n${tag("staff-bar.js")}\n<!-- never closed ${tag(`${n}.js`)}`), true, "a comment that is never closed hides what follows");
    assert.equal(await raw(() => `<p>staff-bar.js api.js</p>`), true, "words that are not tags pass");
    // a tag written inside the text of an inline script is not a tag (the bar, api.js, the page's own script)
    const inline = (written: string) => `<script>var t = "${written.replace(/"/g, '\\"')}";</script>`;
    assert.equal(await raw((n) => `${tag("api.js")}\n${inline(tag("staff-bar.js"))}\n${tag(`${n}.js`)}`), true, "a bar tag only inside a script's text passes");
    assert.equal(await raw((n) => `${tag("api.js")}\n${tag("staff-bar.js")}\n${inline(tag(`${n}.js`))}`), true, "an own script tag only inside a script's text passes");
    assert.equal(await raw((n) => `${inline(tag("api.js"))}\n${tag("staff-bar.js")}\n${tag(`${n}.js`)}`), true, "an api.js tag only inside a script's text passes");
    assert.equal(await raw((n) => `<script>\nconsole.log(1);\n</script>\n${tag("api.js")}\n${tag(`${n}.js`)}\n<script>var x = 1;</script>\n${tag("staff-bar.js")}`), false, "inline scripts around the three real tags are rejected");
    // ways of writing the three tags that are still right
    assert.equal(await raw((n) => `<script src='api.js'></script>\n<script\n  defer\n  src="staff-bar.js"\n></script>\n<SCRIPT SRC=${n}.js></SCRIPT>`), false, "quotes, a tag over several lines, upper case and no quotes are rejected");
    assert.equal(await raw((n) => `<!-- the bar below -->\n${tag("/api.js")}\n${tag("./staff-bar.js")}\n${tag(`${n}.js?v=2`)}`), false, "a leading slash, ./ and a query are rejected");
    assert.equal(await raw((n) => `${tag("api.js")}\n${tag("staff-bar.js")}\n${tag("my-extra.js")}\n${tag(`${n}.js`)}`), false, "an extra script of the student's own is rejected");
  });

  test("the accounts-page line reads the page as tags: a mark, a table body or a script tag that exists only in a comment or in a script's text does not count, and the mark must cover the table and the form", async () => {
    const task = checkpoints.flatMap((g) => g.tasks).find((t) => t.example === EXL.r5Files)!;
    const ask = async (html: string | null, bar = "link.href = 'accounts.html';", accounts = "fetch('/api/staff/accounts')") => {
      const f = fakeFetch((r) => {
        if (r.path === "/accounts.html") return html === null ? { status: 404, text: "" } : { status: 200, text: html, type: "text/html" };
        if (r.path === "/accounts.js") return { status: 200, text: accounts, type: "text/javascript" };
        if (r.path === "/staff-bar.js") return { status: 200, text: bar, type: "text/javascript" };
        return { status: 404, text: "" };
      });
      const out = (await run(LC.ACCOUNTS_PAGE_FILES, f.fetchFn)) as string;
      assert.deepEqual([...new Set(f.seen.map((r) => r.path))].sort(), ["/accounts.html", "/accounts.js", "/staff-bar.js"], "the line asked for something else");
      return { out, rejected: rejects(out, task), keys: JSON.parse(out) as Record<string, boolean> };
    };
    type O = { open?: string; close?: string; body?: string; form?: string; head?: string; scripts?: string };
    const page = (o: O) =>
      `<html><body>\n${o.head ?? "<h1>Staff accounts</h1>"}\n${o.open ?? '<div class="manager-only">'}\n<table>${o.body ?? '<tbody id="account-rows"></tbody>'}</table>\n${o.form ?? '<form id="account-form"></form>'}\n${o.close ?? "</div>"}\n` +
      `${o.scripts ?? '<script src="api.js"></script>\n<script src="staff-bar.js"></script>\n<script src="accounts.js"></script>'}</body></html>`;
    assert.equal((await ask(page({}))).rejected, false, "the course's own page is rejected");
    const scripts = (a: string, b: string, c: string) => [a, b, c].map((n) => `<script src="${n}"></script>`).join("\n");
    for (const [name, o] of Object.entries<O>({
      singleQuotes: { open: "<div class='manager-only'>", body: "<tbody id='account-rows'></tbody>", form: "<form id='account-form'></form>", scripts: "<script src='api.js'></script><script src='staff-bar.js'></script><script src='accounts.js'></script>" },
      extraClass: { open: '<section class="box manager-only wide">', close: "</section>" },
      unquoted: { open: "<div class=manager-only>", body: "<tbody id=account-rows></tbody>", form: "<form id=account-form></form>" },
      upper: { open: '<DIV CLASS="manager-only">', close: "</DIV>", body: '<TBODY ID="account-rows"></TBODY>', scripts: '<SCRIPT SRC="api.js"></SCRIPT><SCRIPT SRC="staff-bar.js"></SCRIPT><SCRIPT SRC="accounts.js"></SCRIPT>' },
      query: { scripts: scripts("api.js", "./staff-bar.js?v=2", "/accounts.js?v=3") },
      overLines: { scripts: '<script src="api.js"></script>\n<script\n  defer\n  src="staff-bar.js"\n></script>\n<script src="accounts.js"></script>' },
      ownBeforeBar: { scripts: scripts("api.js", "accounts.js", "staff-bar.js") },
      marksOnTheElementsThemselves: { open: "<div>", close: "</div>", body: '<tbody id="account-rows" class="manager-only"></tbody>', form: '<form id="account-form" class="manager-only"></form>' },
      headingAlsoMarked: { head: '<h1 class="manager-only">Staff accounts</h1>' },
      markedWrapperAroundTableOnlyPlusFormMarked: { open: '<div class="manager-only">', close: "</div>", form: '<form id="account-form" class="manager-only"></form>' },
    })) {
      const v = await ask(page(o));
      assert.equal(v.rejected, false, `${name} is rejected: ${v.out}`);
    }
    const wrong: Record<string, [string, O]> = {
      "a mark only in a comment": ["table_hidden_from_a_cashier", { open: '<div><!-- class="manager-only" -->' }],
      "a mark only in an unclosed comment": ["table_hidden_from_a_cashier", { open: "<div><!-- manager-only" }],
      "a mark only in a script's text": ["table_hidden_from_a_cashier", { open: '<div><script>var c = "manager-only";</script>' }],
      "a class that only contains the words": ["table_hidden_from_a_cashier", { open: '<div class="not-manager-only">' }],
      "only the heading is marked": ["table_hidden_from_a_cashier", { head: '<h1 class="manager-only">Staff accounts</h1>', open: "<div>" }],
      "only the heading is marked (the form too)": ["add_form_hidden_from_a_cashier", { head: '<h1 class="manager-only">Staff accounts</h1>', open: "<div>" }],
      "a wrapper that closed before the table": ["table_hidden_from_a_cashier", { open: '<div class="manager-only"></div><div>' }],
      "the form outside the wrapper": ["add_form_hidden_from_a_cashier", { form: '<form id="account-form"></form>', close: "</div>", body: '<tbody id="account-rows"></tbody></table></div><table>' }],
      "no add form at all": ["add_form_hidden_from_a_cashier", { form: "" }],
      "a bar tag only in a comment": ["page_loads_the_bar", { scripts: `${scripts("api.js", "x.js", "accounts.js")}<!-- <script src="staff-bar.js"></script> -->` }],
      "a bar tag only in a script's text": ["page_loads_the_bar", { scripts: '<script src="api.js"></script><script>var t = "<script src=\\"staff-bar.js\\">";</script><script src="accounts.js"></script>' }],
      "another script's name": ["page_loads_the_bar", { scripts: scripts("api.js", "staff-bar-old.js", "accounts.js") }],
      "the bar before api.js": ["page_loads_the_bar", { scripts: scripts("staff-bar.js", "api.js", "accounts.js") }],
      "no api.js tag": ["page_loads_the_bar", { scripts: scripts("staff-bar.js", "accounts.js", "other.js") }],
      "no script tag for the page's own script": ["page_loads_its_own_script", { scripts: scripts("api.js", "staff-bar.js", "other.js") }],
      "the page's own script only in a comment": ["page_loads_its_own_script", { scripts: `${scripts("api.js", "staff-bar.js", "x.js")}<!-- <script src="accounts.js"></script> -->` }],
      "the page's own script before api.js": ["page_loads_its_own_script", { scripts: scripts("accounts.js", "api.js", "staff-bar.js") }],
      "a table body only in a comment": ["page_has_the_table_body", { body: '<!-- <tbody id="account-rows"></tbody> -->' }],
      "a table body that is only a data attribute": ["page_has_the_table_body", { body: '<tbody data-id="account-rows"></tbody>' }],
    };
    for (const [name, [key, o]] of Object.entries(wrong)) {
      const v = await ask(page(o));
      assert.equal(v.keys[key], false, `${name}: ${key} is true`);
      assert.equal(v.rejected, true, `${name} passes`);
    }
    assert.equal((await ask(null)).rejected, true);
    // the bar script's link: found in code (any way it is written there), not only in a comment
    const barCases: [string, boolean][] = [
      ["a.href = 'accounts.html';", true],
      ['a.href = "accounts.html"; // the page', true],
      ["a.href = `accounts.html`;", true],
      ["// a.href = 'accounts.html';\nnothing();", false],
      ["/* a.href = 'accounts.html'; */ nothing();", false],
      ["/* one\n two accounts.html\n three */", false],
      ["nothing();\n// see accounts.html", false],
      ["var u = 'http://localhost/accounts.html';", true],
      ["var u = 'http://localhost/'; // accounts.html", false],
      ["var q = \"it's\"; a.href = 'accounts.html';", true],
      ["nothing here", false],
    ];
    for (const [bar, ok] of barCases) assert.equal((await ask(page({}), bar)).keys.bar_links_to_the_accounts_page, ok, `bar script ${JSON.stringify(bar)}`);
    assert.equal((await ask(page({}), "x", "var a = row.password_hash;")).keys.script_never_reads_a_hash, false);
    // the hash check reads the CODE of accounts.js (comments removed, strings kept): a comment that only names the column is fine, real code and a string are not
    const hashCases: [string, boolean][] = [
      ["// the page never shows password_hash\nvar a = 1;", true],
      ["/* password_hash is never read here */ var a = 1;", true],
      ["/* one\n password_hash\n three */ var a = 1;", true],
      ["var a = 1; // password_hash", true],
      ["var a = row.password_hash;", false],
      ["var a = row['password_hash'];", false],
      ['var k = "password_hash";', false],
      ["var k = `password_hash`;", false],
      ["// password_hash is not read\nvar a = row.password_hash;", false],
      ['var u = "http://x/y"; var a = row.password_hash; // c', false],
      ["var a = 1;", true],
    ];
    for (const [js, ok] of hashCases) assert.equal((await ask(page({}), undefined, js)).keys.script_never_reads_a_hash, ok, `accounts.js ${JSON.stringify(js)}`);
    assert.equal((await ask(page({}), undefined, "// password_hash only in a comment\nvar a = 1;")).rejected, false, "a comment that names the column fails the whole task");
  });

  test("the cashier-page line finds the Actions heading by the column of the row buttons, so a column of the student's own before or after it changes nothing", async () => {
    type El = { hidden: boolean; getClientRects: () => number[]; cellIndex?: number; closest?: (s: string) => unknown; offsetParent?: unknown; querySelector?: (s: string) => unknown };
    const el = (hidden: boolean): El => ({ hidden, getClientRects: () => (hidden ? [] : [1]), offsetParent: hidden ? null : {} });
    const page = (heads: string[], actionsAt: number, hiddenHeads: string[]) => {
      const ths = heads.map((h) => el(hiddenHeads.includes(h)));
      const cell: El = { ...el(true), cellIndex: actionsAt };
      const button = { ...el(true), closest: (s: string) => (s === "td" ? cell : null) };
      const rows = [{}, {}];
      const table = { querySelectorAll: (s: string) => (s === "th" ? ths : []), querySelector: (s: string) => (s === "#snack-rows button" ? button : null) };
      const snackRows = { closest: () => table };
      const form = el(true);
      return {
        cookie: "",
        getElementById: (id: string) => (id === "snack-rows" ? snackRows : id === "add-form" ? form : null),
        querySelectorAll: (s: string) => (s === "#snack-rows button" ? [button] : s === "#snack-rows tr" ? rows : []),
      };
    };
    const asCashier = (r: { path: string }) => (r.path === "/api/me" ? { status: 200, text: JSON.stringify({ username: "check", role: "cashier" }) } : { status: 403, text: "{}" });
    const ask = async (doc: unknown) => {
      const f = fakeFetch(asCashier);
      const fn = new Function("fetch", "copy", "document", "console", `return ${LC.CASHIER_PAGE}`);
      let out = "";
      await fn(f.fetchFn, (t: string) => { out = t; }, doc, { log() {} });
      return JSON.parse(out);
    };
    const plain = ["Number", "Name", "Price", "On the menu", "Actions"];
    const after = await ask(page([...plain, "Sold"], 4, ["Actions"]));
    assert.equal(after.actions_heading_hidden, true, "a column after Actions made the line judge the wrong heading");
    const before = await ask(page(["Number", "Name", "Sold", "Price", "On the menu", "Actions"], 5, ["Actions"]));
    assert.equal(before.actions_heading_hidden, true);
    // the guard can fail: an Actions heading that is still shown fails, wherever the student's own column is
    assert.equal((await ask(page([...plain, "Sold"], 4, ["Sold"]))).actions_heading_hidden, false, "the heading of the student's own column was judged instead of Actions");
    assert.equal((await ask(page(plain, 4, []))).actions_heading_hidden, false);
  });

  test("a response with a hash in it is reported by keys only: a line never copies a hash value", () => {
    for (const name of ["LOGIN_ANSWER_SHAPE", "ME_SIGNED_IN"]) {
      const line = (LC as unknown as Record<string, string>)[name];
      assert.ok(/keysOf\(/.test(line) && !/JSON\.stringify\(r\.body\)\s*[,}]/.test(line.replace(/const text = JSON\.stringify\(r\.body\);/, "")), `${name} copies an answer`);
    }
  });
});

describe("week 11: the checkpoints", () => {
  test("every lesson has a Part 1 and a Part 2 checkpoint, and every task names an address or a console line", () => {
    assert.equal(checkpoints.length, 2 * EXPECTED_LESSONS);
    for (const l of lessons) assert.equal((l.activities ?? []).filter((a) => (a as { kind?: string }).kind === "json-check").length, 2, `lesson ${l.n}: one checkpoint per part`);
    for (const g of checkpoints) for (const t of g.tasks) {
      // a task is an address, a console line, or a pasted-output task with a form of placeholders (see "pasted-output tasks" below)
      assert.ok(t.url || t.command || formOf(t.goal) !== null, `${g.id}: a task with neither an address, a console line nor a JSON form to fill`);
      if (t.url) assert.ok(t.url.startsWith("localhost:8080/"), `${g.id}: ${t.url}`);
    }
    assert.ok(checkpoints.flatMap((g) => g.tasks).length >= 40);
  });

  test("a checkpoint's first check, where it needs a sign-in, says so; and every task has a message on every check", () => {
    for (const g of checkpoints) for (const t of g.tasks) for (const c of t.checks) assert.ok(c.message && c.message.length > 15, `${g.id}: a check has no useful message`);
    for (const l of mine) for (const g of (l.activities ?? []).filter((a): a is JsonCheckGame => (a as { kind?: string }).kind === "json-check")) {
      for (const t of g.tasks) {
        const needsSignIn = /signed_in/.test(t.command ?? "") && /on login\.html first, then come back to this page and run the line again/.test(t.command ?? "");
        if (!needsSignIn) continue;
        const first = t.checks.find((c) => c.path && /^signed_in/.test(c.path));
        assert.ok(first && /Sign in/.test(first.message), `${g.id}: the check on signed_in does not tell the student to sign in`);
      }
    }
  });

  test("a lazy implementation can't pass: every behaviour check of Lessons 1-5 checks a status or a sentence, not only that an object exists", () => {
    for (const l of mine) for (const g of (l.activities ?? []).filter((a): a is JsonCheckGame => (a as { kind?: string }).kind === "json-check")) for (const t of g.tasks) {
      const behaviour = t.checks.filter((c) => c.equals !== undefined);
      assert.ok(behaviour.length >= 3, `${g.id}: too few real checks (${behaviour.length})`);
    }
  });

  test("a stuck solution shows the code of every check: named things appear in it", () => {
    const key = (g: JsonCheckGame, i: number) => `${g.id}#${i + 1}`;
    const must: Record<string, string[]> = {
      "checkpoint-hash-twice#1": ["encoder.encode", "encoder.matches", "BCryptPasswordEncoder", "/api/scratch/hash"],
      "checkpoint-hash-twice#2": ["encoder.encode", "BCryptPasswordEncoder"],
      "checkpoint-check-a-word#1": ["SELECT password_hash FROM staff WHERE username = ?", "encoder.matches", "found"],
      "checkpoint-check-a-word#2": ["encoder.matches"],
      "checkpoint-the-sign-in#1": ["Wrong username or password", "@NotBlank", "@Valid"],
      "checkpoint-the-sign-in#2": ["Not signed in", "getSession(false)", "NO_CONTENT", "invalidate"],
      "checkpoint-the-sign-in#3": ["StaffInfo", "changeSessionId"],
      "checkpoint-who-am-i#1": ["login-form", "apiSend", "Sorry:", "api.js"],
      "checkpoint-who-am-i#2": ["StaffInfo", "api/me"],
      "checkpoint-who-am-i#3": ["invalidate()"],
      "checkpoint-the-wall#1": ["needsSignIn", "/api/staff/", "/api/summary", "Sign in first", "UNAUTHORIZED", "addPathPatterns"],
      "checkpoint-the-wall#2": ["getServletPath"],
      "checkpoint-bar-and-redirect#1": ["staff-bar.js", "staff-bar", "Sign out"],
      "checkpoint-bar-and-redirect#2": ["401", "login.html", "next=", "URLSearchParams"],
      "checkpoint-the-rules#1": ["whoMay", "/api/orders/", "anyone", "signed in"],
      "checkpoint-the-rules#2": ["/api/orders/"],
      "checkpoint-bar-on-every-staff-page#1": ["staff-bar.js"],
      "checkpoint-bar-on-every-staff-page#2": ["staff-bar.js"],
      "checkpoint-roles#1": ["DuplicateKeyException", "CONFLICT", "@Pattern", "NO_CONTENT", "No account named", "StaffInfo"],
      "checkpoint-roles#2": ["Only a manager can do this", "FORBIDDEN", "manager", "/api/staff/accounts"],
      "checkpoint-pages-and-accounts#1": ["manager-only", "cashier", "classList.add"],
      "checkpoint-pages-and-accounts#2": ["account-rows", "manager-only", "staff-bar.js", "apiGet"],
      // the pasted-output tasks of Lessons 6 to 10: the solution shows every search term and command the task's checks depend on
      "checkpoint-change-word#2": ["@Valid @RequestBody PasswordChange", "@Pattern", "@NotNull"],
      "checkpoint-change-word#3": ["server.servlet.session.timeout=30m", "session.timeout=1m"],
      "checkpoint-change-word#4": ["System.out", "public StaffInfo", "password_hash", "class LoginController"],
      "checkpoint-jar-built#1": ["mvnw.cmd clean package", "dir target", "MANIFEST.MF", "Main-Class", "BOOT-INF", "static", "application.properties"],
      "checkpoint-settings-outside#1": ["spring.datasource", "server.servlet.session.timeout", "application.properties", "BOOT-INF"],
      "checkpoint-setup-sql#1": ["SHOW TABLES FROM canteen_handoff", "SELECT username", "FROM canteen_handoff.staff", "FROM canteen_handoff.snacks"],
      "checkpoint-handoff-folder#1": ["dir /b", "findstr /C:\"YOUR_MYSQL\"", "server.servlet.session.cookie.name=", "findstr /R /B /C:\"[0-9]\\.\""],
      "checkpoint-rehearsal#1": ["findstr /R /B /C:\"[0-9]\\.\"", "1. Open a terminal in this folder", "findstr /C:\"java -jar\""],
      "checkpoint-rehearsal#3": ["server.servlet.session.cookie.name=CANTEEN_HANDOFF"],
      "checkpoint-breakage#2": ["spring.datasource.url=", "java -jar"],
      "checkpoint-audit-unit#1": ["System.out", "getServletPath", "password_hash", "spring.datasource"],
      "checkpoint-hand-in#2": ["dir /b", "YOUR_MYSQL", "find /c /v"],
    };
    let seen = 0;
    for (const g of checkpoints) for (const [i, t] of g.tasks.entries()) {
      const need = must[key(g, i)];
      if (!need) continue;
      for (const n of need) assert.ok(t.solution.includes(n), `${key(g, i)}: the solution does not show ${n}`);
      seen++;
    }
    assert.equal(seen, Object.keys(must).length, "a task named in the table does not exist");
    const code = /[{};@<]|=>|\bpublic\b|\bnew\b/;
    assert.ok(!code.test("Lessons 6 to 9") && code.test("@Valid @RequestBody Snack snack"), "the guard can fail");
    // a console-line task's solution is Java, SQL or a page; a pasted-output task's solution is the searches and commands themselves, named in the table above
    for (const g of checkpoints) for (const [i, t] of g.tasks.entries()) {
      if (isPasted(t)) assert.ok(must[key(g, i)], `${key(g, i)}: a pasted-output task has no entry in the table of what its solution must show`);
      else assert.ok(code.test(t.solution), `${key(g, i)}: the solution is prose`);
    }
  });

  test("every check message has balanced parentheses", () => {
    const balanced = (s: string) => { let d = 0; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (d < 0) return false; } return d === 0; };
    assert.ok(!balanced("A 201 means it.)") && balanced("(a) b"), "the guard can fail");
    for (const g of checkpoints) for (const t of g.tasks) for (const c of t.checks) {
      let m = c.message; let prev = "";
      while (m !== prev) { prev = m; m = m.replace(/[\w.@]+\([^()]*\)/g, "x"); }
      assert.ok(balanced(m.replace(/[\w.@]+\(/g, "")), `unbalanced parentheses in: ${c.message}`);
    }
  });
});

describe("week 11: no student-facing text names a constant of the course's own files", () => {
  // Every code constant (HASH_TWICE, ACCOUNT_CONTROLLER_V5, FAKE_WORDS ...) is an author's name. A student who reads it asks what it is, and there is nobody to ask.
  const ALL_CAPS = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/;
  const modules: Record<string, Record<string, unknown>> = { "login-commands": LC, "login-snippets": S, "captured-login": CAPT, "captured-handoff": CAPH, "handoff-commands": HC, index: IDX, ...LESSON_MODULES };
  const names = [...new Set(Object.values(modules).flatMap((m) => Object.keys(m)).filter((k) => ALL_CAPS.test(k)))];
  const mentioned = (text: string) => names.filter((n) => new RegExp(`(?<![A-Za-z0-9_])${n}(?![A-Za-z0-9_])`).test(text));

  test("the guard can fail: it sees a constant's name in a sentence, and not a plain word", () => {
    assert.ok(names.length > 50, `only ${names.length} constant names found`);
    assert.ok(names.includes("FAKE_WORDS") && names.includes("HASH_TWICE"));
    assert.deepEqual(mentioned("Run HASH_TWICE on a page"), ["HASH_TWICE"]);
    assert.deepEqual(mentioned("Run a hash twice, and use the FAKE words"), []);
  });

  test("no string a student reads (lesson text, goals, hints, explanations, console lines, code to type) holds the name of an exported constant", () => {
    const found = mentioned(prose);
    assert.deepEqual(found, [], `a constant's name reaches a student: ${found.join(", ")}`);
  });
});

describe("week 11: every checkpoint is failed by the previous stage's real app", () => {
  // Tasks that are meant to carry NO previous-stage answer: a regression that the app the student ARRIVES with also passes by design. Each is listed with the reason, and the
  // proof that the check can fail is the lesson's own trap stage, whose real answer (MUTL) the checks must reject.
  //  - checkpoint-the-rules#2: a customer can still order. Lesson 3's app lets everybody order too; Lesson 4's first rule (stage L4A) is the trap that stops it.
  // Lessons 6 to 10 (captured-handoff.ts, handoff.test.ts) list theirs in `otherAllowlist` below, each with its reason. The proof that its checks can fail is the lesson's
  // own trap stage, whose real answer is in TRAPH / TRAPH2 (OTHER_TRAP names which trap list belongs to which task; nothing is copied).
  //  - checkpoint-who-am-i#2 and #3 (who am I, signing out): they check Part 1's work (GET /api/me and logout), which the app the student arrives with in Part 2 (stage L2) already
  //    has, so they are regressions of Part 1. The login page, the new work of Part 2, is #1 and carries a previous stage. Traps: the mutants hash-returned (/api/me answers the whole
  //    account) and logout-keeps-session (see "the regressions of Lesson 2 Part 2" below).
  const mineAllowlist = new Set(["checkpoint-the-rules#2", "checkpoint-who-am-i#2", "checkpoint-who-am-i#3"]);
  const otherAllowlist = new Set<string>([
    // The audit by search of Lesson 6: the app the student arrives with already prints nothing, answers no whole account and has no hash in a page, so it passes by design.
    // Traps: L6C (a debugging line that prints both words) and L2B (login and /api/me answer the whole account).
    "checkpoint-change-word#4",
    // The running jar of Lesson 7 answers exactly what the app answered before the jar (a regression check that the pages, the wall and the data survive the move).
    // Trap: a jar that does not start (the answer of an app that is not running).
    "checkpoint-jar-built#2",
    // The same regression for the jar with its settings outside: the arriving jar still answers the same. Trap: started from a folder without application.properties.
    "checkpoint-settings-outside#2",
    // The rehearsal copy of Lesson 9 must show the same starter data the handoff copy showed in Lesson 8. Traps: a copy that did not start (the terminal-step README followed
    // literally) and a copy pointed at the class database.
    "checkpoint-rehearsal#2",
    // The audit of the whole unit in Lesson 10 (searches, a stranger's requests, a manager's requests): the finished app passes by design, a regression audit.
    // Traps: the lesson's own wrong versions (a print left in, a wall that reads the raw address, one path guarded, POST /api/orders walled, no wall registered, a hash in /api/me, signed out).
    "checkpoint-audit-unit#1",
    "checkpoint-audit-unit#2",
    "checkpoint-audit-unit#3",
  ]);
  const OTHER_TRAP: Record<string, { trap: string; answer: string }[]> = {
    "checkpoint-change-word#4": TRAPH.r6Audit,
    "checkpoint-jar-built#2": TRAPH.r7Site,
    "checkpoint-settings-outside#2": TRAPH.r7Database,
    "checkpoint-rehearsal#2": TRAPH2.r9Data,
    "checkpoint-audit-unit#1": TRAPH2.r10Counts,
    "checkpoint-audit-unit#2": TRAPH2.r10Stranger,
    "checkpoint-audit-unit#3": TRAPH2.r10Manager,
  };
  const allow = (key: string) => mineAllowlist.has(key) || otherAllowlist.has(key);
  const tasks = checkpoints.flatMap((g) => g.tasks.map((t, i) => ({ g, t, key: `${g.id}#${i + 1}` })));

  test("the guard can fail: a task's own correct answer is not rejected", () => {
    const t = tasks[0].t;
    assert.equal(rejects(t.example, t), false);
    assert.equal(rejects("[]", t), true);
    assert.equal(rejects("not json", t), true);
  });

  test("every task has captured previous-stage data unless it is an allowlisted regression, and the allowlist is exact", () => {
    const keys = new Set(tasks.map((x) => x.key));
    for (const k of [...mineAllowlist, ...otherAllowlist]) assert.ok(keys.has(k), `${k}: allowlisted but no such task`);
    assert.ok(![...new Set([...mineAllowlist, "checkpoint-nothing#1"])].every((k) => keys.has(k)), "the allowlist check can fail");
    const unlistedWithout = (list: { key: string; t: { previousStage?: string } }[]) => list.filter((x) => x.t.previousStage === undefined && !allow(x.key));
    assert.equal(unlistedWithout([{ key: "checkpoint-x#1", t: {} }]).length, 1);
    assert.deepEqual(unlistedWithout(tasks), [], "a task has no previous-stage answer and is not an allowlisted regression");
    for (const { t, key } of tasks) {
      if (allow(key)) assert.equal(t.previousStage, undefined, `${key}: allowlisted, so it must not carry previousStage`);
      else assert.ok(t.previousStage && t.previousStage.length > 0, `${key}: no previousStage captured from the stage before`);
    }
    const mineTasks = tasks.filter((x) => mine.some((l) => (l.activities ?? []).includes(x.g)));
    assert.equal(mineTasks.length, 23, "the number of Lesson 1-5 checkpoint tasks changed: update the report");
    assert.equal(mineTasks.filter((x) => !allow(x.key)).length, 20);
    const otherTasks = tasks.filter((x) => !mineTasks.includes(x));
    assert.equal(otherTasks.length, 25, "the number of Lesson 6-10 checkpoint tasks changed: update the allowlist reasons");
    assert.equal(otherTasks.filter((x) => !allow(x.key)).length, 18);
    assert.equal(otherAllowlist.size, 7);
    // a Lesson 6-10 previousStage is one answer captured from the stage the student arrives with, never the example
    const captured = new Set([...Object.values(PREVH), ...Object.values(PREVH2)]);
    for (const { t, key } of otherTasks) if (t.previousStage !== undefined) assert.ok(captured.has(t.previousStage), `${key}: previousStage is not a captured answer`);
  });

  test("the previous stage's real answers are rejected by the checks", () => {
    for (const { t, key } of tasks) {
      if (t.previousStage === undefined) continue;
      assert.ok(rejects(t.previousStage, t), `${key}: the previous stage's app passes this task`);
      assert.notEqual(t.previousStage, t.example, `${key}: previousStage is the example`);
    }
  });

  test("every Lesson 1-5 task's example passes its own checks, and each previousStage is one captured answer of the stage the student arrives with", () => {
    const arriving: Record<number, string> = { 1: "W10", 2: "L1P2", 3: "L2P2", 4: "L3P2", 5: "L4P2" };
    // (Part 2 of Lesson 2 is reached from the end of its Part 1, stage L2, not from L1P2: its login-page task is captured against L2.)
    // the captured manifest: which key was captured from which stage is written by the rig into the comments of captured-login.ts
    for (const l of mine) for (const g of (l.activities ?? []).filter((a): a is JsonCheckGame => (a as { kind?: string }).kind === "json-check")) {
      for (const [i, t] of g.tasks.entries()) {
        assert.equal(rejects(t.example, t), false, `${g.id}#${i + 1}: the example fails its own checks: ${firstJsonFailure(parsePasted(t.example).ok ? (parsePasted(t.example) as { value: unknown }).value : null, t.checks)}`);
        if (t.previousStage === undefined) continue;
        const keys = Object.keys(PREVL).filter((k) => PREVL[k as keyof typeof PREVL] === t.previousStage);
        assert.ok(keys.length >= 1, `${g.id}#${i + 1}: previousStage is not a captured answer`);
      }
    }
    assert.deepEqual(Object.keys(arriving).length, 5);
  });

  test("the allowlisted regression's lesson-own trap answer is rejected (planted to fail)", () => {
    const t = tasks.find((x) => x.key === "checkpoint-the-rules#2")!.t;
    assert.equal(rejects(t.example, t), false);
    assert.equal(rejects(MUTL.r4Customer, t), true, "the trap stage L4A passes the customer-can-order check");
  });

  test("the regressions of Lesson 2 Part 2 are failed by the real answers of the mistakes they exist to catch, and the login page is failed by the app without it", () => {
    const byKey = (k: string) => tasks.find((x) => x.key === k)!.t;
    const me = byKey("checkpoint-who-am-i#2");
    const out = byKey("checkpoint-who-am-i#3");
    const page = byKey("checkpoint-who-am-i#1");
    assert.equal(rejects(me.example, me), false);
    assert.equal(rejects(MUTANT_ANSWERS["hash-returned"].r2MeIn, me), true, "a /api/me that answers the whole account passes");
    assert.equal(rejects(MUTANT_ANSWERS["logout-keeps-session"].r2Ends, out), true, "a logout that keeps the session passes");
    // the login page task proves Part 2's work: the app of the end of Part 1 (no login.html, no login.js) fails it, and so does a page whose script does nothing
    assert.equal(rejects(page.example, page), false);
    assert.ok(page.previousStage !== undefined && rejects(page.previousStage, page), "the app without login.html passes the login-page task");
    const silent = JSON.stringify({ ...JSON.parse(page.example), the_form_did_something: false, line_starts_with_sorry: false, line_shows_the_apps_sentence: false });
    assert.equal(rejects(silent, page), true, "a login page whose script writes nothing passes");
    assert.equal(rejects(page.example.replace('"api_js_loaded":true', '"api_js_loaded":false'), page), true);
  });

  test("every allowlisted Lesson 6-10 regression is failed by every one of its lesson's captured traps (planted: the example is not a trap)", () => {
    assert.deepEqual(Object.keys(OTHER_TRAP).sort(), [...otherAllowlist].sort(), "every allowlisted task needs a trap, and a trap needs an allowlisted task");
    for (const key of otherAllowlist) {
      const t = tasks.find((x) => x.key === key)!.t;
      const traps = OTHER_TRAP[key];
      assert.ok(traps && traps.length >= 1, `${key}: no trap captured`);
      for (const { trap, answer } of traps) assert.ok(rejects(answer, t), `${key}: the trap "${trap}" passes the checks`);
      assert.equal(rejects(t.example, t), false, `${key}: its own example is rejected`);
    }
    // the guard can fail: an answer that is fine for the task is not a trap
    const audit = tasks.find((x) => x.key === "checkpoint-change-word#4")!.t;
    assert.equal(rejects(audit.example, audit), false);
  });

  test("every mutant's real answer is rejected by the task that is supposed to catch it", () => {
    const byExample = (ex: string) => tasks.find((x) => x.t.example === ex);
    const names = Object.keys(MUTANT_ANSWERS);
    // the mutants the lessons name: a first version of the lesson, or a trap the lab makes the student build
    for (const need of ["login-starts-with-slash", "login-no-colon-slash-slash", "login-three-case-blacklist", "login-three-case-plus-script", "login-scheme-list-without-tab-stripping", "login-trusts-any-next", "login-compares-host-name-only", "cashier-sentence-hidden-inside-manager-only", "cashier-only-element-wraps-the-form", "accounts-page-marks-only-in-comments", "accounts-page-only-heading-marked", "accounts-page-bar-before-api", "accounts-page-no-own-script-tag", "accounts-bar-link-only-in-comment", "bar-own-script-replaced-by-the-bar-line", "bar-line-only-in-a-comment", "bar-before-api", "different-sentences", "hash-returned", "logout-keeps-session", "plain-text-password-stored", "login-blocked-by-the-wall", "wall-guards-one-path", "wall-reads-the-raw-address", "interceptor-not-registered", "401-by-sendError", "401-by-setStatus", "orders-walled", "role-not-checked", "accounts-rule-exact-match", "redirect-after-the-throw", "login-ignores-next", "nothing-marked-in-staff-html", "fallback-lets-unknown-writes-through", "scratch-controller-left-in"]) {
      assert.ok(names.includes(need), `mutant ${need} was not run`);
    }
    let caught = 0;
    for (const [name, runs] of Object.entries(MUTANT_ANSWERS)) {
      for (const [k, answer] of Object.entries(runs)) {
        const task = byExample((EXL as Record<string, string>)[k]);
        assert.ok(task, `${name}: no task has example EXL.${k}`);
        assert.ok(rejects(answer, task.t), `mutant ${name}: task ${task.key} does not reject it`);
        caught++;
      }
    }
    assert.ok(caught >= 15, `${caught} mutant answers judged`);
    // every wrong login.js the real build ran is caught by the battery of other kinds of address, which says in words what it followed
    const sign = byExample(EXL.r3Source)!.t;
    const followedBy: Record<string, RegExp> = {
      "login-starts-with-slash": /^followed an address that starts with two slashes/,
      "login-no-colon-slash-slash": /^followed an address that starts with (two slashes|a scheme and no slashes)/,
      "login-three-case-blacklist": /^followed an address that starts with a scheme and no slashes/,
      "login-three-case-plus-script": /^followed an address that starts with a scheme and no slashes/,
      "login-scheme-list-without-tab-stripping": /^followed an address with a tab between its first two slashes/,
      "login-trusts-any-next": /^followed a full address of another site \(http\)/,
      "login-compares-host-name-only": /^followed an address of this very site with another port/,
    };
    for (const [name, re] of Object.entries(followedBy)) {
      const got = JSON.parse(MUTANT_ANSWERS[name].r3Source);
      assert.equal(got.login_js_never_sends_you_elsewhere, false, `${name}: the battery did not catch it`);
      assert.match(got.login_js_followed, re, `${name}: ${got.login_js_followed}`);
      assert.equal(got.login_js_goes_back_to_the_page, true, `${name}: it still brings a person back to a page of this site`);
      assert.equal(firstJsonFailure(got, sign.checks)?.path, "login_js_never_sends_you_elsewhere", `${name}: the first failing check is not the battery's`);
    }
    // the two wrong bar versions: every staff page's key is false (the own script tag is gone, or the bar tag is hidden in a comment)
    for (const name of ["bar-own-script-replaced-by-the-bar-line", "bar-line-only-in-a-comment"]) {
      const got = JSON.parse(MUTANT_ANSWERS[name].r4Bars);
      const staffKeys = Object.entries(got).filter(([k]) => k.endsWith("_loads_the_bar"));
      assert.equal(staffKeys.length, 4, `${name}: ${MUTANT_ANSWERS[name].r4Bars}`);
      assert.ok(staffKeys.every(([, v]) => v === false), `${name}: ${MUTANT_ANSWERS[name].r4Bars}`);
      assert.ok(Object.entries(got).filter(([k]) => k.endsWith("_page_has_no_bar")).every(([, v]) => v === true), `${name}: the customer pages never held the bar`);
    }
    // staff.html marks nothing, while the top bar's link and the row cells still carry manager-only: a cashier sees the Add form and the Actions heading, and the task must say so
    const unmarked = MUTANT_ANSWERS["nothing-marked-in-staff-html"].r5CashierPage;
    const cashierPage = byExample(EXL.r5CashierPage)!.t;
    assert.equal(rejects(unmarked, cashierPage), true, "an unmarked staff.html passes the cashier-page task");
    const shown = JSON.parse(unmarked);
    assert.equal(shown.manager_parts_exist, true, "the unmarked page still has the parts, so the task must fail on 'hidden', not on 'exist'");
    assert.equal(shown.add_form_hidden, false, "the Add form is shown to a cashier");
    assert.equal(shown.actions_heading_hidden, false, "the Actions heading is shown to a cashier");
    // the guard can fail: the example of the same task passes
    assert.equal(rejects(EXL.r5CashierPage, cashierPage), false);
    // the guard can fail: a correct answer is not a mutant
    assert.equal(rejects(EXL.r3Wall, byExample(EXL.r3Wall)!.t), false);
    // the scratch controller of Lesson 1 left in: the app answers its scratch addresses 200 from its own code, and the Lesson 2 checkpoint says so (and only that check fails)
    const outTask = byExample(EXL.r2MeOut)!.t;
    const left = JSON.parse(MUTANT_ANSWERS["scratch-controller-left-in"].r2MeOut);
    assert.equal(left.scratch_hash_status, 200);
    assert.equal(left.scratch_addresses_gone, false);
    assert.equal(firstJsonFailure(left, outTask.checks)?.path, "scratch_addresses_gone", "the first failing check is not the scratch check");
    assert.equal(JSON.parse(EXL.r2MeOut).scratch_addresses_gone, true);
    assert.equal(rejects(EXL.r2MeOut, outTask), false);
    assert.equal(rejects(JSON.stringify({ ...JSON.parse(EXL.r2MeOut), scratch_addresses_gone: false }), outTask), true, "the scratch check can be failed");
  });
});

describe("week 11: a failed answer says what really failed (404 is not built, 500 is the app failing, 401 is the sign-in refused)", () => {
  const tasks = checkpoints.flatMap((g) => g.tasks.map((t) => ({ g, t })));
  const taskOf = (ex: string) => tasks.find((x) => x.t.example === ex)!.t;
  const failing = (answer: string, t: JsonCheckTask) => firstJsonFailure(JSON.parse(answer), t.checks);

  test("Lesson 1 Part 2: a 500 from the check address is not reported as a missing address, and a 404 still is", () => {
    for (const [key, ex] of [["r1CheckOwner", EXL.r1CheckOwner], ["r1CheckEdges", EXL.r1CheckEdges]] as const) {
      const t = taskOf(ex);
      const missingTable = failing(MUTANT_ANSWERS["staff-table-missing"][key], t);
      assert.equal(missingTable?.path, "app_failed_while_answering", `${key}: the staff table missing is not reported as an app failure`);
      assert.match(missingTable!.message ?? "", /failed while answering/);
      assert.match(missingTable!.message ?? "", /step called "The table"/);
      assert.doesNotMatch(missingTable!.message ?? "", /has no \/api\/scratch\/check|replace/i, `${key}: sends the student to a controller that is fine`);
      const arriving = failing((PREVL as Record<string, string>)[key], t);
      assert.equal(arriving?.path, "check_address_found", `${key}: the arriving app (no scratch address) must still say the address is missing`);
      assert.match(arriving!.message ?? "", /nobody built that address/);
      assert.equal(rejects((EXL as Record<string, string>)[key], t), false);
    }
    // the guard can fail: a finished app that answers 500 is not a pass
    assert.equal(rejects(JSON.stringify({ ...JSON.parse(EXL.r1CheckOwner), app_failed_while_answering: true }), taskOf(EXL.r1CheckOwner)), true);
    // the answer of a 500 never carries a hash or a password
    assert.equal(MUTANT_ANSWERS["staff-table-missing"].r1CheckOwner.includes("$2"), false);
  });

  test("Lesson 2: the first sign-in tells 404, 500 and a refusal apart, and only the refusal gets the repair note", () => {
    const t = taskOf(EXL.r2Answer);
    const notBuilt = failing(PREVL.r2Answer, t);
    assert.equal(notBuilt?.path, "address_found");
    assert.match(notBuilt!.message ?? "", /404/);
    assert.equal((notBuilt!.message ?? "").includes(LC.SIGN_IN_REFUSED_NOTE), false, "a 404 is sent to the repair step");
    const failed = failing(MUTANT_ANSWERS["staff-table-missing-at-sign-in"].r2Answer, t);
    assert.equal(failed?.path, "app_failed_while_answering");
    assert.match(failed!.message ?? "", /step called "The table" in Lesson 1/);
    assert.equal((failed!.message ?? "").includes(LC.SIGN_IN_REFUSED_NOTE), false, "a 500 is sent to the repair step");
    assert.equal((failed!.message ?? "").includes("Only if the sign-in refuses"), false);
    const refused = failing(MUTANT_ANSWERS["plain-text-password-stored"].r2Answer, t);
    assert.equal(refused?.path, "login_status");
    assert.equal((refused!.message ?? "").includes(LC.SIGN_IN_REFUSED_NOTE), true, "a refusal is not sent to the repair step");
    assert.equal(rejects(EXL.r2Answer, t), false);
  });

  test("the repair note is worded for what the student sees, and is attached only to a refusal or to a line that cannot tell", () => {
    assert.match(LC.SIGN_IN_REFUSED_NOTE, /^ If the practice word is refused although you typed it exactly/);
    assert.doesNotMatch(LC.SIGN_IN_REFUSED_NOTE, /sign-in page says/, "Part 1 of Lesson 2 has no sign-in page yet");
    let attached = 0;
    for (const g of checkpoints) for (const t of g.tasks) for (const c of t.checks) {
      if (!(c.message ?? "").includes(LC.SIGN_IN_REFUSED_NOTE)) continue;
      attached++;
      assert.ok(["login_status", "signed_in", "signed_in_as_manager"].includes(c.path ?? ""), `the note is attached to ${c.path}`);
    }
    assert.ok(attached >= 6, `${attached} places carry the note`);
  });

  test("Lesson 2's repair steps do not depend on a row count the student has never been shown how to read", () => {
    const quests = L2.lesson2.activities!.filter((a) => a.id === "only-if-sign-in-refuses" || a.id === "only-if-zero-rows") as unknown as QuestGame[];
    assert.equal(quests.length, 2);
    for (const q of quests) {
      const text = JSON.stringify(q);
      assert.doesNotMatch(text, /\b[01] rows?\b/i, "a row count is used as the test");
      assert.doesNotMatch(text, /changed [01] row/i);
      assert.match(q.missions[0].task, /^Only if /);
      assert.equal(q.intro?.includes("checkpoint task"), false, "the intro assumes the student came from Lesson 2's own checkpoint");
      assert.equal(/answered 401/.test(text), false, "the condition names a number the page never shows");
      assert.equal(/run its line again/.test(text), false);
    }
    const first = quests[0].missions.map((m) => m.task).join("\n\n");
    assert.ok(first.includes(LC.SQL_OWNER_ROW_LENGTH), "the repair does not check the row with a SELECT");
    assert.match(first, /then do the step called "Check the owner row"/i);
    assert.match(quests[1].intro ?? "", /step called "Check the owner row"/);
    assert.match(LC.SQL_OWNER_ROW_LENGTH, /FROM school\.staff WHERE username = 'owner'/);
    assert.match(first, /go back to what you were doing and try it again/);
    assert.match(first, /compare your sign-in method with the one in the step called "The final version"/);
    assert.match(first, /step called "Only if the owner row is missing"/);
    assert.ok(quests[1].title.includes("Only if the owner row is missing"));
    assert.match(quests[0].missions.map((m) => m.hint ?? "").join(" "), /table does not exist/);
  });

  test("a step is named one way in Lessons 1 to 5: the step called \"...\"", () => {
    const BAD = /\b(?:the|this|that|a)\s+(?:[A-Z][a-z]+\s+)?mission\b|\bmissions? about\b|\bthe step (?:about|of this lab)\b|\bthe lab step\b|\bthe lab that shows\b/;
    for (const bad of ["the Compare mission of Part 1", "from the mission about the rule for next", "Skip this mission", "the step about the shape", "the lab step that adds"]) assert.ok(BAD.test(bad), `the guard does not see: ${bad}`);
    assert.ok(!BAD.test('the step called "Compare" of the Part 1 lab'));
    const found: string[] = [];
    const walk = (o: unknown, where: string) => {
      if (typeof o === "string") { const m = BAD.exec(o); if (m) found.push(`${where}: ${m[0]}`); return; }
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${where}[${i}]`)); return; }
      for (const [k, v] of Object.entries(o)) if (!["example", "previousStage", "command", "solution"].includes(k)) walk(v, `${where}.${k}`);
    };
    for (const l of mine) walk(l, `Lesson ${l.n}`);
    assert.deepEqual(found, []);
  });

  test("the stuck solutions hold what their checks depend on: the scratch file must go, and a practice cashier must exist", () => {
    const outTask = taskOf(EXL.r2MeOut);
    assert.match(outTask.solution ?? "", /HashScratchController\.java \(Lesson 1\): delete this file/);
    const cashierPage = tasks.find((x) => x.t.example === EXL.r5CashierPage)!.t;
    assert.ok((cashierPage.solution ?? "").includes(LC.MAKE_MY_CASHIER), "the cashier-page solution does not show how to make the practice cashier");
    const wall = tasks.find((x) => x.t.example === EXL.r5Cashier)!.t;
    assert.ok((wall.solution ?? "").includes(LC.MAKE_MY_CASHIER));
    // lesson 1 Part 2: the edges task needs the table and the owner row, the owner task already showed them
    for (const ex of [EXL.r1CheckOwner, EXL.r1CheckEdges]) {
      const sol = taskOf(ex).solution ?? "";
      assert.ok(sol.includes(S.SQL_STAFF_CREATE) && sol.includes(S.SQL_STAFF_INSERT_OWNER), "a solution lacks the table or the owner row");
    }
  });

  test("Lesson 2 Part 2 does not quote the wrong-sign-in sentence as what the student will see", () => {
    const quest = L2B.lesson2Part2[0] as unknown as QuestGame;
    const q = JSON.stringify(quest);
    assert.ok(q.includes("Wrong username or password, unless you reworded it"));
    assert.equal(/"Sorry: Wrong username or password"/.test(q), false);
  });
});

describe("week 11: pasted-output tasks (Lessons 6 to 10) are held to a rule as strict as the console lines", () => {
  // Lessons 7 to 10 ask for jar facts, folder counts, README counts and search counts, which no console line can read. They are not exempt from the rules the console
  // lines obey: every such task shows a form of placeholders, the form followed literally fails, a lazy fill fails, every key of the form is checked, no text hands out
  // the number, and the stuck solution shows the searches or commands (see "a stuck solution shows the code of every check").
  const pasted = checkpoints.flatMap((g) => g.tasks.map((t, i) => ({ g, t, key: `${g.id}#${i + 1}` }))).filter((x) => isPasted(x.t));
  const give = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(results?|files?|lines?|times?|tables?|rows?|steps?|names?|pages?)\b|\b(once|twice)\b|\bexactly\b/i;
  const asText = (t: JsonCheckTask) => [t.hint ?? "", t.explain ?? "", ...t.checks.map((c) => c.message)];

  test("the guards can fail, and there are twelve pasted-output tasks, none in Lessons 1 to 5", () => {
    assert.equal(formOf("no form here"), null);
    assert.deepEqual(formOf('x in this form: {"a":"N"}. Replace'), { a: "N" });
    assert.ok(give.test("there are three files") && give.test("it appears once") && !give.test("count the lines"));
    assert.equal(pasted.length, 12);
    for (const { g } of pasted) assert.ok(!mine.some((l) => (l.activities ?? []).includes(g)), `${g.id}: a Lesson 1-5 task is pasted output`);
  });

  test("every task shows a form of placeholders for exactly the keys of its example, and the form followed literally, or filled lazily, fails its checks", () => {
    for (const { t, key } of pasted) {
      const form = formOf(t.goal);
      assert.ok(form, `${key}: no form`);
      assert.deepEqual(Object.keys(form).sort(), Object.keys(JSON.parse(t.example)).sort(), `${key}: the form's keys are not the example's keys`);
      for (const [k, v] of Object.entries(form)) assert.ok(v === "N" || /^WRITE/.test(v), `${key}: ${k} is not a placeholder: ${v}`);
      assert.ok(rejects(literalForm(form), t), `${key}: the form followed literally passes`);
      assert.ok(rejects(lazyForm(form), t), `${key}: a lazy fill (0 and nothing) passes`);
      if (Object.values(form).includes("N")) assert.ok(/Replace each "N", quotes and all/.test(t.goal) || /Replace .*"N", quotes and all/.test(t.goal), `${key}: it does not say how to fill an N`);
      if (Object.values(form).some((v) => v.startsWith("WRITE"))) assert.ok(/inside the quotes/.test(t.goal), `${key}: it does not say a word goes inside the quotes`);
    }
    assert.equal(rejects(literalForm({ a: "N" }), pasted[0].t), true);
  });

  test("the key rule can fail: a task whose only check on a key is its type does not count as reading it", () => {
    const readsEveryKey = (form: string[], checks: JsonCheckTask["checks"]) => form.every((k) => checks.some((c) => c.path === k && (c.equals !== undefined || c.atLeast !== undefined || c.contains !== undefined || c.endsWith !== undefined || c.notEquals !== undefined)));
    assert.equal(readsEveryKey(["a", "b"], [{ types: { a: "number", b: "number" }, message: "x" }, { path: "a", equals: 1, message: "x" }]), false);
    assert.equal(readsEveryKey(["a", "b"], [{ path: "a", equals: 1, message: "x" }, { path: "b", atLeast: 2, message: "x" }]), true);
    assert.equal(readsEveryKey(["a", "b"], [{ path: "a", endsWith: ".jar", message: "x" }, { path: "b", notEquals: 8080, message: "x" }]), true);
  });

  test("every key of the form is looked at by a check, and at least one check compares a value", () => {
    for (const { t, key } of pasted) {
      const form = formOf(t.goal)!;
      for (const [k, v] of Object.entries(form)) {
        // a requested key must be READ by a check that compares it (equals, atLeast, contains, endsWith or notEquals): a `types` check alone only says "it is a number", so any lazy number would pass
        const compared = t.checks.some((c) => c.path === k && (c.equals !== undefined || c.atLeast !== undefined || c.contains !== undefined || c.endsWith !== undefined || c.notEquals !== undefined));
        assert.ok(compared, `${key}: ${k} is asked for but no check compares its value`);
        if (v === "N") assert.ok(t.checks.some((c) => c.types?.[k] === "number" || (c.path === k && typeof c.equals === "number")), `${key}: ${k} is a number but nothing says so`);
      }
      assert.ok(t.checks.some((c) => c.path && (c.equals !== undefined || c.contains !== undefined)), `${key}: no check compares a value, so a lazy paste could pass`);
    }
  });

  test("no hint, explanation or message hands out a count the student is asked to find, or the value a check wants", () => {
    for (const { t, key } of pasted) {
      if (!Object.values(formOf(t.goal)!).includes("N")) continue; // a task that asks for words has no count to give away
      for (const text of asText(t)) assert.ok(!give.test(text), `${key}: gives a count away: ${text.slice(0, 120)}`);
      for (const c of t.checks) {
        if (typeof c.equals !== "number") continue;
        for (const text of asText(t)) assert.ok(!new RegExp(`(^|[^\\w.])${c.equals}([^\\w]|$)`).test(text.replace(/\b(Part|Lesson)\s+\d+\b/g, "").replace(/;x=1/g, "").replace(/\b(8|72|401|403|404|409|200|201|204|400)\b/g, "")), `${key}: a text contains the wanted number ${c.equals}: ${text.slice(0, 100)}`);
      }
    }
  });

  test("a goal that asks for words from the student's own machine says never to write a secret", () => {
    for (const { t, key } of pasted) if (Object.values(formOf(t.goal)!).some((v) => v.startsWith("WRITE"))) assert.ok(/never write/i.test(t.goal), `${key}: no 'never write' for a secret`);
  });
});

describe("week 11: pages and snippets the labs hand out", () => {
  test("every page script is valid JavaScript", () => {
    assert.throws(() => new Function("(((") , SyntaxError);
    for (const [name, code] of Object.entries({ LOGIN_JS_V2: S.LOGIN_JS_V2, LOGIN_JS_V3: S.LOGIN_JS_V3, API_JS_V3: S.API_JS_V3, STAFF_BAR_JS_V3: S.STAFF_BAR_JS_V3, STAFF_BAR_JS_V5: S.STAFF_BAR_JS_V5, STAFF_JS_V5: S.STAFF_JS_V5, ACCOUNTS_JS: S.ACCOUNTS_JS })) {
      assert.doesNotThrow(() => new Function(code), `${name}: syntax error`);
    }
  });

  test("the edits the Part 2 labs describe are really in the finished pages, and a staff page never loads the bar after its own script", () => {
    for (const line of ['<th class="manager-only">Actions</th>', '<p class="manager-only">A snack that has been sold', '<div class="manager-only">']) assert.ok(S.STAFF_HTML_V5.includes(line), `staff.html lacks ${line}`);
    assert.ok(STAFF_HTML_EDITS.includes('<th class="manager-only">Actions</th>') && STAFF_HTML_EDITS.includes('<div class="manager-only">'));
    assert.ok(S.STAFF_JS_V5.includes(S.STAFF_JS_ACTIONS_NEW));
    const pages: [string, string][] = [["add-snack", S.ADD_SNACK_HTML_V5], ["edit-snack", S.EDIT_SNACK_HTML_V5], ["special", S.SPECIAL_HTML_V5]];
    for (const [name, html] of pages) {
      for (const line of OTHER_PAGE_EDITS.split("\n").filter((l) => l.startsWith("<") && !l.startsWith("<!--"))) {
        const belongs = name === "add-snack" ? /snack-form|Only a manager can add/.test(line) : name === "edit-snack" ? /edit-form|id="remove"|availability|can change snacks/.test(line) : /special-form|remove-special|change the special/.test(line);
        if (belongs) assert.ok(html.includes(line), `${name}.html lacks ${line}`);
      }
    }
    for (const html of [S.STAFF_HTML_V3, S.ADD_SNACK_HTML_V4, S.EDIT_SNACK_HTML_V4, S.SPECIAL_HTML_V4, S.ORDERS_HTML_V4, S.ACCOUNTS_HTML, S.CHANGE_PASSWORD_HTML]) {
      assert.ok(html.indexOf("api.js") < html.indexOf("staff-bar.js"), "the bar is loaded before api.js");
    }
    assert.ok(S.LOGIN_HTML.indexOf("api.js") < S.LOGIN_HTML.indexOf("login.js") && !S.LOGIN_HTML.includes("staff-bar.js"), "the sign-in page must not load the bar: it would send itself to itself");
  });

  test("no page the course hands out prints or reads a hash or a password it was never given", () => {
    for (const [name, code] of Object.entries({ STAFF_BAR_JS_V5: S.STAFF_BAR_JS_V5, STAFF_BAR_JS_V3: S.STAFF_BAR_JS_V3 })) assert.ok(!/password/i.test(code), `${name} mentions a password`);
    // the accounts page has a password BOX (the manager types one in) but never reads one back, never shows a hash, never logs
    assert.ok(!/password_hash|console\.log|\.password\b/.test(S.ACCOUNTS_JS), "accounts.js reads or logs a password or a hash");
  });
});

describe("week 11: copy that must be true for every student", () => {
  const strip = (v: unknown) => JSON.stringify(v, (key, value) => (key === "example" || key === "previousStage" ? undefined : value));

  test("an observed status is true at the lesson's own stage: Lesson 3 never says a signed-out write to a snack is 401 (its wall guards only the staff reads), Lesson 4 and 5 keep it", () => {
    const wrong = /\b(PUT|POST|DELETE) \/api\/(snacks|special)[^"]{0,80}\b401\b/;
    assert.ok(wrong.test('a signed-out PUT /api/snacks/99999 with {} is 401') && !wrong.test("GET /api/staff/nothing is 401"), "the guard can fail");
    assert.equal(wrong.exec(strip(lessonN(3))), null, `Lesson 3 says: ${wrong.exec(strip(lessonN(3)))?.[0]}`);
    assert.ok(/\/api\/staff\/nothing/.test(strip(lessonN(3))), "Lesson 3's boss battle says what a stranger gets at an address nobody built");
  });

  test("blocks that come after a lesson's Part 2 never talk about Part 2 as still to come", () => {
    const future = /\bPart 2 (proves|shows|looks|makes|gives)\b|\byou will [a-z ]{0,40}\bPart 2\b/i;
    assert.ok(future.test("You will see it yourself in Part 2.") && future.test("Part 2 proves it.") && !future.test("You saw it yourself in Part 2."), "the guard can fail");
    for (const l of mine) {
      const after = [...(l.activities ?? []).filter((a) => /^(error-clinic|make-your-own)/.test((a as { id?: string }).id ?? "")), l.game, l.practice].filter(Boolean);
      for (const b of after) assert.equal(future.exec(strip(b)), null, `Lesson ${l.n}: ${future.exec(strip(b))?.[0]}`);
    }
  });

  test("a stuck solution shows what the check depends on: all four pages of Lesson 4's bar, the pom block of Lesson 1, the wall for the accounts and the cashier page", () => {
    const byEx = (ex: string) => checkpoints.flatMap((g) => g.tasks).find((t) => t.example === ex)!;
    const four = byEx(EXL.r4Bars).solution!;
    for (const page of [S.ADD_SNACK_HTML_V4, S.EDIT_SNACK_HTML_V4, S.SPECIAL_HTML_V4, S.ORDERS_HTML_V4]) assert.ok(four.includes(page), "a page is missing from the stuck solution");
    assert.ok(byEx(EXL.r1Sizes).solution!.includes(S.POM_CRYPTO_DEP));
    for (const ex of [EXL.r5Accounts, EXL.r5CashierPage, EXL.r5Cashier]) assert.ok(byEx(ex).solution!.includes(S.AUTH_WALL_V5), "the wall is missing from a stuck solution");
  });

  test("the session-id line has no console check, and the lab says how to see it yourself in DevTools; the audit gives each caller's six numbers; the checkpoint intro counts its three lines", () => {
    const l2b = strip(lessonN(2));
    assert.ok(/only the Application tab shows it/.test(l2b) && /changeSessionId/.test(l2b));
    const l5 = strip(lessonN(5));
    assert.ok(/private window \(Ctrl\+Shift\+N\) on localhost:8080\/login\.html, where nobody is signed in/.test(l5) && /on any page of your app/.test(l5) && /sign in on login\.html as your cashier/.test(l5) && /sign in on login\.html as owner/.test(l5), "the audit does not say how to get each caller's answers");
    assert.ok(!/sign out \(or use a private window\)/.test(l5));
    const intro = (lessonN(2).activities ?? []).filter((a): a is JsonCheckGame => (a as { id?: string }).id === "checkpoint-who-am-i")[0].intro;
    assert.ok(/Three lines/.test(intro) && /third line SIGNS YOU OUT/.test(intro));
  });

  test("copy names no weekday and never says tomorrow, yesterday or today for a lesson, and never talks about a LATER lesson as if it had happened", () => {
    const weekday = /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/;
    assert.ok(weekday.test("this week's Monday") && !weekday.test("Week 10"), "the guard can fail");
    assert.ok(!/\b(tomorrow|yesterday)\b/i.test(everything), "a lesson says tomorrow or yesterday");
    assert.ok(!weekday.test(prose), `a weekday is named: ${weekday.exec(prose)?.[0]}`);
    assert.ok(!/\btoday\b/i.test(prose.replace(/today's special/gi, "")), `a lesson says today: ${/.{30}\btoday\b.{20}/i.exec(prose)?.[0]}`);
    const past = (text: string, n: number) => new RegExp(`Lesson ${n}'s (code|lab|lines|mission|endpoint|method|first version|api\\.js|helper|filter|repositor|canteen_|staff)|from Lesson ${n}\\b|in Lesson ${n}[,.]? (you|we|the)`).test(text);
    assert.ok(past("Lesson 4's code", 4), "the later-lesson guard can fail");
    for (const l of lessons) {
      const text = JSON.stringify(l);
      for (let later = l.n + 1; later <= 10; later++) assert.ok(!past(text, later), `lesson ${l.n} mentions Lesson ${later} as if it were past`);
    }
  });

  test("no student-facing string asks for paper", () => {
    assert.ok(/\bpaper\b/i.test("sketch it on paper"), "the guard can fail");
    assert.ok(!/\bpaper\b/i.test(prose), `a string mentions paper: ${/.{40}\bpaper\b.{20}/i.exec(prose)?.[0]}`);
  });

  test("no student-facing text of Lessons 1 to 5 points at another step or mission by its position: it names the step by what it does", () => {
    const ordinal = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|\\d+)";
    const POSITIONAL = new RegExp(
      [
        `\\b(?:step|mission)s?\\s+(?:${ordinal}|above|below)\\b`,
        `\\b(?:next|last|previous|prior|earlier|preceding|following|final|first|second|third|fourth|fifth|one more|other)\\s+(?:step|mission)s?\\b`,
        `\\b(?:step|mission)s?\\s+(?:before|after|back|ago)\\b`,
        `\\b(?:${ordinal}|a few|several|some)\\s+(?:step|mission)s?\\s+(?:back|ago|earlier|before|above|below|later|after|on)\\b`,
        `\\b(?:above|below)\\s+(?:step|mission)s?\\b`,
      ].join("|"),
      "i",
    );
    // the guard can fail: every kind of positional reference is seen, a step named by what it does and a reference to a LESSON are not
    for (const bad of [
      "runs the Week 10 line from step three",
      "Look at step 3 again",
      "the next step makes it",
      "the last step left you signed in",
      "the step before",
      "the previous step",
      "two steps back",
      "the mission above",
      "the mission below",
      "the first step of Part 1",
      "in the first mission",
      "Mission 2 shows it",
      "the next mission",
      "the last mission",
      "the steps after that",
      "the NEXT STEP starts with a sign-in",
    ]) {
      assert.ok(POSITIONAL.test(bad), `the guard does not see: ${bad}`);
    }
    for (const fine of [
      "the next lesson",
      "the last lesson of this Day",
      "in the step called The first wall",
      "the step about the rule for next",
      "the lab step that adds and removes tryout1",
      "Skip this mission",
      "the mission about the rule for next",
      "the Compare mission of Part 1",
      "one step at a time",
    ]) {
      assert.ok(!POSITIONAL.test(fine), `the guard has a false alarm on: ${fine}`);
    }
    // every string a student reads in Lessons 1 to 5: not the captured answers, the console lines, or the stuck solutions (code)
    const skip = new Set(["example", "previousStage", "command", "solution"]);
    const found: string[] = [];
    let strings = 0;
    const walk = (o: unknown, where: string) => {
      if (typeof o === "string") {
        strings++;
        const m = POSITIONAL.exec(o);
        if (m) found.push(`${where}: "${o.slice(Math.max(0, m.index - 40), m.index + m[0].length + 30).replace(/\s+/g, " ")}"`);
        return;
      }
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${where}[${i}]`)); return; }
      for (const [k, v] of Object.entries(o)) if (!skip.has(k)) walk(v, `${where}.${k}`);
    };
    for (const l of mine) walk(l, `Lesson ${l.n}`);
    assert.ok(strings > 1500, `only ${strings} strings were read`);
    assert.deepEqual(found, [], `a positional reference to a step or mission:\n${found.join("\n")}`);
  });

  test("a hint says where to look and never repeats the answer it belongs to: no four-word run of the keyed option appears in the mission's hint", () => {
    const words = (t: string) => t.toLowerCase().match(/[a-z0-9$_.]+/g) ?? [];
    const runs = (t: string, n: number) => {
      const w = words(t);
      const out = new Set<string>();
      for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
      return out;
    };
    const leak = (hint: string, key: string): string | null => {
      if (hint.toLowerCase().includes(key.toLowerCase())) return "the whole option";
      const kw = words(key);
      if (kw.length < 4) return kw.length > 0 && new RegExp(`(^|[^a-z0-9])${kw.join("[^a-z0-9]+")}([^a-z0-9]|$)`, "i").test(hint) ? "the short option" : null;
      const k = runs(key, 4);
      for (const r of runs(hint, 4)) if (k.has(r)) return `the run "${r}"`;
      return null;
    };
    // the guard can fail
    assert.ok(leak("Whoever can read the table can read every password: think again.", "Whoever can read the table can read every password and sign in as anybody"));
    assert.ok(leak("It is 403 here.", "403"));
    assert.equal(leak("Think about who can open a table.", "Whoever can read the table can read every password and sign in as anybody"), null);
    let checked = 0;
    const walk = (o: unknown, where: string) => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${where}[${i}]`)); return; }
      const m = o as { hint?: unknown; check?: { choices?: string[]; answer?: number } };
      if (typeof m.hint === "string" && m.check?.choices && typeof m.check.answer === "number") {
        checked++;
        const found = leak(m.hint, m.check.choices[m.check.answer]);
        assert.equal(found, null, `${where}: the hint repeats ${found} of the keyed answer: ${m.hint.slice(0, 80)}`);
      }
      for (const [k, v] of Object.entries(o)) if (k !== "example" && k !== "previousStage") walk(v, `${where}.${k}`);
    };
    for (const l of mine) walk(l, `Lesson ${l.n}`);
    assert.ok(checked > 60, `only ${checked} hints were checked`);
  });

  test("a checkpoint hint says where to look and never holds a statement or a call of the task's stuck solution (Lessons 1 to 5)", () => {
    const norm = (t: string) => t.replace(/\s+/g, " ").trim();
    /** The statements of a piece of code: split at line ends, semicolons and braces; short or comment-like pieces are dropped. */
    const statements = (code: string) => norm(code.replace(/\n/g, " ; ").replace(/[{}]/g, " ; ")).split(";").map(norm).filter((x) => x.length >= 14 && /[A-Za-z]{3}/.test(x) && !/^(\/\/|import |package |@|<!--)/.test(x));
    /** A call with something between its brackets, written the way code writes it, e.g. getSession(false). */
    const calls = (code: string) => [...new Set(code.match(/[A-Za-z_][\w.]*\([^()\s][^()]*\)/g) ?? [])].filter((x) => x.length >= 12);
    const leaks = (hint: string, solution: string) => {
      const h = norm(hint);
      return [...statements(solution).filter((x) => h.includes(x)), ...calls(solution).filter((x) => hint.includes(x))];
    };
    // the guard can fail
    assert.deepEqual(leaks("Use HttpSession session = request.getSession(false); first", "if (x) {\n  HttpSession session = request.getSession(false);\n}"), ["HttpSession session = request.getSession(false)", "request.getSession(false)"]);
    assert.deepEqual(leaks("Look at logout(): what does the session call hand back?", "HttpSession session = request.getSession(false);"), []);
    const ids = new Set(mine.map((l) => l.n));
    let seen = 0;
    const bad: string[] = [];
    for (const g of checkpoints) {
      const lesson = lessons.find((l) => (l.activities ?? []).includes(g as never));
      if (!lesson || !ids.has(lesson.n)) continue;
      for (const t of g.tasks) {
        if (!t.hint || !t.solution) continue;
        seen++;
        const found = leaks(t.hint, t.solution);
        if (found.length) bad.push(`Lesson ${lesson.n}, ${g.id}: ${found.join(" | ")}  <- ${t.hint.slice(0, 80)}`);
      }
    }
    assert.deepEqual(bad, [], "a hint holds part of the stuck solution");
    assert.ok(seen >= 20, `${seen} hints checked`);
  });

  test("a command pasted into a lesson string is followed by a blank line", () => {
    const tail = ".then(copy)";
    const glued = (text: string, at: number) => { const next = text.slice(at + tail.length, at + tail.length + 2); return !(next.startsWith("\\n") || next.startsWith('"')); };
    assert.ok(glued("x.then(copy)Write what it says.", 1) && !glued("x.then(copy)\\n\\nWrite", 1) && !glued('x.then(copy)"', 1), "the guard can see a command glued to a sentence");
    let checked = 0;
    for (let at = prose.indexOf(tail); at >= 0; at = prose.indexOf(tail, at + 1)) {
      assert.ok(!glued(prose, at), `a command is followed by text on the same line: ${prose.slice(at - 20, at + 50)}`);
      checked++;
    }
    assert.ok(checked > 20, `only ${checked} commands found`);
  });

  test("a code block in a lab step is its own paragraph: a code constant is preceded and followed by a blank line", () => {
    const code = [S.AUTH_WALL_V3, S.AUTH_WALL_V4, S.AUTH_WALL_V5, S.LOGIN_CONTROLLER_V2, S.PASSWORD_CONFIG, S.HASH_SCRATCH_V1, S.ACCOUNT_CONTROLLER_V5, S.LOGIN_HTML].map((c) => JSON.stringify(c).slice(1, -1));
    const text = prose;
    let found = 0;
    for (const c of code) {
      const at = text.indexOf(c);
      if (at < 0) continue;
      found++;
      assert.ok(text.slice(Math.max(0, at - 4), at) === "\\n\\n" || text.slice(Math.max(0, at - 5), at) === "```\\n" /* the fence line of codeBlock */ || at === 0 || text[at - 1] === '"', `a code block is not preceded by a blank line: ${c.slice(0, 40)}`);
    }
    assert.ok(found >= 6, `${found} code blocks found`);
  });

  test("no hint, explanation, quiz or message hands out a search count: nothing in Lessons 1-5 pastes a search, and no text says 'N results'", () => {
    const leak = /\b\d+ (results|matches|files)\b|found \d+ (times|results)|\b(zero|one|two|three|four|five) results\b/i;
    assert.ok(leak.test("the search shows 5 results") && !leak.test("the search shows its results"), "the guard can fail");
    assert.ok(!leak.test(prose), `a search count is handed out: ${leak.exec(prose)?.[0]}`);
    for (const l of mine) for (const g of (l.activities ?? []).filter((a): a is JsonCheckGame => (a as { kind?: string }).kind === "json-check")) for (const t of g.tasks) assert.ok(t.command || t.url, `${g.id}: a Lesson 1-5 task is a pasted search`);
  });

  test("no message or hint has a modal verb with no verb after it", () => {
    const re = /\b(should|must|will|can) (from|to the|in the)\b/;
    assert.ok(re.test("addSnack should from the first lesson") && !re.test("addSnack should carry it from"), "the guard can fail");
    assert.ok(!re.test(prose), `a modal verb is missing its verb: ${re.exec(prose)?.[0]}`);
  });

});

describe("week 11: quiz answers don't cluster on one position", () => {
  const positions = (lesson: number) => {
    const all: number[] = [];
    for (const { lesson: n, b } of blocks()) {
      if (n !== lesson) continue;
      if (b.kind === "quest") for (const m of (b as unknown as QuestGame).missions) if (m.check) all.push(m.check.answer);
      if (b.kind === "boss-battle") for (const q of (b as unknown as BossBattleGame).questions) all.push(q.answer);
    }
    return all;
  };
  const worstShare = (list: number[]) => Math.max(...[0, 1, 2].map((i) => list.filter((x) => x === i).length)) / list.length;

  test("the measure can fail", () => {
    assert.equal(worstShare([0, 0, 0, 0, 1]), 0.8);
    assert.ok(worstShare([0, 1, 2, 0, 1, 2]) < 0.4);
  });

  test("no answer position carries more than half of a lesson's questions, or 40% of the week", () => {
    const week: number[] = [];
    for (const l of lessons) {
      const list = positions(l.n);
      week.push(...list);
      assert.ok(list.length >= 10, `lesson ${l.n}: too few questions to measure`);
      assert.ok(worstShare(list) <= 0.5, `lesson ${l.n}: one position holds ${Math.round(worstShare(list) * 100)}% of the answers`);
    }
    assert.ok(worstShare(week) <= 0.4, `the week: one position holds ${Math.round(worstShare(week) * 100)}%`);
  });

  test("every quiz has one right answer that is not repeated among the wrong ones", () => {
    for (const { b } of blocks()) {
      const qs = b.kind === "quest" ? (b as unknown as QuestGame).missions.flatMap((m) => (m.check ? [m.check] : [])) : b.kind === "boss-battle" ? (b as unknown as BossBattleGame).questions : [];
      for (const q of qs) {
        const choices = (q as { choices: string[] }).choices;
        assert.equal(choices.length, 3);
        assert.equal(new Set(choices).size, 3, `a quiz repeats a choice: ${choices.join(" | ").slice(0, 80)}`);
      }
    }
  });
});

describe("week 11: day shape", () => {
  test("Day k holds Lesson 2k-1 and Lesson 2k; each Day's step keys are unique and it has one turn-in", () => {
    assert.deepEqual(days.map((d) => d.day), days.map((_, i) => `Day ${i + 1}`));
    for (const [i, d] of days.entries()) assert.deepEqual([d.number, d.secondLesson?.number], [2 * i + 1, 2 * i + 2], `${d.day}: lesson numbers`);
    assert.equal(lessons.length, EXPECTED_LESSONS);
    assert.deepEqual(lessons.map((l) => l.n), Array.from({ length: EXPECTED_LESSONS }, (_, i) => i + 1));
    for (const d of days) {
      const steps = daySteps(d);
      const keys = steps.map((s) => s.key);
      assert.equal(new Set(keys).size, keys.length, `${d.day}: duplicate step keys`);
      assert.equal(steps.filter((s) => s.kind === "turn-in").length, 1);
    }
  });

  test("every lesson has a warm-up, a labelled Part 1 lab and Part 2 lab, an error clinic, a make-your-own, a boss battle of 10 to 12 questions, and an exit ticket", () => {
    for (const l of lessons) {
      const id = (base: string) => (l.n % 2 === 0 ? `${base}-2` : base);
      assert.ok(l.warmupGame, `lesson ${l.n}: no warm-up`);
      const ids = (l.activities ?? []).map((a) => a.id);
      assert.ok(ids.includes(id("real-lab")) && ids.some((x) => x.startsWith("p2-lab")), `lesson ${l.n}: Part 1 or Part 2 lab missing`);
      assert.ok(ids.includes(id("error-clinic")) && ids.includes(id("make-your-own")), `lesson ${l.n}: clinic or make-your-own missing`);
      const parts = (l.activities ?? []).map((a) => (a as { title?: string }).title ?? "");
      assert.ok(parts.some((t) => /Part 1 · Real lab/.test(t)) && parts.some((t) => /Part 2 · Lab/.test(t)), `lesson ${l.n}: labs are not labelled Part 1 and Part 2`);
      const boss = l.game as unknown as BossBattleGame;
      assert.equal(boss.kind, "boss-battle");
      assert.ok(boss.questions.length >= 10 && boss.questions.length <= 12, `lesson ${l.n}: ${boss.questions.length} boss questions`);
      const steps = typeof l.practice === "string" ? [l.practice] : l.practice.steps;
      assert.ok(steps.length >= 6, `lesson ${l.n}: exit ticket too short`);
    }
  });

  test("Lessons 1, 2 and 5 have a short real video with minutes and a note on what to skip; Lessons 3 and 4 have none; Lesson 5 has the audit and the hand-in", () => {
    assert.equal(lessonN(3).videos.length, 0, "Lesson 3 has no video");
    assert.equal(lessonN(4).videos.length, 0, "Lesson 4 has no video");
    for (const n of [1, 2, 5]) assert.ok(lessonN(n).videos.length === 1, `lesson ${n}: one video`);
    const l5 = (lessonN(5).activities ?? []).map((a) => a.id);
    assert.ok(l5.includes("self-audit") && l5.includes("screenshot-whole-week"));
    const audit = lessonN(5).activities!.find((a) => a.id === "self-audit") as unknown as { steps: string[] };
    assert.ok(audit.steps.length >= 12 && audit.steps.length <= 18, `the audit has ${audit.steps.length} lines`);
    for (const l of lessons) {
      for (const v of l.videos) {
        assert.match(v.youtubeId, /^[A-Za-z0-9_-]{11}$/);
        assert.match(v.length, /^\d+:\d\d$/);
        const text = typeof v.practice === "string" ? v.practice : v.practice?.intro ?? "";
        assert.ok(/\d+:\d\d/.test(text), `lesson ${l.n}: ${v.title}: the watch note names no minutes`);
        assert.ok(/skip|not|never|don't|stop/i.test(text), `lesson ${l.n}: ${v.title}: the watch note says nothing about what NOT to copy`);
      }
    }
  });

  test("the week's reading is official pages only", () => {
    assert.ok(unit3Week11.reading.length >= 9);
    for (const r of unit3Week11.reading) assert.match(r.url, /^https:\/\/(docs\.spring\.io|dev\.mysql\.com|developer\.mozilla\.org|jakarta\.ee|docs\.hibernate\.org|maven\.apache\.org|docs\.oracle\.com)\//, r.url);
  });

  test("the week has the fields the page needs", () => {
    assert.equal(unit3Week11.slug, "unit3-week11");
    assert.ok(unit3Week11.objectives.length >= 10 && unit3Week11.selfCheck.length >= 10 && unit3Week11.activity.steps.length === 10);
    assert.ok(unit3Week11.video.watchNotes.length >= 6);
    assert.equal(unit3Week11.status, "available");
  });
});

describe("week 11: it fits into the course", () => {
  test("it is registered after Week 10, and the roadmap no longer lists it", () => {
    const slugs = weeks.map((w) => w.slug);
    assert.ok(slugs.indexOf("unit3-week11") > slugs.indexOf("unit3-week10") && slugs.indexOf("unit3-week10") >= 0, "Week 11 must come after Week 10");
    assert.equal(slugs.filter((s) => s === "unit3-week11").length, 1);
    const items = roadmap.flatMap((r) => r.items);
    assert.ok(items.length >= 1);
    for (const item of items) assert.ok(!/^Weeks? 11\b|Weeks 11–12/.test(item), `the roadmap still lists Week 11: ${item}`);
  });
});

describe("week 11: one turn-in box per Day", () => {
  test("a first lesson of a two-lesson Day never sends the student to a box below, and the second lesson names both exit tickets", () => {
    const ticket = (l: LessonPlan) => (typeof l.practice === "string" ? l.practice : l.practice.intro ?? "");
    assert.ok(/turn-in box below/.test("into the turn-in box below."), "the guard can fail");
    for (const d of days) {
      if (!d.secondLesson) continue;
      assert.ok(!/turn-in box below/.test(ticket(d)), `${d.day}: the first lesson's exit ticket points at a box that comes after the second lesson`);
      assert.ok(/notes\.md/.test(ticket(d)) && /end of (the day|this Day)/.test(ticket(d)), `${d.day}: the first lesson doesn't say where its answers go`);
      assert.ok(/first lesson/.test(ticket(d.secondLesson)) && /turn-in box below/.test(ticket(d.secondLesson)), `${d.day}: the second lesson doesn't collect both tickets`);
    }
  });

  test("no two questions of a Day's two exit tickets are near-identical", () => {
    const words = (q: string) => new Set(q.toLowerCase().match(/[a-z']+/g) ?? []);
    const same = (a: string, b: string) => { const A = words(a), B = words(b); const i = [...A].filter((w) => B.has(w)).length; return i / (A.size + B.size - i) >= 0.6; };
    assert.ok(same("What would you tell a classmate who says the page should check the price too, because it is faster?", "What would you tell a student who says a page should check the price too, because it is faster?") && !same("What surprised you?", "Which mistake did you make most often?"), "the guard can fail");
    for (const d of days) {
      if (!d.secondLesson) continue;
      const steps = (l: LessonPlan) => (typeof l.practice === "string" ? [] : l.practice.steps);
      const qs = [...steps(d), ...steps(d.secondLesson)];
      assert.ok(qs.length >= 8, `${d.day}: the exit questions are found`);
      for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
        if (/surprised|still have/.test(qs[i]) && /surprised|still have/.test(qs[j])) continue;
        assert.ok(!same(qs[i], qs[j]), `${d.day}: near-identical exit questions: ${qs[i]} / ${qs[j]}`);
      }
    }
  });
});

describe("Lessons 1 to 5: no step is a wall of text", () => {
  /** Words of prose allowed in one mission or one checkpoint task, code left out. */
  const WORD_LIMIT = 120;
  /** Allowed exceptions, by `lesson:block-id#position`, each with its reason. */
  const EXCEPTIONS: Record<string, string> = {
    "1:make-your-own#0": "a menu of independent ideas: the student picks one, so no one reads the whole list as a single instruction",
    "3:make-your-own#0": "a menu of independent ideas: the student picks one, so no one reads the whole list as a single instruction",
    "4:make-your-own-2#0": "a menu of independent ideas: the student picks one, so no one reads the whole list as a single instruction",
  };
  /** The code a step pastes in: every long string a lab imports (page files, Java, SQL, console lines). */
  const codeConstants = [...Object.values(W10_COMMANDS), ...Object.values(S), ...Object.values(LC), STAFF_HTML_EDITS, OTHER_PAGE_EDITS]
    .filter((v): v is string => typeof v === "string" && v.length > 15)
    .sort((a, b) => b.length - a.length);
  /** A paragraph is code when it has several lines, or when it is too short on plain lowercase words to be a sentence. */
  const isCode = (p: string) => p.trim().includes("\n") || p.split(/\s+/).filter((w) => /^[a-z]{2,}[,.:;)]?$/.test(w)).length < 8;
  const proseWords = (text: string) => {
    let rest = text;
    for (const c of codeConstants) rest = rest.split(c).join("\n\n");
    return rest.split(/\n\s*\n/).filter((p) => p.trim() && !isCode(p)).join(" ").split(/\s+/).filter(Boolean).length;
  };
  const steps = () =>
    mine.flatMap((l) =>
      [l.warmupGame, ...(l.activities ?? []), l.game]
        .filter(Boolean)
        .flatMap((b) => {
          const g = b as unknown as { id: string; intro?: string; steps?: unknown[]; missions?: { task: string }[]; tasks?: { goal: string }[] };
          return [
            ...(typeof g.intro === "string" ? [{ key: `${l.n}:${g.id}:intro`, text: g.intro }] : []),
            ...(g.steps ?? []).flatMap((s, i) => (typeof s === "string" ? [{ key: `${l.n}:${g.id}:steps#${i}`, text: s }] : [])),
            ...(g.missions ?? []).map((m, i) => ({ key: `${l.n}:${g.id}#${i}`, text: m.task })),
            ...(g.tasks ?? []).map((t, i) => ({ key: `${l.n}:${g.id}#${i}`, text: t.goal })),
          ];
        }),
    );

  test("the counter sees the steps and can fail: a planted long step is over the limit, its code is not counted", () => {
    assert.ok(steps().length > 100, "the counter found too few steps");
    assert.ok(steps().some((st) => st.key.endsWith(":intro")), "the counter found no activity intro");
    assert.ok(steps().some((st) => /:steps#\d+$/.test(st.key)), "the counter found no activity steps entry");
    const sentence = "This is a plain sentence of ordinary words that a student reads. ";
    assert.ok(proseWords(sentence.repeat(14)) > WORD_LIMIT);
    assert.ok(proseWords(sentence.repeat(3) + "\n\n" + S.AUTH_WALL_V5 + "\n\n" + sentence.repeat(3)) < WORD_LIMIT);
    assert.ok(proseWords(`${sentence}\n\nconst a = 1;\nconst b = 2;\nconst c = 3;`) < 20);
  });

  test(`no mission or checkpoint task has more than ${WORD_LIMIT} words outside its code`, () => {
    const found = new Set<string>();
    for (const st of steps()) {
      const n = proseWords(st.text);
      if (n > WORD_LIMIT) {
        found.add(st.key);
        assert.ok(EXCEPTIONS[st.key], `${st.key} has ${n} words of prose: split it into short steps (one action or one small idea each)`);
      }
    }
    for (const key of Object.keys(EXCEPTIONS)) assert.ok(found.has(key), `${key} is listed as an exception but is not over the limit any more: remove it`);
  });
});

describe("Lessons 2 to 5: a check that fails on a stale app or page says so, and the scratch address is never a way back", () => {
  const allTasks = checkpoints.flatMap((g) => g.tasks);
  const taskOfLine = (command: string) => {
    const t = allTasks.find((x) => x.command === command);
    assert.ok(t, "a task with that console line is missing");
    return t!;
  };
  /** Checks whose fix is a change to a .java file: the app may still run the old version, so the message must say to stop and run it again. Decided by key, listed here. */
  const JAVA_FIX: [string, string[]][] = [
    [LC.LOGIN_SENTENCES, ["unknown_status", "wrong_status", "same_sentence", "keys", "blank_status", "blank_sentence_mentions_blank"]],
    [LC.ME_AND_LOGOUT_SIGNED_OUT, ["me_status", "me_sentence", "me_keys", "logout_status", "me_after_logout_status"]],
    [LC.LOGIN_ANSWER_SHAPE, ["address_found", "keys", "answer_holds_no_hash"]],
    [LC.ME_SIGNED_IN, ["keys", "answer_holds_no_hash"]],
    [LC.SESSION_ENDS, ["logout_status", "me_after_logout_status"]],
    [LC.WALL_SIGNED_OUT, ["staff_snacks_status", "summary_status", "refusal_sentence", "refusal_keys", "refusal_to_a_browser_is_json", "menu_status", "one_snack_status", "login_status", "me_sentence"]],
    [LC.WALL_TRICKS, ["plain_address_refused", "semicolon_refused", "percent_refused", "summary_semicolon_refused", "unbuilt_address_refused"]],
    [LC.RULES_SIGNED_OUT, ["reads_stay_open", "customer_order_reaches_its_own_check", "add_refused", "edit_refused", "remove_refused", "available_refused", "special_refused", "order_change_refused", "order_cancel_refused", "unknown_write_refused", "refusal_keys"]],
    [LC.CUSTOMER_ORDERS, ["customer_order_passed_the_wall"]],
    [LC.ACCOUNTS_MANAGER, ["created_status", "created_keys", "duplicate_status", "duplicate_sentence_says_taken", "bad_role_status", "bad_role_sentence", "short_password_status", "bad_username_status", "spaces_only_password_status", "list_status", "list_has_the_new_account", "every_row_has_only_username_and_role", "list_holds_no_hash", "remove_unknown_status", "remove_status"]],
    [LC.CASHIER_WALL, ["snack_writes_refused_403", "refusal_sentence", "refusal_keys", "accounts_refused_403", "one_account_removal_refused_403", "staff_list_status", "summary_status", "may_change_orders", "signed_out_gets_401"]],
    [LC.CASHIER_PAGE, ["app_still_refuses_403"]],
  ];
  /** Checks whose fix is a change to a page file that the line reads from the open page: the message must say to press Ctrl+Shift+R (the shared sentence, or its own words). */
  const PAGE_FIX: [string, string[]][] = [
    [LC.LOGIN_PAGE, ["api_js_loaded", "the_form_did_something", "the_page_stops_the_browser_submitting_the_form", "line_starts_with_sorry", "line_shows_the_apps_sentence", "still_on_login_page"]],
    [LC.STAFF_BAR, ["bar_found", "bar_says_who", "has_sign_out_button", "table_has_rows"]],
    [LC.ADD_PAGE_BAR, ["bar_found", "bar_says_who", "has_sign_out_button"]],
    [LC.CASHIER_PAGE, ["add_form_hidden", "actions_heading_hidden", "every_manager_part_hidden", "no_row_button_shown", "table_has_rows"]],
  ];
  const messageOf = (command: string, path: string) => {
    const hits = taskOfLine(command).checks.filter((c) => c.path === path);
    assert.equal(hits.length, 1, `${path}: ${hits.length} checks with that key`);
    return hits[0].message ?? "";
  };
  const carriesRestart = (m: string) => m.endsWith(LC.RESTART_NOTE);
  const carriesReload = (m: string) => m.endsWith(LC.RELOAD_NOTE) || m.includes("Ctrl+Shift+R");

  test("the fragments are short, name no constant, and say what to do", () => {
    assert.match(LC.RESTART_NOTE, /still running the old version: stop it and run it again/);
    assert.match(LC.RELOAD_NOTE, /Ctrl\+Shift\+R/);
    for (const n of [LC.RESTART_NOTE, LC.RELOAD_NOTE]) assert.ok(n.split(/\s+/).length < 40 && /^ /.test(n) && /\.$/.test(n));
  });

  test("every Java-fix check carries the restart sentence, and no other check does", () => {
    assert.equal(carriesRestart("Use one sentence."), false, "the guard cannot fail");
    const listed = new Set<string>();
    for (const [cmd, paths] of JAVA_FIX) for (const p of paths) {
      assert.ok(carriesRestart(messageOf(cmd, p)), `${p} lacks the restart sentence`);
      listed.add(`${cmd}\u0000${p}`);
    }
    for (const t of allTasks) for (const c of t.checks) {
      if ((c.message ?? "").includes(LC.RESTART_NOTE)) assert.ok(listed.has(`${t.command}\u0000${c.path}`), `${c.path} carries the restart sentence but is not in the list`);
    }
  });

  test("every page-fix check says to press Ctrl+Shift+R", () => {
    assert.equal(carriesReload("Fix the tag."), false, "the guard cannot fail");
    for (const [cmd, paths] of PAGE_FIX) for (const p of paths) assert.ok(carriesReload(messageOf(cmd, p)), `${p} does not mention Ctrl+Shift+R`);
  });

  test("no text of Lessons 2 to 5 sends a student to the step that copies a value from the scratch address after Lesson 2 deleted it", () => {
    const found: string[] = [];
    const walk = (o: unknown, where: string) => {
      if (typeof o === "string") { if (/step called \\?"The first manager\\?"|\bthen \\?"The first manager\\?"/.test(o) || o.includes('"The first manager"')) found.push(where); return; }
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${where}[${i}]`)); return; }
      for (const [k, v] of Object.entries(o)) if (!["example", "previousStage", "command", "solution"].includes(k)) walk(v, `${where}.${k}`);
    };
    for (const l of mine.filter((x) => x.n >= 2)) walk(l, `Lesson ${l.n}`);
    assert.deepEqual(found, []);
    const t = taskOfLine(LC.LOGIN_ANSWER_SHAPE);
    const failedWhile = t.checks.find((c) => c.path === "app_failed_while_answering")!.message ?? "";
    for (const text of [failedWhile, t.hint ?? ""]) assert.ok(text.includes('the step called "The table" in Lesson 1') || /missing staff table/.test(text));
    assert.match(failedWhile, /step called "Only if the owner row is missing" in this lesson/);
    const repair = L2.lesson2.activities!.filter((a) => a.id === "only-if-sign-in-refuses") as unknown as QuestGame[];
    for (const m of repair[0].missions) assert.match(m.hint ?? "", /step called "Only if the owner row is missing" in this lesson/);
  });

  test("Lesson 2's first mistake hint and unknown-status message cover a missing table and a missing owner row, and a 500", () => {
    const quest = L2.lesson2.activities!.find((a) => a.id === "real-lab-2") as unknown as QuestGame;
    const m = quest.missions.find((x) => x.task.startsWith("Find the first mistake"))!;
    assert.match(m.hint ?? "", /same and mention a table or SQL, the table is missing: see the step called "The table" in Lesson 1/);
    assert.match(m.hint ?? "", /no such staff member, the owner row is missing: see the step called "Only if the owner row is missing" in this lesson/);
    assert.match(messageOf(LC.LOGIN_SENTENCES, "unknown_status"), /answered 500, the app failed while answering/);
  });

  test("Lesson 4's own-rule-table hint puts a GET /api/orders rule before the line that names it", () => {
    const quest = lessonN(4).activities!.find((a) => a.id === "make-your-own-2") as unknown as QuestGame;
    const hint = quest.missions[0].hint ?? "";
    assert.match(hint, /BEFORE the line that names \/api\/orders/);
    assert.match(hint, /first one that matches decides/);
    assert.doesNotMatch(hint, /as a new line above the last line of whoMay/);
    assert.match(quest.missions[0].task, /take your extra rule out again/);
  });

  test("no check message of Lessons 1 to 5 is longer than 75 words, appended notes included, and the shared notes are two short sentences that name Lesson 6 once", () => {
    const LIMIT = 75;
    const wordsIn = (m: string) => m.trim().split(/\s+/).length;
    assert.ok(wordsIn("word ".repeat(LIMIT + 1)) > LIMIT && wordsIn("word ".repeat(LIMIT)) <= LIMIT, "the counter cannot fail");
    const tooLong: string[] = [];
    let seen = 0;
    const walk = (o: unknown) => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      const rec = o as { checks?: { path?: string; message?: string }[] };
      if (Array.isArray(rec.checks)) for (const c of rec.checks) if (c.message) { seen++; if (wordsIn(c.message) > LIMIT) tooLong.push(`${c.path} (${wordsIn(c.message)} words)`); }
      for (const [k, v] of Object.entries(o)) if (k !== "example" && k !== "previousStage") walk(v);
    };
    mine.forEach(walk);
    assert.ok(seen > 100, `the walker found ${seen} messages`);
    assert.deepEqual(tooLong, []);
    for (const [name, note] of [["SIGN_IN_REFUSED_NOTE", LC.SIGN_IN_REFUSED_NOTE], ["RESTART_NOTE", LC.RESTART_NOTE], ["RELOAD_NOTE", LC.RELOAD_NOTE]]) {
      assert.ok(note.trim().split(/(?<=\.)\s+/).length <= 2, `${name} is longer than two sentences`);
    }
    assert.equal(LC.SIGN_IN_REFUSED_NOTE.split("Lesson 6").length - 1, 1, "the refused-sign-in note names Lesson 6 once");
    assert.match(LC.SIGN_IN_REFUSED_NOTE, /After you chose your own word in Lesson 6, sign in with that instead\.$/);
  });

  test("every statement of Lessons 1 to 5 that touches the staff table names the schema, and the lessons say where the table is made and why", () => {
    const stmts = [S.SQL_STAFF_CREATE, S.SQL_STAFF_INSERT_OWNER, S.SQL_STAFF_SELECT, S.SQL_STAFF_DESCRIBE, S.SQL_STAFF_SHAPE, S.SQL_STAFF_INSERT_TWIN, S.SQL_STAFF_TWIN_COMPARE, S.SQL_STAFF_DELETE_TWIN, S.SQL_STAFF_HASH_START, S.SQL_STAFF_REPAIR_OWNER, S.SQL_RESET_OWNER_PRACTICE, S.SQL_INSERT_OWNER_PRACTICE, LC.SQL_OWNER_ROW_LENGTH, LC.SQL_OWNER_ROLE_REPAIR];
    const bare = /\b(?:FROM|INTO|UPDATE|TABLE|DESCRIBE|JOIN)\s+staff\b|,\s*staff\b/i;
    assert.ok(bare.test("SELECT 1 FROM staff;") && bare.test("DESCRIBE staff;") && !bare.test("FROM school.staff;"), "the guard cannot fail");
    for (const st of stmts) {
      assert.ok(st.includes("school.staff"), st);
      assert.equal(bare.test(st), false, `a statement names no schema: ${st}`);
    }
    assert.equal(LC.SQL_OWNER_ROLE_REPAIR, "UPDATE school.staff SET role = 'manager' WHERE username = 'owner';");
    const table = L1.lesson1.activities!.flatMap((a) => ((a as unknown as QuestGame).missions ?? [])).find((m) => m.task.startsWith("The table."))!;
    assert.match(table.task, /school\.staff because your app always looks in the school database/);
    assert.match(table.task, /whichever connection is active/);
    const rows = JSON.stringify(L1) + JSON.stringify(L1B) + JSON.stringify(L2);
    assert.ok((rows.match(/SHOW TABLES FROM school;/g) ?? []).length >= 4, "the already-exists branches do not point at the schema");
    assert.doesNotMatch(rows, /table already exists, it is there, so compare/);
  });

  test("Lesson 2's check step reads the role as well as the length, and gives the one-line repair for a wrong role", () => {
    const quest = L2.lesson2.activities!.find((a) => a.id === "only-if-sign-in-refuses") as unknown as QuestGame;
    const check = quest.missions.find((m) => m.task.startsWith("Check the owner row"))!;
    assert.match(LC.SQL_OWNER_ROW_LENGTH, /SELECT username, role, LENGTH\(password_hash\)/);
    assert.match(check.task, /role manager and hash_length 60/);
    assert.ok(check.task.includes(LC.SQL_OWNER_ROLE_REPAIR));
    assert.match(quest.missions[0].task, /^Only if /);
    assert.match(quest.missions[0].task, /sent you here/);
    const missing = L2.lesson2.activities!.find((a) => a.id === "only-if-zero-rows") as unknown as QuestGame;
    assert.match(missing.missions[0].task, /^Only if .*sent you here/);
    assert.match(missing.intro ?? "", /sent you here/);
    const audit = JSON.stringify(L5.lesson5);
    assert.match(audit, /owner row holds a stored value, never the word itself, made by your own app \(Lesson 1\) or by the repair step of Lesson 2/);
    assert.doesNotMatch(audit, /its owner row was made from a hash your own app printed/);
  });

  test("Lesson 1 Part 2's twin step explains Duplicate entry 'twin'", () => {
    const q = L1B.lesson1Part2 ? JSON.stringify(L1B.lesson1Part2) : "";
    assert.match(q, /Duplicate entry 'twin'/);
  });
});

describe("Lesson 5: the accounts line also judges the username rule and the only-spaces rule; Lesson 1 Part 2 tells a refused request (400) from a missing address", () => {
  const tasks = checkpoints.flatMap((g) => g.tasks);
  const taskOf = (ex: string) => tasks.find((x) => x.example === ex)!;
  const failing = (answer: string, t: JsonCheckTask) => firstJsonFailure(JSON.parse(answer), t.checks);
  const words = (m: string) => m.trim().split(/\s+/).length;

  test("the real finished app passes, the arriving app fails, and each wrong version fails at its own key with its own message", () => {
    const t = taskOf(EXL.r5Accounts);
    assert.equal(rejects(EXL.r5Accounts, t), false);
    const ex = JSON.parse(EXL.r5Accounts);
    assert.equal(ex.bad_username_status, 400);
    assert.equal(ex.spaces_only_password_status, 400);
    assert.ok(rejects(PREVL.r5Accounts, t));
    const noUsername = MUTANT_ANSWERS["username-rule-removed"].r5Accounts;
    const noSpaces = MUTANT_ANSWERS["only-spaces-rule-removed"].r5Accounts;
    assert.equal(failing(noUsername, t)?.path, "bad_username_status");
    assert.equal(failing(noSpaces, t)?.path, "spaces_only_password_status");
    assert.match(failing(noUsername, t)!.message ?? "", /^Check the rule for username in AccountRequest/);
    assert.match(failing(noSpaces, t)!.message ?? "", /^Check the rules for password in AccountRequest/);
    // the wrong versions differ from the finished answer in exactly their own key (the line removed what the wrong app made)
    for (const [wrong, key] of [[noUsername, "bad_username_status"], [noSpaces, "spaces_only_password_status"]] as const) {
      const w = JSON.parse(wrong);
      assert.equal(w[key], 201);
      assert.equal(w.cleaned_up, true, "what the wrong app made was removed");
      for (const k of Object.keys(ex)) if (k !== key) assert.equal(w[k], ex[k], `${k} differs`);
    }
    // the guard can fail: dropping either check lets its wrong version pass
    const without = (path: string) => ({ ...t, checks: t.checks.filter((c) => c.path !== path) });
    assert.equal(rejects(noUsername, without("bad_username_status") as JsonCheckTask), false);
    assert.equal(rejects(noSpaces, without("spaces_only_password_status") as JsonCheckTask), false);
  });

  test("the two new messages start with what to do, run to at most 75 words with the restart sentence, and the stuck solution holds both rules", () => {
    const t = taskOf(EXL.r5Accounts);
    for (const path of ["bad_username_status", "spaces_only_password_status"]) {
      const m = t.checks.find((c) => c.path === path)!.message!;
      assert.match(m, /^Check /);
      assert.ok(words(m) <= 75, `${path}: ${words(m)} words`);
      assert.ok(m.endsWith(LC.RESTART_NOTE));
      assert.doesNotMatch(m, /\[a-z0-9\]|\[ -~\]|\.\*\[!-~\]|grad|attendance|teacher|tomorrow|today/i, `${path}: states the rule's text or a forbidden word`);
    }
    assert.ok(t.solution!.includes(S.ACCOUNT_CONTROLLER_V5) && S.ACCOUNT_CONTROLLER_V5.includes("username must be 3 to 30 lowercase letters or digits") && S.ACCOUNT_CONTROLLER_V5.includes("password must not be only spaces"));
    assert.match(t.goal, /a username with a space and a capital letter, and a word of only spaces/);
  });

  test("Lesson 1 Part 2: a 400 from the check address is its own key with a message about the parameter names, and the missing-address message no longer carries it", () => {
    for (const [key, ex] of [["r1CheckOwner", EXL.r1CheckOwner], ["r1CheckEdges", EXL.r1CheckEdges]] as const) {
      const t = taskOf(ex);
      assert.equal(JSON.parse(ex).check_address_refused_the_request, false);
      assert.equal(rejects(ex, t), false);
      const renamed = failing(MUTANT_ANSWERS["parameter-renamed"][key], t);
      assert.equal(renamed?.path, "check_address_refused_the_request", `${key}: the renamed parameter is judged by its own key`);
      assert.match(renamed!.message ?? "", /^Compare the names of the parameters/);
      assert.ok(words(renamed!.message ?? "") <= 75);
      assert.doesNotMatch(renamed!.message ?? "", /nobody built that address/);
      // the missing address and the app failing still say what they said
      assert.equal(failing((PREVL as Record<string, string>)[key], t)?.path, "check_address_found");
      assert.equal(failing(MUTANT_ANSWERS["staff-table-missing"][key], t)?.path, "app_failed_while_answering");
      const missing = t.checks.find((c) => c.path === "check_address_found")!.message!;
      assert.match(missing, /nobody built that address/);
      assert.doesNotMatch(missing, /400|parameter/, `${key}: the interim wording is still in the missing-address message`);
      assert.ok(words(missing) <= 75);
      // the guard can fail: without the new check the renamed parameter would pass the first two checks and fail on a missing key
      assert.notEqual(renamed?.path, "check_address_found");
    }
  });

  test("the two Lesson 1 Part 2 lines on a fake app: 400 is refused, 404 is missing, 500 is the app failing, and the key is false for a good answer", async () => {
    for (const name of ["CHECK_OWNER", "CHECK_EDGES"] as const) {
      const ask = async (status: number, body: unknown) => {
        const fetchFn = () => Promise.resolve({ status, headers: { get: () => "application/json" }, text: () => Promise.resolve(JSON.stringify(body)) });
        let out = "";
        const fn = new Function("fetch", "copy", "document", "console", `return ${LC[name]}`);
        await fn(fetchFn, (t: string) => { out = t; }, {}, { log() {} });
        return JSON.parse(out) as Record<string, unknown>;
      };
      const refused = await ask(400, { message: "Required request parameter is not present" });
      assert.equal(refused.check_address_found, true, name);
      assert.equal(refused.check_address_refused_the_request, true, name);
      const missing = await ask(404, { message: "No static resource" });
      assert.equal(missing.check_address_found, false, name);
      assert.equal(missing.check_address_refused_the_request, false, name);
      const failed = await ask(500, { message: "x" });
      assert.equal(failed.app_failed_while_answering, true, name);
      assert.equal(failed.check_address_refused_the_request, false, name);
      const good = await ask(200, { found: true, matches: true });
      assert.equal(good.check_address_refused_the_request, false, name);
      assert.equal(good.check_address_found, true, name);
    }
  });
});
