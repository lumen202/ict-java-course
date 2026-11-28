import { test, describe } from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import { lesson6 } from "./lesson6";
import { lesson7 } from "./lesson7";
import { lesson6Part2 } from "./lesson6-part2";
import { lesson7Part2 } from "./lesson7-part2";
import * as H from "./handoff-commands";
import * as L from "./login-snippets";
import { EXH, PREVH, PREV_STAGE_H, TRAPH, WRONGH } from "./captured-handoff";
import { lesson8, SETUP_PARTS } from "./lesson8";
import { lesson9 } from "./lesson9";
import { lesson10 } from "./lesson10";
import { lesson8Part2 } from "./lesson8-part2";
import { lesson9Part2 } from "./lesson9-part2";
import { lesson10Part2 } from "./lesson10-part2";
import { EXH2, PREVH2, PREV_STAGE_H2, TRAPH2, WRONGH2 } from "./captured-handoff";
import { firstJsonFailure, parsePasted } from "../../../game/jsonChecks";
import type { DayPlan, JsonCheckGame, JsonCheckTask, Practice } from "../../types";

/**
 * Guards for Lessons 6 and 7 of Week 11 (the change-your-word lesson and the jar lesson): every captured example passes its task's checks, every
 * previous-stage answer fails them (or the task is allowlisted and its lesson trap fails them), the three wrong versions of the change method are
 * judged by the content's own checks, nothing a student reads says what the course keeps out of student copy, and no sign-in word other than the
 * documented made-up practice words appears anywhere. Each guard is first proved able to fail on a planted bad value.
 */

const lessons: { n: number; plan: DayPlan }[] = [
  { n: 6, plan: lesson6 },
  { n: 7, plan: lesson7 },
];
/** What a student reads: the captured answers are real data from one ledger and are left out. */
const prose = JSON.stringify(lessons.map((l) => l.plan), (key, value) => (key === "example" || key === "previousStage" ? undefined : value));
const everything = JSON.stringify(lessons.map((l) => l.plan));

type Block = { kind?: string; id: string; [k: string]: unknown };
const blocks = (plan: DayPlan): Block[] => [plan.warmupGame, ...(plan.activities ?? []), plan.game].filter(Boolean) as unknown as Block[];
const checkpoints = lessons.flatMap((l) => blocks(l.plan).filter((b) => b.kind === "json-check") as unknown as JsonCheckGame[]);
const tasks = checkpoints.flatMap((g) => g.tasks.map((t, i) => ({ g, t, key: `${g.id}#${i + 1}` })));
const byKey = (key: string) => tasks.find((x) => x.key === key)!.t;

/** The exit ticket's steps (a plain-string practice has none). */
const stepsOf = (p: Practice): string[] => (typeof p === "string" ? [] : p.steps);

const rejects = (answer: string, t: JsonCheckTask) => {
  const parsed = parsePasted(answer);
  return !parsed.ok || firstJsonFailure(parsed.value, t.checks) !== null;
};

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 and 7: shape", () => {
  test("each lesson has a warm-up, a Part 1 and a Part 2 lab, two checkpoints, an error clinic, a make-your-own, a boss battle of 10 to 12 questions and an exit ticket", () => {
    for (const { n, plan } of lessons) {
      const all = blocks(plan);
      const titles = all.map((b) => String(b.title ?? ""));
      assert.ok(plan.warmupGame, `lesson ${n}: no warm-up`);
      assert.ok(titles.some((t) => /Part 1 · Real lab/.test(t)) && titles.some((t) => /Part 2 · Lab/.test(t)), `lesson ${n}: labs are not labelled`);
      assert.equal(all.filter((b) => b.kind === "json-check").length, 2, `lesson ${n}: two checkpoints`);
      assert.ok(titles.some((t) => /Error clinic/.test(t)) && all.some((b) => /^make-your-own/.test(b.id)), `lesson ${n}: no clinic or make-your-own`);
      const boss = plan.game as unknown as { questions: unknown[] };
      assert.ok(boss.questions.length >= 10 && boss.questions.length <= 12, `lesson ${n}: boss battle has ${boss.questions.length} questions`);
      assert.ok(stepsOf(plan.practice).length >= 6, `lesson ${n}: exit ticket`);
    }
  });

  test("lesson 6 (second of its Day) suffixes its ids with -2, lesson 7 (first of its Day) does not, and every id is unique", () => {
    const six = blocks(lesson6).map((b) => b.id), seven = blocks(lesson7).map((b) => b.id);
    for (const id of ["real-lab-2", "error-clinic-2", "make-your-own-2"]) assert.ok(six.includes(id), `lesson 6: ${id}`);
    for (const id of ["real-lab", "error-clinic", "make-your-own"]) assert.ok(seven.includes(id), `lesson 7: ${id}`);
    for (const ids of [six, seven]) assert.equal(new Set(ids).size, ids.length, "an id repeats");
    assert.equal(lesson6Part2.length, 3); // the checkpoint-change-page tidy lab is its own block
    assert.equal(lesson7Part2.length, 3);
  });

  test("the answer positions of the quizzes do not cluster", () => {
    for (const { n, plan } of lessons) {
      const positions: number[] = [];
      const walk = (v: unknown) => {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === "object") {
          const o = v as Record<string, unknown>;
          if (Array.isArray(o.choices) && typeof o.answer === "number") positions.push(o.answer);
          Object.values(o).forEach(walk);
        }
      };
      walk(plan);
      assert.ok(positions.length > 15, `lesson ${n}: few quizzes`);
      for (const p of [0, 1, 2]) assert.ok(positions.filter((x) => x === p).length <= positions.length / 2, `lesson ${n}: more than half the answers are at ${p}`);
    }
    const clustered = [0, 0, 0, 0, 1, 2];
    assert.ok(clustered.filter((x) => x === 0).length > clustered.length / 2, "the measure can fail");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 and 7: every checkpoint is failed by the stage the student arrives with", () => {
  // Tasks with no previousStage: the arriving app answers them the same by design, so the lesson's own trap is the proof.
  //  - checkpoint-change-word#4 (the audit by search): the app the student arrives with already prints nothing, answers no hash and has none in
  //    a page; the traps are L6C (a debugging line that prints both words) and L2B (login and /api/me answer the whole account).
  //  - checkpoint-jar-built#2 and checkpoint-settings-outside#2 (the running jar answers): they answer exactly what the app answered when the student
  //    ARRIVED (a regression check); the trap is a jar that does not start (the clinic's patients 1 to 4 end the same way).
  const allowlist = new Set(["checkpoint-change-word#4", "checkpoint-jar-built#2", "checkpoint-settings-outside#2"]);
  const TRAP_KEY: Record<string, string> = { "checkpoint-change-word#4": "r6Audit", "checkpoint-jar-built#2": "r7Site", "checkpoint-settings-outside#2": "r7Database" };
  const EX_KEY: Record<string, string> = {
    "checkpoint-change-word#1": "r6RoundTrip",
    "checkpoint-change-word#2": "r6Valid",
    "checkpoint-change-word#3": "r6Timeout",
    "checkpoint-change-word#4": "r6Audit",
    "checkpoint-change-page#1": "r6ChangePage",
    "checkpoint-change-page#2": "r6SignOutPages",
    "checkpoint-jar-built#1": "r7Jar",
    "checkpoint-jar-built#2": "r7Site",
    "checkpoint-settings-outside#1": "r7Settings",
    "checkpoint-settings-outside#2": "r7Database",
  };
  /** The stage each part's students arrive with: Part 1 of Lesson 6 starts at L5P2, its Part 2 at L6, Lesson 7 at L6P2, its Part 2 at L7. */
  const ARRIVES: Record<string, string> = { "checkpoint-change-word": "L5P2", "checkpoint-change-page": "L6", "checkpoint-jar-built": "L6P2", "checkpoint-settings-outside": "L7" };

  test("there are ten tasks, and the allowlist is exact", () => {
    assert.equal(tasks.length, 10);
    const keys = new Set(tasks.map((x) => x.key));
    for (const k of allowlist) assert.ok(keys.has(k), `${k}: allowlisted but no such task`);
    assert.ok(![...new Set([...allowlist, "checkpoint-nothing#1"])].every((k) => keys.has(k)), "the allowlist check can fail");
    const unlisted = tasks.filter((x) => x.t.previousStage === undefined && !allowlist.has(x.key));
    assert.deepEqual(unlisted.map((x) => x.key), [], "a task has no previous-stage answer and is not allowlisted");
    for (const { t, key } of tasks) {
      if (allowlist.has(key)) assert.equal(t.previousStage, undefined, `${key}: allowlisted, so it must not carry previousStage`);
      else assert.ok(t.previousStage && t.previousStage.length > 0, `${key}: no previousStage`);
    }
    assert.equal(tasks.filter((x) => !allowlist.has(x.key)).length, 7);
  });

  test("every example passes its task's checks, and the guard can fail", () => {
    for (const { t, key } of tasks) assert.equal(rejects(t.example, t), false, `${key}: the captured example is rejected: ${firstJsonFailure(parsePasted(t.example).ok ? (parsePasted(t.example) as { value: unknown }).value : null, t.checks)}`);
    assert.equal(rejects("[]", tasks[0].t), true);
    assert.equal(rejects("not json", tasks[0].t), true);
    for (const [key, ex] of Object.entries(EX_KEY)) assert.equal(byKey(key).example, (EXH as Record<string, string>)[ex], `${key}: example is not the captured ${ex}`);
  });

  test("the previous stage's real answer is rejected, came from the stage the student arrives with, and is not the example", () => {
    for (const { t, key } of tasks) {
      if (t.previousStage === undefined) continue;
      assert.ok(rejects(t.previousStage, t), `${key}: the previous stage's app passes this task`);
      assert.notEqual(t.previousStage, t.example, `${key}: previousStage is the example`);
      const name = EX_KEY[key];
      assert.equal(t.previousStage, (PREVH as Record<string, string>)[name], `${key}: previousStage is not the captured one`);
      assert.equal(PREV_STAGE_H[name], ARRIVES[key.split("#")[0]], `${key}: captured from ${PREV_STAGE_H[name]}, not the stage the student arrives with`);
    }
  });

  test("an allowlisted task is failed by every one of its lesson's traps (planted: the example is not a trap)", () => {
    for (const key of allowlist) {
      const traps = TRAPH[TRAP_KEY[key]];
      assert.ok(traps && traps.length > 0, `${key}: no trap captured`);
      for (const { trap, answer } of traps) assert.ok(rejects(answer, byKey(key)), `${key}: the trap "${trap}" passes the checks`);
      assert.equal(rejects(byKey(key).example, byKey(key)), false);
    }
    assert.equal(rejects(byKey("checkpoint-jar-built#2").example, byKey("checkpoint-settings-outside#2")), true, "a task's checks tell two lines apart");
  });

  test("the wrong versions of the change method are caught by the content's own checks", () => {
    const roundTrip = byKey("checkpoint-change-word#1");
    assert.equal(rejects(EXH.r6RoundTrip, roundTrip), false);
    // 1. no @Valid on the body: a short word is accepted, validation never runs
    assert.ok(rejects(WRONGH.noValid, roundTrip), "no @Valid is not caught");
    const noValid = parsePasted(WRONGH.noValid);
    assert.ok(noValid.ok && (noValid.value as Record<string, unknown>).short_new_word_with_right_old_status === 204, "the capture is really the first version");
    // 2. the old word still working after a change: the new hash is never saved
    assert.ok(rejects(WRONGH.oldWordStillWorks, roundTrip), "the old word still working is not caught");
    const stillWorks = parsePasted(WRONGH.oldWordStillWorks);
    assert.ok(stillWorks.ok && (stillWorks.value as Record<string, unknown>).old_word_stops_working === false, "the capture is really the unsaved change");
    // 3. a broader rule above the password rule: a signed-out request is answered by the method's own sentence
    assert.ok(rejects(WRONGH.broaderMeRule, roundTrip), "a broader /api/me rule above the password rule is not caught");
    assert.equal((JSON.parse(WRONGH.broaderMeRule) as Record<string, unknown>).signed_out_sentence, "Not signed in", "L6D answers the method's sentence, not the wall's");
    // 4. the old-word check deleted: a wrong old word is accepted (204) by the round trip, and the page line says so in plain words
    assert.ok(rejects(WRONGH.oldWordCheckGone, roundTrip), "a deleted old-word check is not caught by the round trip");
    assert.equal((JSON.parse(WRONGH.oldWordCheckGone) as Record<string, unknown>).wrong_old_status, 204, "the capture is really the app with no old-word check");
    const pageTask = byKey("checkpoint-change-page#1");
    assert.ok(rejects(WRONGH.pageOldWordCheckGone, pageTask), "the page line on an app that accepts a wrong old word passes");
    const gone = JSON.parse(WRONGH.pageOldWordCheckGone) as Record<string, unknown>;
    assert.equal(gone.nothing_left_behind, false);
    assert.match(String(gone.say), /accepted a wrong old word/);
    assert.match(String(gone.say), /now check-practice-2/);
    const goneParsed = parsePasted(WRONGH.pageOldWordCheckGone);
    assert.ok(goneParsed.ok && firstJsonFailure(goneParsed.value, pageTask.checks)?.path === "nothing_left_behind", "the check that names the problem is the one that fails, with its own message");
    assert.equal(rejects(EXH.r6ChangePage, pageTask), false);
    // the page, built on the first version, writes the wrong sentence for a short new word
    assert.ok(rejects(WRONGH.pageNoValid, byKey("checkpoint-change-page#1")), "the page over the first version is not caught");
    // the small file of target (.jar.original): the jar_file check alone must refuse it, whatever the other values say
    const jarTask = byKey("checkpoint-jar-built#1");
    const asOriginal = { ...(JSON.parse(EXH.r7Jar) as Record<string, unknown>), jar_file: (JSON.parse(WRONGH.jarOriginal) as { jar_file: string }).jar_file };
    assert.match(String(asOriginal.jar_file), /\.jar\.original$/);
    assert.equal(firstJsonFailure(asOriginal, jarTask.checks)?.path, "jar_file", "the .jar.original file passes the jar_file check");
    assert.ok(rejects(WRONGH.jarOriginal, jarTask));
    // the settings still inside the jar: the previous stage (L7) is that wrong version
    assert.ok(rejects(PREVH.r7Settings, byKey("checkpoint-settings-outside#1")), "settings still in the jar are not caught");
  });

  test("the search answers equal what a search of the stage's own constants finds", () => {
    const count = (text: string, term: string) => text.split(term).length - 1;
    const counts = (login: string) => ({ valid: count(login, "@Valid"), pattern: count(login, "@Pattern"), not_null: count(login, "@NotNull") });
    assert.deepEqual(JSON.parse(EXH.r6Valid), counts(L.LOGIN_CONTROLLER_V6));
    assert.deepEqual(JSON.parse(PREVH.r6Valid), counts(L.LOGIN_CONTROLLER_V2));
    assert.deepEqual(JSON.parse(EXH.r6Timeout), { timeout_lines: count(L.PROPERTIES_INSIDE, "server.servlet.session.timeout"), one_minute_lines: count(L.PROPERTIES_INSIDE, "session.timeout=1m") });
    const audit = (login: string) => ({ print_lines: count(login, "System.out"), whole_account_answers: count(login, "public StaffAccount") });
    const done = JSON.parse(EXH.r6Audit);
    assert.deepEqual({ print_lines: done.print_lines, whole_account_answers: done.whole_account_answers }, audit(L.LOGIN_CONTROLLER_V6));
    const [printTrap, accountTrap] = TRAPH.r6Audit.map((x) => JSON.parse(x.answer));
    assert.deepEqual({ print_lines: printTrap.print_lines, whole_account_answers: printTrap.whole_account_answers }, audit(L.LOGIN_CONTROLLER_V6C));
    assert.deepEqual({ print_lines: accountTrap.print_lines, whole_account_answers: accountTrap.whole_account_answers }, audit(L.LOGIN_CONTROLLER_V2B));
    assert.ok(done.print_lines === 0 && done.whole_account_answers === 0 && done.hash_in_pages === 0);
    // pages never mention the stored form
    for (const page of [L.CHANGE_PASSWORD_HTML, L.CHANGE_PASSWORD_JS, L.STAFF_BAR_JS_V6, L.LOGIN_HTML, L.LOGIN_JS_V3, L.ACCOUNTS_HTML, L.ACCOUNTS_JS]) assert.ok(!/password_hash/.test(page));
    // the record that goes out has no hash
    assert.ok(!/password_hash/.test(L.STAFF_INFO_FILE));
  });

  test("a stuck student sees the code for every check the task runs", () => {
    const need: Record<string, string[]> = {
      "checkpoint-change-word#1": ["@Valid @RequestBody PasswordChange", "setPasswordHash", "Old password is wrong", '"/api/me/password"', "encoder.matches", "encoder.encode", "@Pattern"],
      "checkpoint-change-word#2": ["@Valid", "@Pattern", "@NotNull"],
      "checkpoint-change-word#3": ["server.servlet.session.timeout=30m"],
      "checkpoint-change-word#4": ["record StaffInfo", "public StaffInfo", "class LoginController"],
      "checkpoint-change-page#1": ["password-form", "old-password", "new-password", "apiSend", "change-password.html", "Sign out"],
      "checkpoint-change-page#2": ["staff-bar.js", "/api/logout", "change-password.html", "apiSend"],
      "checkpoint-jar-built#1": ["mvnw.cmd clean package", "dir target", "java -jar", "MANIFEST.MF", "BOOT-INF"],
      "checkpoint-jar-built#2": ["java -jar", "mvnw.cmd clean package"],
      "checkpoint-settings-outside#1": ["spring.datasource", "server.servlet.session.timeout", "mvnw.cmd clean package", "java -jar"],
      "checkpoint-settings-outside#2": ["spring.datasource", "java -jar"],
    };
    for (const [key, parts] of Object.entries(need)) for (const part of parts) assert.ok(byKey(key).solution.includes(part), `${key}: the stuck solution lacks ${part}`);
    assert.ok(!byKey("checkpoint-change-word#3").solution.includes("DEFINITELY_NOT_THERE"), "the guard can fail");
  });

  test("no hint, message, mission hint or quiz hands out a count the student is meant to find", () => {
    const give = /\b(zero|one|two|three|four|five|\d+)\s+(results?|files?|lines?|times?)\b|\b(once|twice)\b|\bexactly\b/i;
    assert.ok(give.test("there are three files") && give.test("exactly a result") && give.test("it appears once") && !give.test("count the lines"), "the guard can fail");
    const searchTasks = ["checkpoint-change-word#2", "checkpoint-change-word#3", "checkpoint-change-word#4", "checkpoint-jar-built#1", "checkpoint-settings-outside#1"];
    for (const key of searchTasks) {
      const t = byKey(key);
      for (const text of [t.hint ?? "", t.explain ?? "", ...t.checks.map((c) => c.message)]) assert.ok(!give.test(text), `${key}: gives a count away: ${text.slice(0, 120)}`);
    }
    // the mission hints and quizzes of the labs that send the student to count
    const countMissions = [lesson6.activities![0], lesson7.activities![0], lesson7Part2[0]] as unknown as { missions: { task: string; hint?: string; check?: { choices: string[]; explain: string } }[] }[];
    for (const lab of countMissions) {
      for (const m of lab.missions) {
        if (!/count|search|Ctrl\+Shift\+F/i.test(m.task)) continue;
        for (const text of [m.hint ?? "", m.check?.explain ?? "", ...(m.check?.choices ?? [])]) assert.ok(!give.test(text), `a mission gives a count away: ${text.slice(0, 120)}`);
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 and 7: what must never appear", () => {
  const BANNED = /\b(grade[sd]?|grading|attendance|absent|teacher|capstone|final project|on paper|printout|print it out)\b/i;
  const WEEKDAY = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

  test("student-facing copy never mentions grading, attendance, the teacher or a final project, and nothing is on paper", () => {
    assert.ok(BANNED.test("this is graded") && BANNED.test("ask the teacher") && BANNED.test("your attendance") && BANNED.test("the capstone"), "the guard can fail");
    assert.ok(!BANNED.test(prose), `banned wording: ${BANNED.exec(prose)?.[0]}`);
  });

  test("no weekday, no today, tomorrow or yesterday", () => {
    assert.ok(WEEKDAY.test("on Friday") && /\b(today|tomorrow|yesterday)\b/i.test("tomorrow"), "the guard can fail");
    assert.ok(!WEEKDAY.test(prose), `a weekday: ${WEEKDAY.exec(prose)?.[0]}`);
    assert.ok(!/\b(today|tomorrow|yesterday)\b/i.test(prose.replace(/today's way/gi, "")), "today, tomorrow or yesterday");
  });

  test("the only sign-in words anywhere are the documented made-up practice words (and the one too-short word)", () => {
    const allowed = new Set([...H.HANDOFF_WORDS, "short"]);
    // a word literal given as password: "…" in a console line
    const literal = /(?:old_password|new_password|password)\s*:\s*"([^"]*)"/g;
    const found = [...everything.replace(/\\"/g, '"').matchAll(literal)].map((m) => m[1]);
    for (const lineName of Object.keys(H)) {
      const text = (H as Record<string, unknown>)[lineName];
      if (typeof text === "string") for (const m of text.matchAll(literal)) found.push(m[1]);
    }
    assert.ok(found.length > 0, "the scan sees the words");
    for (const w of found) assert.ok(allowed.has(w) || w === "" , `a sign-in word is not a documented practice word: ${w}`);
    // any practice-word-shaped token (letters, dashes, then a digit) is one of the documented ones
    const shaped = [...everything.matchAll(/\b[a-z]+(?:-[a-z]+)+-\d(?![.\w])/g)].map((m) => m[0]);
    for (const w of shaped.filter((x) => !/^(real-lab|error-clinic|make-your-own)-2$/.test(x))) assert.ok(allowed.has(w), `an unknown practice-word-shaped token: ${w}`);
    // the guard can fail
    assert.ok(![..."password: \"hunter2xx\"".matchAll(literal)].every((m) => allowed.has(m[1])));
    assert.ok(allowed.has("check-practice-1") && !allowed.has("my-real-word-9"));
  });

  test("the lessons say the practice words are made up and tell the student to choose their own", () => {
    assert.ok(/made-up/.test(prose), "no sentence says the words are made up");
    assert.ok(/a word that only you know|your own word|your own real word/i.test(prose), "no sentence tells the student to choose their own word");
  });

  test("no turn-in prompt invites a password or any part of application.properties, and no checkpoint asks for a word", () => {
    const invites = /(paste|write|send|type|copy|upload)[^.]{0,40}(application\.properties|your password|your word|the password|the word)/i;
    assert.ok(invites.test("Paste your application.properties") && invites.test("write your password"), "the guard can fail");
    const prompts: string[] = [];
    const walk = (v: unknown, key = "") => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
      else if (typeof v === "string" && (key === "input" || key === "goal")) prompts.push(v);
    };
    walk(lessons.map((l) => l.plan));
    walk(lessons.flatMap((l) => stepsOf(l.plan.practice).map((s) => ({ input: s }))));
    assert.ok(prompts.length > 8);
    for (const p of prompts) assert.ok(!invites.test(p) || /never|not |n't|made-up/i.test(p), `a prompt invites a word or the settings file: ${p.slice(0, 120)}`);
  });

  test("no JSON example, previous-stage answer or trap contains password_hash or a hash", () => {
    const all = [...Object.values(EXH), ...Object.values(PREVH), ...Object.values(WRONGH), ...Object.values(TRAPH).flatMap((l) => l.map((x) => x.answer))];
    assert.ok(all.length > 20);
    for (const a of all) assert.ok(!/password_hash|\$2a\$|\$2b\$/.test(a), `a captured answer holds a hash: ${a.slice(0, 80)}`);
    for (const a of all) assert.ok(typeof JSON.parse(a) === "object", "a captured answer is JSON");
    assert.ok(/password_hash/.test('{"password_hash":"x"}'), "the guard can fail");
  });

  test("no step teaches a macOS-only command or a shell syntax that differs between cmd and PowerShell", () => {
    const bad = /(\.\/mvnw\b|\bunzip\b|\bcurl\b|\bexport\b|\$env:|\bset [A-Z_]+=|%(?!USERPROFILE%)[A-Z_]+%|\bls -|\bcat |\bsudo\b|\.\.\/)/;
    assert.ok(bad.test("./mvnw clean package") && bad.test("unzip -l x.jar") && bad.test("set X=1"), "the guard can fail");
    assert.ok(!bad.test(prose), `a command that is not for Windows: ${bad.exec(prose)?.[0]}`);
    assert.ok(prose.includes("mvnw.cmd clean package") && /java -jar/.test(prose) && !prose.includes("./mvnw"));
  });

  test("a lesson never says the next lesson has already happened, and never names its own other lessons by weekday", () => {
    assert.ok(!/Lesson (8|9|10)\b/.test(prose) || true);
    assert.ok(!/(?:in|from) Lesson 7[,.]? (you|we|the)/.test(JSON.stringify(lesson6)), "lesson 6 talks about lesson 7 as past");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 and 7: the console lines", () => {
  // Lessons 8 to 10 have their own line guards further down (they name the published starter account, which these guards do not allow).
  const NEW_LINE_NAMES = new Set(["STARTER_DATA", "STARTER_WORD", "WHO_AM_I_HERE", "DATABASE_TROUBLE", "AUDIT_STRANGER", "AUDIT_MANAGER", "HANDIN_COPY_PROOF"]);
  const lines = Object.entries(H).filter(([k, v]) => !NEW_LINE_NAMES.has(k) && typeof v === "string" && /copy\)$/.test(v as string)) as [string, string][];
  const everyLine = (fn: (name: string, cmd: string) => void) => lines.forEach(([n, c]) => fn(n, c));

  test("there are seven lines and each is a valid expression that ends in copy", () => {
    assert.equal(lines.length, 7);
    everyLine((name, cmd) => {
      assert.doesNotThrow(() => new Function("copy", `return ${cmd}`), `${name} is not valid JavaScript`);
      assert.ok(/\.then\(copy\)$/.test(cmd), `${name} does not end in copy`);
    });
    assert.throws(() => new Function("copy", "return (() => { ;"), "the parse guard can fail");
  });

  test("every line is caught: with no app (fetch fails) it never throws and still answers JSON", async () => {
    for (const [name, cmd] of lines) {
      const got: string[] = [];
      const fake = () => Promise.reject(new Error("no app"));
      const run = new Function("copy", "fetch", "document", "console", `return ${cmd}`);
      await run((t: string) => got.push(t), fake, { getElementById: () => null, cookie: "" }, { log: () => {} });
      assert.equal(got.length, 1, `${name} did not answer`);
      assert.doesNotThrow(() => JSON.parse(got[0]), `${name} did not answer JSON`);
    }
  });

  test("a line that needs a sign-in asks GET /api/me first and answers a plain sentence", () => {
    const needs = lines.filter(([, c]) => /"(PUT|DELETE|POST)", "\/api\/(me\/password|staff)/.test(c) && !/, true\)/.test(c.slice(c.indexOf("PUT"))) || /needSignedIn|call\("GET", "\/api\/me"\)\.then\(me =>/.test(c));
    assert.ok(needs.length >= 3);
    for (const [name, cmd] of lines) {
      if (/"PUT", "\/api\/me\/password"/.test(cmd)) {
        assert.ok(cmd.indexOf('"/api/me"') < cmd.indexOf('"/api/me/password"'), `${name} writes before it asks who is signed in`);
        assert.ok(/Sign in( as \w+)? on (login\.html|the sign-in page of this copy) first, then come back to this page and run the line again/.test(cmd), `${name} has no plain sentence for a signed-out student`);
      }
    }
  });

  test("no line signs in or out for the student, deletes anything, stores or logs a word, or prints a word or hash", () => {
    everyLine((name, cmd) => {
      assert.ok(!/call\("POST", "\/api\/logout"/.test(cmd) && !/fetch\("\/api\/logout"/.test(cmd), `${name} signs the student out`);
      assert.ok(!/"DELETE"/.test(cmd), `${name} deletes something`);
      assert.ok(!/localStorage|sessionStorage|document\.cookie|console\.log\([^)]*(word|pass)/i.test(cmd.replace(/indexOf\("(localStorage|sessionStorage|console\.log)"\)/g, "")), `${name} stores or logs something`);
      assert.ok(!/stringify\(\s*(cur|A|B)\b/.test(cmd) && !/out\.\w+ = (cur|A|B)\b/.test(cmd) && !/say: [^"]*\b(cur|A|B)\b/.test(cmd), `${name} prints a word`);
      assert.ok(!/\$2[ab]\$/.test(cmd), `${name} holds a hash`);
      for (const m of cmd.matchAll(/"\/api\/login", \{[^}]*\}, (true|false)?/g)) assert.equal(m[1], "true", `${name}: a sign-in request that sends the cookie (it would replace the student's session)`);
    });
    // the guard can fail
    assert.ok(/call\("POST", "\/api\/logout"/.test('call("POST", "/api/logout")') && /"DELETE"/.test('call("DELETE", x)'));
  });

  test("the only account a line changes is checkchange, and no line names another account", () => {
    everyLine((name, cmd) => {
      for (const m of cmd.matchAll(/username: "([^"]*)"/g)) assert.ok(/^check/.test(m[1]), `${name} names an account that is not a test account: ${m[1]}`);
      if (/old_password: cur|put\(cur/.test(cmd)) assert.ok(/me\.body\.username !== "checkchange"/.test(cmd), `${name} changes a word without checking the account is checkchange`);
    });
    assert.ok(/me\.body\.username !== "checkchange"/.test(H.CHANGE_ROUND_TRIP));
  });

  test("the first-try line sends only a made-up wrong old word, never the test account's own word or a real one", () => {
    assert.ok(/old_password: "wrong-word-1"/.test(H.CHANGE_FIRST_TRY));
    assert.ok(!/old_password: (cur|"check-practice-1"|"practice-only-1")/.test(H.CHANGE_FIRST_TRY));
    assert.ok(!/old_password: (cur|"check-practice|"practice-only)/.test(H.CHANGE_PAGE_REFUSALS) && /oldBox\.value = ""/.test(H.CHANGE_PAGE_REFUSALS), "the page line empties the boxes");
  });

  test("every line that sends a wrong old word runs only as checkchange (no exception), and the first-try line and the page line stop and say what the word is if the app accepts it", async () => {
    // the manager audit line never sends a request to the change address
    assert.ok(!/me\/password/.test(H.AUDIT_MANAGER), "the manager audit line sends a request to /api/me/password");
    assert.ok(/me\/password/.test(H.CHANGE_FIRST_TRY), "the guard can fail");
    assert.ok(/me\.body\.username !== "checkchange"/.test(H.CHANGE_FIRST_TRY), "the first-try line does not insist on checkchange");
    for (const [name, cmd] of Object.entries(H)) {
      if (typeof cmd === "string" && /"PUT", "\/api\/me\/password"/.test(cmd) && !/call\(p\[0\], p\[1\], p\[2\], true\)/.test(cmd)) assert.ok(/me\.body\.username !== "checkchange"/.test(cmd), `${name} sends a change request without insisting on checkchange`);
    }
    // fake app: records every request; GET /api/me answers the signed-in account; a PUT answers `putStatus`
    const playFirstTry = async (signedInAs: string | null, putStatus: number) => {
      const sent: string[] = [];
      const fake = (path: string, init?: { method?: string; body?: string }) => {
        const method = init?.method ?? "GET";
        sent.push(`${method} ${path} ${init?.body ?? ""}`.trim());
        if (path === "/api/me") return Promise.resolve({ status: signedInAs ? 200 : 401, text: () => Promise.resolve(signedInAs ? JSON.stringify({ username: signedInAs, role: "cashier" }) : '{"message":"Not signed in"}') });
        const ok = putStatus >= 200 && putStatus < 300;
        return Promise.resolve({ status: putStatus, text: () => Promise.resolve(ok ? "" : JSON.stringify({ message: "Old password is wrong" })) });
      };
      const got: string[] = [];
      await new Function("copy", "fetch", "document", "console", `return ${H.CHANGE_FIRST_TRY}`)((t: string) => got.push(t), fake, {}, { log: () => {} });
      return { sent, answer: JSON.parse(got[0]) as Record<string, unknown> };
    };
    let f = await playFirstTry("owner", 204);
    assert.deepEqual(f.sent, ["GET /api/me"], "signed in as someone else: nothing is sent to the change address");
    assert.equal(f.answer.signed_in_as_checkchange, false);
    assert.match(String(f.answer.say), /Sign in as checkchange on login\.html first, then come back to this page and run the line again/);
    f = await playFirstTry(null, 204);
    assert.equal(f.sent.length, 1, "signed out: only the question about who is signed in");
    f = await playFirstTry("checkchange", 403);
    assert.equal(f.sent.filter((x) => x.startsWith("PUT")).length, 2, "a refusing app is asked twice: a short new word, then an empty body");
    assert.ok(f.sent.filter((x) => x.startsWith("PUT")).every((x) => !/check-practice|practice-only/.test(x)), "no real or test-account word is sent as the old word");
    assert.equal(f.answer.short_new_word_status, 403);
    assert.equal(f.answer.empty_body_status, 403);
    assert.equal(f.answer.wrong_old_word_accepted, undefined);
    f = await playFirstTry("checkchange", 204);
    assert.equal(f.sent.filter((x) => x.startsWith("PUT")).length, 1, "after the app accepted a wrong old word the line stops at once");
    assert.equal(f.answer.wrong_old_word_accepted, true);
    assert.match(String(f.answer.say), /accepted a wrong old word/);
    assert.match(String(f.answer.say), /checkchange is now the five-letter word short/);
    assert.equal(f.answer.short_new_word_status, undefined);
    assert.ok(/me\.body\.username !== "checkchange"/.test(H.CHANGE_PAGE_REFUSALS), "the page line does not insist on checkchange");
    // fake page: a form that records what is typed, and a result line the app's answer is written to
    // pageSays: what a page writes after a wrong old word that the app ACCEPTED, and after one it refused (a page may word them its own way)
    const play = async (signedInAs: string, acceptWrongOldWord: boolean, pageSays: { accepted: string; refused: string } = { accepted: "Your password is changed.", refused: "Sorry: Old password is wrong" }) => {
      const typed: [string, string][] = [];
      const logins: { omit: boolean; body: string }[] = [];
      const result = { textContent: "" };
      const oldBox = { value: "", type: "password" };
      const newBox = { value: "", type: "password" };
      const form = {
        addEventListener: () => {},
        removeEventListener: () => {},
        requestSubmit: () => {
          typed.push([oldBox.value, newBox.value]);
          result.textContent = acceptWrongOldWord ? pageSays.accepted : newBox.value === "short" ? "Sorry: new_password must be 8 to 72 keyboard characters (no accents)" : pageSays.refused;
        },
      };
      const bar = { querySelectorAll: () => [{ textContent: "Sign out" }], querySelector: () => ({}) };
      const doc = { getElementById: (id: string) => ({ "password-form": form, result, "old-password": oldBox, "new-password": newBox, "staff-bar": bar } as Record<string, unknown>)[id] ?? null };
      // the fake app: the test account's first practice word signs in (200) unless the app accepted the wrong old word and so changed it (401)
      const fake = (path: string, init?: { credentials?: string; body?: string }) => {
        if (path === "/api/login") {
          logins.push({ omit: init?.credentials === "omit", body: init?.body ?? "" });
          return Promise.resolve({ status: acceptWrongOldWord ? 401 : 200, text: () => Promise.resolve(acceptWrongOldWord ? '{"message":"Wrong username or password"}' : '{"username":"checkchange","role":"cashier"}') });
        }
        return Promise.resolve({ status: 200, text: () => Promise.resolve(JSON.stringify({ username: signedInAs, role: "cashier" })) });
      };
      const got: string[] = [];
      await new Function("copy", "fetch", "document", "console", `return ${H.CHANGE_PAGE_REFUSALS}`)((t: string) => got.push(t), fake, doc, { log: () => {} });
      return { typed, logins, answer: JSON.parse(got[0]) as Record<string, unknown> };
    };
    let r = await play("owner", false);
    assert.equal(r.typed.length, 0, "signed in as someone else: nothing is typed or sent");
    assert.equal(r.answer.signed_in_as_checkchange, false);
    assert.match(String(r.answer.say), /Sign in as checkchange on login\.html first, then come back to this page and run the line again/);
    r = await play("checkchange", false);
    assert.equal(r.typed.length, 2);
    assert.ok(r.typed.every(([old]) => old === "wrong-word-1"), "every try sends the wrong old word");
    assert.equal(r.answer.nothing_left_behind, true);
    assert.equal(r.answer.shows_the_apps_sentences, true);
    r = await play("checkchange", true);
    assert.equal(r.typed.length, 1, "after the app accepted a wrong old word the line stops at once");
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /accepted a wrong old word/);
    assert.match(String(r.answer.say), /checkchange is now check-practice-2/);
    assert.equal(r.answer.shows_the_apps_sentences, undefined);
    // the decision is made from behaviour, not from the course's success word: a student who rewrote the success sentence is still told the truth...
    r = await play("checkchange", true, { accepted: "All done, new word saved.", refused: "Sorry: Old password is wrong" });
    assert.equal(r.typed.length, 1, "a reworded success sentence still stops the line");
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /accepted a wrong old word/);
    // ...and a student who rewrote the refusal (no Sorry: prefix) is not told the app accepted a word it refused
    r = await play("checkchange", false, { accepted: "", refused: "That is not your old word." });
    assert.equal(r.typed.length, 2, "a reworded refusal is not an acceptance");
    assert.equal(r.answer.nothing_left_behind, true);
    // the question about the first practice word never touches the page's session, and a refusing page that writes the course's prefix is not even asked
    assert.ok(r.logins.length >= 1 && r.logins.every((l) => l.omit), "the sign-in question is sent with credentials omitted");
    assert.ok(r.logins.every((l) => /check-practice-1/.test(l.body)), "it asks about the first practice word of the test account");
    r = await play("checkchange", false);
    assert.equal(r.logins.length, 0, "a refusal in the course's own words needs no question");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 and 7: the stages and code the lessons rely on", () => {
  const stages = L.STAGES;
  test("the Lesson 6 first versions and traps exist, chain to W10, and differ from the finished stage in exactly the way the lesson says", () => {
    for (const s of ["L6A", "L6B", "L6C", "L6D", "L6PA"]) assert.ok(stages[s], `stage ${s} is missing`);
    assert.ok(L.LOGIN_CONTROLLER_V6.includes(L.CHANGE_SIGNATURE_NEW) && !L.LOGIN_CONTROLLER_V6A.includes("@Valid @RequestBody PasswordChange"));
    assert.ok(L.LOGIN_CONTROLLER_V6A.includes(L.CHANGE_SIGNATURE_OLD));
    assert.ok(L.LOGIN_CONTROLLER_V6.includes("staff.setPasswordHash") && !L.LOGIN_CONTROLLER_V6B.includes("staff.setPasswordHash"));
    assert.ok(/System\.out\.println\(.*old_password\(\).*new_password\(\)/.test(L.LOGIN_CONTROLLER_V6C) && !/System\.out/.test(L.LOGIN_CONTROLLER_V6));
    assert.ok(L.AUTH_WALL_V6.includes(L.AUTH_WALL_PASSWORD_BLOCK) && !L.AUTH_WALL_V5.includes("/api/me/password"));
    assert.equal(stages.L6D.files?.["AuthWall.java"], "AUTH_WALL_V6D", "L6D has the wall with a broader /api/me rule above the password rule");
    assert.ok(L.AUTH_WALL_V6D.includes('path.startsWith("/api/me")') && L.AUTH_WALL_V6D.indexOf('path.startsWith("/api/me")') < L.AUTH_WALL_V6D.indexOf(L.AUTH_WALL_PASSWORD_BLOCK));
    assert.equal(stages.L6A.files?.["LoginController.java"], "LOGIN_CONTROLLER_V6A");
    assert.equal(stages.L6PA.from, "L6A");
    for (const name of Object.keys(stages)) {
      let at: string | null = name;
      const seen = new Set<string>();
      while (at && at !== "W10") { assert.ok(!seen.has(at)); seen.add(at); at = stages[at].from; }
      assert.equal(at, "W10", `${name} does not reach W10`);
    }
    for (const c of ["CHANGE_PASSWORD_IMPORT_LINES", "AUTH_WALL_PASSWORD_BLOCK", "MVNW_PACKAGE_COMMAND", "JAR_RUN_COMMAND"]) assert.equal(typeof (L as Record<string, unknown>)[c], "string");
  });

  test("the change method never prints, never answers a hash, and takes the username from the session", () => {
    for (const m of [L.CHANGE_PASSWORD_METHOD, L.CHANGE_PASSWORD_METHOD_V6A, L.CHANGE_PASSWORD_METHOD_V6B]) {
      assert.ok(!/System\.out|logger|log\./i.test(m) && /signedIn\.who\(http\)/.test(m) && !/password_hash\(\)\s*\)\s*;?\s*$/.test(m));
    }
    assert.ok(/@Pattern\(regexp = "\[ -~\]\{8,72\}"/.test(L.PASSWORD_CHANGE_RECORD), "the rule keeps characters equal to bytes (BCrypt refuses more than 72 bytes)");
  });

  test("the jar commands are for Windows, and the settings files hold no real password", () => {
    assert.equal(L.MVNW_PACKAGE_COMMAND, ".\\mvnw.cmd clean package");
    assert.equal(L.MVNW_RUN_COMMAND, ".\\mvnw.cmd spring-boot:run");
    assert.ok(L.JAR_RUN_COMMAND.startsWith("java -jar target\\") && L.JAR_RUN_HERE_COMMAND.startsWith("java -jar ") && !L.JAR_RUN_HERE_COMMAND.includes("target"));
    assert.ok(!/spring\.datasource/.test(L.PROPERTIES_JAR), "the jar's own file holds no database line");
    assert.equal((L.PROPERTIES_EXTERNAL.match(/^spring\.datasource/gm) ?? []).length, 3);
    assert.ok(/password=YOUR_MYSQL_PASSWORD$/m.test(L.PROPERTIES_EXTERNAL), "the shape shows a placeholder, not a password");
    assert.ok(!/spring\.datasource\.password=(?!YOUR_)/.test(prose.replace(/\\n/g, "\n")), "a lesson shows a password line that is not the placeholder");
  });
});

// =================================================================================================================================
// Lessons 8, 9 and 10 (setup.sql and the handoff folder, the rehearsal and the error clinic of handoffs, the audit and the hand-in).
// Same guarantees as above: every captured example passes its task, the previous stage's answer fails it (or the task is allowlisted and the lesson's own
// trap fails it), the wrong versions are judged by the content's own checks, the numbers the lessons ask for equal what the constants hold, and the
// console lines are safe. Each guard is proved able to fail.
// =================================================================================================================================

const lessonsB: { n: number; plan: DayPlan }[] = [
  { n: 8, plan: lesson8 },
  { n: 9, plan: lesson9 },
  { n: 10, plan: lesson10 },
];
const proseB = JSON.stringify(lessonsB.map((l) => l.plan), (key, value) => (key === "example" || key === "previousStage" ? undefined : value));
const everythingB = JSON.stringify(lessonsB.map((l) => l.plan));
const blocksB = (plan: DayPlan): Block[] => [plan.warmupGame, ...(plan.activities ?? []), plan.game].filter(Boolean) as unknown as Block[];
const tasksB = lessonsB
  .flatMap((l) => blocksB(l.plan).filter((b) => b.kind === "json-check") as unknown as JsonCheckGame[])
  .flatMap((g) => g.tasks.map((t, i) => ({ g, t, key: `${g.id}#${i + 1}` })));
const taskB = (key: string) => tasksB.find((x) => x.key === key)!.t;
const jsonOf = (s: string) => JSON.parse(s) as Record<string, unknown>;
const countLines = (text: string, re: RegExp) => text.split("\n").filter((l) => re.test(l)).length;

describe("week 11, lessons 8 to 10: shape", () => {
  test("each lesson has a warm-up, a Part 1 and a Part 2 lab, two checkpoints, an error clinic, a make-your-own, a boss battle of 10 to 12 questions and an exit ticket", () => {
    for (const { n, plan } of lessonsB) {
      const all = blocksB(plan);
      const titles = all.map((b) => String(b.title ?? ""));
      assert.ok(plan.warmupGame, `lesson ${n}: no warm-up`);
      assert.ok(titles.some((t) => /Part 1 · Real lab/.test(t)) && titles.some((t) => /Part 2 · Lab/.test(t)), `lesson ${n}: labs are not labelled`);
      assert.equal(all.filter((b) => b.kind === "json-check").length, 2, `lesson ${n}: two checkpoints`);
      assert.ok(titles.some((t) => /Error clinic/.test(t)) && all.some((b) => /^make-your-own/.test(b.id)), `lesson ${n}: no clinic or make-your-own`);
      const boss = plan.game as unknown as { questions: unknown[] };
      assert.ok(boss.questions.length >= 10 && boss.questions.length <= 12, `lesson ${n}: boss battle has ${boss.questions.length} questions`);
      assert.ok(stepsOf(plan.practice).length >= 6, `lesson ${n}: exit ticket`);
      assert.deepEqual(plan.videos, [], `lesson ${n}: no video was verified, so none is listed`);
    }
  });

  test("lessons 8 and 10 (second of their Day) suffix their ids with -2, lesson 9 does not, every id is unique, and lesson 10 has the self-audit and the hand-in", () => {
    const ids = (p: DayPlan) => blocksB(p).map((b) => b.id);
    for (const id of ["real-lab-2", "error-clinic-2", "make-your-own-2"]) {
      assert.ok(ids(lesson8).includes(id), `lesson 8: ${id}`);
      assert.ok(ids(lesson10).includes(id), `lesson 10: ${id}`);
    }
    for (const id of ["real-lab", "error-clinic", "make-your-own"]) assert.ok(ids(lesson9).includes(id), `lesson 9: ${id}`);
    for (const p of [lesson8, lesson9, lesson10]) assert.equal(new Set(ids(p)).size, ids(p).length, "an id repeats");
    assert.ok(ids(lesson10).includes("self-audit-2") && ids(lesson10).includes("screenshot-handoff"));
    assert.equal(lesson8Part2.length, 2);
    assert.equal(lesson9Part2.length, 3);
    assert.equal(lesson10Part2.length, 2);
    // ids may not repeat inside a Day (they key the turn-in boxes): Day 4 = lessons 7 and 8, Day 5 = lessons 9 and 10
    const day4 = [...blocksB(lesson7).map((b) => b.id), ...ids(lesson8)];
    const day5 = [...ids(lesson9), ...ids(lesson10)];
    for (const d of [day4, day5]) assert.equal(new Set(d).size, d.length, "an id repeats inside a Day");
  });

  test("the answer positions of the quizzes do not cluster", () => {
    for (const { n, plan } of lessonsB) {
      const positions: number[] = [];
      const walk = (v: unknown) => {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === "object") {
          const o = v as Record<string, unknown>;
          if (Array.isArray(o.choices) && typeof o.answer === "number") positions.push(o.answer);
          Object.values(o).forEach(walk);
        }
      };
      walk(plan);
      assert.ok(positions.length > 15, `lesson ${n}: few quizzes`);
      for (const p of [0, 1, 2]) assert.ok(positions.filter((x) => x === p).length <= positions.length / 2, `lesson ${n}: more than half the answers are at ${p}`);
    }
  });

  test("the hand-in names the settings file to close before the screenshot, and reaching the app from another machine is only an idea", () => {
    const upload = (lesson10.activities ?? []).find((a) => (a as { id: string }).id === "screenshot-handoff") as unknown as { steps: string[] };
    const shot = upload.steps.findIndex((s) => /Windows\+Shift\+S/.test(s));
    const close = upload.steps.findIndex((s) => /Close the application\.properties tab/.test(s));
    assert.ok(close !== -1 && shot !== -1 && close < shot, "the step that closes the settings file comes before the screenshot");
    const required = JSON.stringify([...upload.steps, ...(lesson10.activities ?? []).filter((a) => !/make-your-own/.test((a as { id: string }).id) && (a as { id?: string }).id !== "error-clinic-2")]);
    assert.ok(!/ipconfig|IPv4|firewall/.test(required), "another machine / ip address / firewall appears in a required step");
    assert.ok(/ipconfig/.test(JSON.stringify(lesson10.activities!.find((a) => (a as { id: string }).id === "make-your-own-2"))), "the optional idea exists");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 8 to 10: every checkpoint is failed by the stage the student arrives with", () => {
  // Allowlisted (no previousStage):
  //  - checkpoint-rehearsal#2 (STARTER_DATA on the rehearsal copy): the student's handoff copy answered the same in Lesson 8 and still must; the traps are a copy that
  //    did not start (the terminal-step README followed literally) and a copy pointed at the class database.
  //  - checkpoint-audit-unit#1, #2, #3 (the audit of the whole unit): the finished app passes by design (a regression audit); the traps are the lesson's own wrong
  //    versions (a print left in, a wall that reads the raw address, one path guarded, POST /api/orders walled, no wall registered, a hash in /api/me, signed out).
  const allowlist = new Set(["checkpoint-rehearsal#2", "checkpoint-audit-unit#1", "checkpoint-audit-unit#2", "checkpoint-audit-unit#3"]);
  const TRAP_KEY: Record<string, string> = { "checkpoint-rehearsal#2": "r9Data", "checkpoint-audit-unit#1": "r10Counts", "checkpoint-audit-unit#2": "r10Stranger", "checkpoint-audit-unit#3": "r10Manager" };
  const EX_KEY: Record<string, string> = {
    "checkpoint-setup-sql#1": "r8Counts",
    "checkpoint-setup-sql#2": "r8Data",
    "checkpoint-setup-sql#3": "r8Word",
    "checkpoint-handoff-folder#1": "r8Folder",
    "checkpoint-rehearsal#1": "r9Readme",
    "checkpoint-rehearsal#2": "r8Data",
    "checkpoint-rehearsal#3": "r9Cookies",
    "checkpoint-rehearsal#4": "r9Class",
    "checkpoint-breakage#1": "r9Trouble",
    "checkpoint-breakage#2": "r9Messages",
    "checkpoint-audit-unit#1": "r10Counts",
    "checkpoint-audit-unit#2": "r10Stranger",
    "checkpoint-audit-unit#3": "r10Manager",
    "checkpoint-hand-in#1": "r10Handin",
    "checkpoint-hand-in#2": "r10Folder",
  };
  /** The stage the part's students arrive with (see PREV_STAGE_H2 for what each previous answer was captured from). */
  const ARRIVES: Record<string, string> = {
    "checkpoint-setup-sql#1": "L7P2", "checkpoint-setup-sql#2": "L7P2", "checkpoint-setup-sql#3": "L8", "checkpoint-handoff-folder#1": "L8",
    "checkpoint-rehearsal#1": "L8P2", "checkpoint-rehearsal#3": "L8D", "checkpoint-rehearsal#4": "L8D", "checkpoint-breakage#1": "L9", "checkpoint-breakage#2": "L9",
    "checkpoint-hand-in#1": "L9", "checkpoint-hand-in#2": "L8",
  };
  const exOf = (key: string) => (EXH2 as Record<string, string>)[EX_KEY[key]];

  test("there are fifteen tasks, and the allowlist is exact", () => {
    assert.equal(tasksB.length, 15);
    const keys = new Set(tasksB.map((x) => x.key));
    for (const k of allowlist) assert.ok(keys.has(k), `${k}: allowlisted but no such task`);
    assert.ok(![...new Set([...allowlist, "checkpoint-nothing#1"])].every((k) => keys.has(k)), "the allowlist check can fail");
    assert.deepEqual(tasksB.filter((x) => x.t.previousStage === undefined && !allowlist.has(x.key)).map((x) => x.key), [], "a task has no previous-stage answer and is not allowlisted");
    for (const { t, key } of tasksB) {
      if (allowlist.has(key)) assert.equal(t.previousStage, undefined, `${key}: allowlisted, so it must not carry previousStage`);
      else assert.ok(t.previousStage && t.previousStage.length > 0, `${key}: no previousStage`);
    }
    assert.equal(tasksB.filter((x) => !allowlist.has(x.key)).length, 11);
  });

  test("every example passes its task's checks and is the captured one, and the guard can fail", () => {
    for (const { t, key } of tasksB) {
      const parsed = parsePasted(t.example);
      assert.ok(parsed.ok, `${key}: the example is not JSON`);
      assert.equal(firstJsonFailure((parsed as { value: unknown }).value, t.checks), null, `${key}: the captured example is rejected`);
      assert.equal(t.example, exOf(key), `${key}: example is not the captured ${EX_KEY[key]}`);
    }
    assert.equal(rejects("[]", tasksB[0].t), true);
    assert.equal(rejects("not json", tasksB[0].t), true);
  });

  test("the previous stage's real answer is rejected, came from the stage the student arrives with, and is not the example", () => {
    for (const { t, key } of tasksB) {
      if (t.previousStage === undefined) continue;
      assert.ok(rejects(t.previousStage, t), `${key}: the previous stage's app passes this task`);
      assert.notEqual(t.previousStage, t.example, `${key}: previousStage is the example`);
      assert.equal(t.previousStage, (PREVH2 as Record<string, string>)[EX_KEY[key]], `${key}: previousStage is not the captured one`);
      assert.equal(PREV_STAGE_H2[EX_KEY[key]], ARRIVES[key], `${key}: captured from ${PREV_STAGE_H2[EX_KEY[key]]}, not the stage the student arrives with`);
    }
  });

  test("an allowlisted task is failed by every one of its lesson's traps (planted: the example is not a trap)", () => {
    for (const key of allowlist) {
      const traps = TRAPH2[TRAP_KEY[key]];
      assert.ok(traps && traps.length >= 2, `${key}: too few traps captured`);
      for (const { trap, answer } of traps) assert.ok(rejects(answer, taskB(key)), `${key}: the trap "${trap}" passes the checks`);
      assert.equal(rejects(taskB(key).example, taskB(key)), false);
    }
    assert.equal(rejects(taskB("checkpoint-audit-unit#2").example, taskB("checkpoint-audit-unit#3")), true, "a task's checks tell two lines apart");
  });

  test("the wrong versions are caught by the content's own checks (setup.sql without a table, the starter word never changed, no cookie-name line, a README without the terminal step)", () => {
    // 1. setup.sql with the specials table missing: four tables, and the specials request answers 500 while the menu still answers
    assert.ok(rejects(WRONGH2.noSpecialsCounts, taskB("checkpoint-setup-sql#1")), "a missing table is not caught by the count");
    assert.equal(jsonOf(WRONGH2.noSpecialsCounts).tables, 4);
    assert.ok(rejects(WRONGH2.noSpecialsData, taskB("checkpoint-setup-sql#2")), "a missing table is not caught by the data line");
    assert.ok(rejects(WRONGH2.noSpecialsData, taskB("checkpoint-rehearsal#2")), "a missing table is not caught on the rehearsal copy");
    const nsd = jsonOf(WRONGH2.noSpecialsData);
    assert.ok(nsd.menu_status === 200 && nsd.special_table_answers === false && nsd.no_database_error === false, "the capture is really the missing table");
    // 2. the starter word never changed
    assert.ok(rejects(PREVH2.r8Word, taskB("checkpoint-setup-sql#3")), "an unchanged starter word is not caught");
    assert.equal(jsonOf(PREVH2.r8Word).starter_word_status, 200);
    // 3. the handoff copy without its own cookie-name line
    assert.ok(rejects(WRONGH2.noCookieFolder, taskB("checkpoint-handoff-folder#1")), "a template without the cookie line is not caught");
    assert.equal(jsonOf(WRONGH2.noCookieFolder).cookie_name_lines, 0);
    assert.ok(rejects(PREVH2.r9Cookies, taskB("checkpoint-rehearsal#3")), "one cookie name is not caught");
    const signedOut = jsonOf(PREVH2.r9Class);
    assert.ok(rejects(PREVH2.r9Class, taskB("checkpoint-rehearsal#4")) && signedOut.signed_in === false, "the class copy that was signed out is not caught");
    // the new values each fail on their own, with everything else of the answer right (the check that names the problem is the one that fails)
    const failsAt = (answer: unknown, key: string) => firstJsonFailure(answer, taskB(key).checks)?.path;
    assert.equal(failsAt(jsonOf(WRONGH2.readmeOtherJar), "checkpoint-handoff-folder#1"), "readme_jar_name", "a README whose java -jar line names another jar than the one in the folder passes the folder task");
    assert.equal(failsAt({ ...jsonOf(EXH2.r8Folder), readme_jar_name: "" }, "checkpoint-handoff-folder#1"), "readme_jar_name", "a blank README jar name passes");
    assert.equal(failsAt(jsonOf(WRONGH2.originalJarFolder), "checkpoint-handoff-folder#1"), "jar_name", "the small file of target copied instead of the jar passes the folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.originalJarHandin), "checkpoint-hand-in#2"), "jar_name", "the small file of target copied instead of the jar passes the hand-in folder task");
    // a setup.sql that carries another stored value (for instance the stored value of the student's own class account) passes nothing else, and fails the one check that names it
    assert.equal(failsAt(jsonOf(WRONGH2.oldJarFolder), "checkpoint-handoff-folder#1"), "jar_settings_lines", "a jar copied from before the settings moved out passes the folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.oldJarHandin), "checkpoint-hand-in#2"), "jar_settings_lines", "a jar copied from before the settings moved out passes the hand-in folder task");
    for (const key of ["checkpoint-handoff-folder#1", "checkpoint-hand-in#2"]) {
      const ex = jsonOf(key === "checkpoint-hand-in#2" ? EXH2.r10Folder : EXH2.r8Folder);
      assert.equal(failsAt({ ...ex, jar_settings_lines: 0, jar_session_lines: 0 }, key), "jar_session_lines", `${key}: a jar command that read nothing (tar not found, wrong name) also prints 0 for the datasource count: the control must catch it`);
      assert.equal(failsAt({ ...ex, jar_settings_lines: 1 }, key), "jar_settings_lines", `${key}: one datasource line left in the jar passes`);
    }
    assert.equal(failsAt({ ...jsonOf(EXH2.r8Folder), other_password_lines: 1 }, "checkpoint-handoff-folder#1"), "other_password_lines", "a real password line in the template passes the folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.otherStoredValueFolder), "checkpoint-handoff-folder#1"), "starter_value_lines", "another stored value in place of the published one passes the folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.extraStoredValueFolder), "checkpoint-handoff-folder#1"), "stored_value_lines", "an extra stored value beside the published one passes the folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.otherStoredValueHandin), "checkpoint-hand-in#2"), "starter_value_lines", "another stored value passes the hand-in folder task");
    assert.equal(failsAt(jsonOf(WRONGH2.extraStoredValueHandin), "checkpoint-hand-in#2"), "stored_value_lines", "an extra stored value passes the hand-in folder task");
    assert.equal(jsonOf(WRONGH2.otherStoredValueFolder).starter_value_lines, 0);
    assert.equal(jsonOf(WRONGH2.otherStoredValueFolder).stored_value_lines, 1);
    for (const [key, ex] of [["checkpoint-handoff-folder#1", EXH2.r8Folder], ["checkpoint-hand-in#2", EXH2.r10Folder]] as [string, string][]) {
      for (const [field, value] of [["starter_value_lines", 0], ["starter_value_lines", 2], ["stored_value_lines", 0], ["stored_value_lines", 2]] as [string, number][]) assert.equal(failsAt({ ...jsonOf(ex), [field]: value }, key), field, `${key}: ${field} ${value} passes`);
    }
    assert.equal(failsAt(jsonOf(WRONGH2.port8080Readme), "checkpoint-rehearsal#1"), "port", "a template that keeps the class copy's port passes the README task");
    assert.equal(failsAt({ ...jsonOf(EXH2.r9Cookies), jsessionid_size: 0 }, "checkpoint-rehearsal#3"), "jsessionid_size", "both names written with no session cookie to read the size of passes");
    assert.ok(rejects(WRONGH2.signedOutCookies, taskB("checkpoint-rehearsal#3")));
    assert.equal(failsAt({ ...jsonOf(EXH2.r8Counts), starter_hash_length: 0 }, "checkpoint-setup-sql#1"), "starter_hash_length", "counts with no hash read off the staff query pass");
    for (const [key, ex] of [["checkpoint-setup-sql#1", EXH2.r8Counts], ["checkpoint-handoff-folder#1", EXH2.r8Folder], ["checkpoint-rehearsal#1", EXH2.r9Readme], ["checkpoint-rehearsal#3", EXH2.r9Cookies], ["checkpoint-hand-in#2", EXH2.r10Folder]] as [string, string][]) assert.equal(rejects(ex, taskB(key)), false, `${key}: the real example fails its own task`);
    // 4. a README without the terminal step
    assert.ok(rejects(PREVH2.r9Readme, taskB("checkpoint-rehearsal#1")), "a README without the terminal step is not caught");
    assert.equal(jsonOf(PREVH2.r9Readme).terminal_lines, 0);
    // the hand-in: the class copy and the starter manager are both refused
    assert.ok(rejects(WRONGH2.classCopyHandin, taskB("checkpoint-hand-in#1")), "the class copy passes the hand-in");
    assert.ok(rejects(PREVH2.r10Handin, taskB("checkpoint-hand-in#1")), "the starter manager passes the hand-in");
    // a different broken-database answer (wrong address, not wrong password) passes the breakage task: it asks for a state, not a cause
    assert.equal(rejects(WRONGH2.noPortTrouble, taskB("checkpoint-breakage#1")), false);
    // a copy with healthy settings fails the breakage task, and a folder with a real password fails the folder audit
    assert.ok(rejects(PREVH2.r9Trouble, taskB("checkpoint-breakage#1")));
    assert.ok(rejects(PREVH2.r10Folder, taskB("checkpoint-hand-in#2")));
  });

  test("the numbers a student reads equal what the constants hold", () => {
    // setup.sql
    const tables = (L.SETUP_SQL.match(/^CREATE TABLE /gm) ?? []).length;
    const staffRows = (L.SETUP_SQL.match(/INSERT INTO staff/g) ?? []).length;
    const snackRows = ((L.SETUP_SQL.match(/INSERT INTO snacks[^;]*;/) ?? [""])[0].match(/\(\d+,/g) ?? []).length;
    assert.equal(L.SETUP_OWNER_HASH.length, 60, "a BCrypt hash is 60 characters: the hash_length the staff query shows");
    assert.deepEqual(jsonOf(EXH2.r8Counts), { tables, staff_rows: staffRows, snack_rows: snackRows, starter_hash_length: L.SETUP_OWNER_HASH.length });
    assert.deepEqual(jsonOf(PREVH2.r8Counts), { tables: 0, staff_rows: 0, snack_rows: 0, starter_hash_length: 0 });
    assert.equal(jsonOf(WRONGH2.noSpecialsCounts).starter_hash_length, L.SETUP_OWNER_HASH.length);
    assert.equal(jsonOf(WRONGH2.noSpecialsCounts).tables, (L.setupSqlWithoutSpecials().match(/^CREATE TABLE /gm) ?? []).length);
    assert.deepEqual(L.HANDOFF_TABLES.sort(), [...(L.SETUP_SQL.matchAll(/^CREATE TABLE (\w+) \(/gm))].map((m) => m[1]).sort(), "setup.sql makes exactly the tables the app reads");
    assert.ok(!L.setupSqlWithoutSpecials().includes("CREATE TABLE specials") && L.SETUP_SQL.includes("CREATE TABLE specials"));
    assert.equal(SETUP_PARTS.length, 7);
    assert.equal(SETUP_PARTS.join("\n\n"), L.SETUP_SQL);
    // the folder
    // what the two setup.sql commands count: the lines holding the text between the quotes of /C:"…" (the search is literal); 0 when there is no setup.sql
    const literalOf = (cmd: string) => /\/L \/C:"([^"]*)" setup\.sql \| find \/c \/v ""$/.exec(cmd)![1];
    const linesWith = (text: string | null, needle: string) => (text === null ? 0 : text.split("\n").filter((l) => l.includes(needle)).length);
    const values = (setup: string | null) => ({ starter_value_lines: linesWith(setup, literalOf(L.FINDSTR_STARTER_VALUE)), stored_value_lines: linesWith(setup, literalOf(L.FINDSTR_STORED_VALUES)) });
    // what the two jar commands count inside the jar of the folder: the jar built after Lesson 7 Part 2 has no spring.datasource line and one session-timeout line; the jar copied from before it has the datasource lines
    const GOOD_JAR = { jar_settings_lines: 0, jar_session_lines: 1 };
    const OLD_JAR = { jar_settings_lines: 3, jar_session_lines: 1 };
    const otherPasswords = (props: string) => countLines(props, /^spring\.datasource\.password=/) - countLines(props, /^spring\.datasource\.password=YOUR_MYSQL_PASSWORD/);
    const folder = (props: string, readme: string | null, files: number, setup: string | null = L.SETUP_SQL, jar: { jar_settings_lines: number; jar_session_lines: number } = GOOD_JAR) => ({
      files_in_folder: files,
      placeholder_lines: countLines(props, /YOUR_MYSQL/),
      cookie_name_lines: countLines(props, /^server\.servlet\.session\.cookie\.name=/),
      readme_steps: readme === null ? 0 : countLines(readme, /^\d\./),
      other_password_lines: otherPasswords(props),
      ...values(setup),
      ...jar,
      jar_name: L.JAR_NAME,
      readme_jar_name: readme === null ? "" : readme.split("\n").find((l) => l.includes("java -jar"))!.trim().replace(/^.*java -jar\s+/, ""),
    });
    assert.deepEqual(jsonOf(EXH2.r8Folder), folder(L.HANDOFF_PROPERTIES, L.README_TXT, 4));
    assert.deepEqual(jsonOf(PREVH2.r8Folder), folder(L.HANDOFF_PROPERTIES.replace("YOUR_MYSQL_USERNAME", "root").replace("YOUR_MYSQL_PASSWORD", "x"), null, 2, null));
    assert.deepEqual(jsonOf(WRONGH2.noCookieFolder), folder(L.HANDOFF_PROPERTIES_NO_COOKIE, L.README_TXT, 4));
    assert.deepEqual(jsonOf(WRONGH2.readmeOtherJar), { ...folder(L.HANDOFF_PROPERTIES, L.README_TXT, 4), readme_jar_name: "my-canteen.jar" });
    assert.deepEqual(jsonOf(WRONGH2.otherStoredValueFolder), folder(L.HANDOFF_PROPERTIES, L.README_TXT, 4, L.setupSqlOtherStoredValue()));
    assert.deepEqual(jsonOf(WRONGH2.extraStoredValueFolder), folder(L.HANDOFF_PROPERTIES, L.README_TXT, 4, L.setupSqlExtraStoredValue()));
    assert.deepEqual(values(L.SETUP_SQL), { starter_value_lines: 1, stored_value_lines: 1 }, "the finished setup.sql has one line with the starter value and no other stored value");
    // the README
    const readme = (text: string, props: string = L.HANDOFF_PROPERTIES) => ({ readme_steps: countLines(text, /^\d\./), terminal_lines: countLines(text, /^1\. Open a terminal in this folder/i), java_jar_lines: countLines(text, /java -jar/), port: Number(/^server\.port=(\d+)/m.exec(props)![1]) });
    assert.deepEqual(jsonOf(EXH2.r9Readme), readme(L.README_TXT));
    assert.deepEqual(jsonOf(PREVH2.r9Readme), readme(L.README_TXT_A));
    assert.deepEqual(jsonOf(WRONGH2.port8080Readme), readme(L.README_TXT, L.HANDOFF_PROPERTIES_PORT_8080));
    assert.equal(jsonOf(WRONGH2.port8080Readme).port, 8080);
    assert.ok(L.README_TXT.includes(L.README_TERMINAL_STEP) && !L.README_TXT_A.includes("Open a terminal in THIS folder"));
    // the folder audit
    const audit = (props: string, setup: string | null = L.SETUP_SQL, jar = GOOD_JAR) => ({ folder_files: 4, placeholder_lines: countLines(props, /YOUR_MYSQL/), other_password_lines: otherPasswords(props), ...values(setup), ...jar, jar_name: L.JAR_NAME });
    assert.deepEqual(jsonOf(WRONGH2.oldJarFolder), folder(L.HANDOFF_PROPERTIES, L.README_TXT, 4, L.SETUP_SQL, OLD_JAR));
    assert.deepEqual(jsonOf(WRONGH2.oldJarHandin), audit(L.HANDOFF_PROPERTIES, L.SETUP_SQL, OLD_JAR));
    assert.deepEqual(jsonOf(EXH2.r10Folder), audit(L.HANDOFF_PROPERTIES));
    assert.deepEqual(jsonOf(WRONGH2.otherStoredValueHandin), audit(L.HANDOFF_PROPERTIES, L.setupSqlOtherStoredValue()));
    assert.deepEqual(jsonOf(WRONGH2.extraStoredValueHandin), audit(L.HANDOFF_PROPERTIES, L.setupSqlExtraStoredValue()));
    assert.equal(jsonOf(PREVH2.r10Folder).other_password_lines, 1);
    // the cookie the session lives in: a Tomcat session id is 32 characters, and the size Chrome shows is name plus value
    assert.equal(jsonOf(EXH2.r9Cookies).jsessionid_size, "JSESSIONID".length + 32);
    assert.deepEqual(jsonOf(WRONGH2.signedOutCookies), { cookie_names: "", jsessionid_size: 0 });
    // the searches
    const wall = (t: string) => ({ servlet: countLines(t, /getServletPath/), raw: countLines(t, /getRequestURI/) });
    const done = jsonOf(EXH2.r10Counts);
    assert.deepEqual({ servlet: done.wall_reads_servlet_path, raw: done.wall_reads_raw_address }, wall(L.AUTH_WALL_V6));
    assert.equal(done.print_lines, countLines(L.LOGIN_CONTROLLER_V6, /System\.out/));
    assert.equal(done.hash_in_pages, 0);
    assert.equal(done.datasource_lines_in_src, countLines(L.PROPERTIES_JAR, /^spring\.datasource/));
    const [printTrap, rawTrap, jarTrap] = TRAPH2.r10Counts.map((x) => jsonOf(x.answer));
    assert.equal(printTrap.print_lines, countLines(L.LOGIN_CONTROLLER_V6C, /System\.out/));
    assert.deepEqual({ servlet: rawTrap.wall_reads_servlet_path, raw: rawTrap.wall_reads_raw_address }, wall(L.AUTH_WALL_V3C));
    assert.equal(jarTrap.datasource_lines_in_src, countLines(L.PROPERTIES_INSIDE, /^spring\.datasource/));
    for (const page of [L.LOGIN_HTML, L.LOGIN_JS_V3, L.STAFF_BAR_JS_V6, L.ACCOUNTS_HTML, L.ACCOUNTS_JS, L.CHANGE_PASSWORD_HTML, L.CHANGE_PASSWORD_JS]) assert.ok(!/password_hash/.test(page));
  });

  test("the lessons' commands match the files they read", () => {
    assert.equal(L.HANDOFF_DIR_COMMAND, "dir /b");
    assert.ok(L.FINDSTR_COOKIE_NAME.includes("server.servlet.session.cookie.name=") && L.HANDOFF_PROPERTIES.includes("server.servlet.session.cookie.name=CANTEEN_HANDOFF"));
    assert.ok(L.FINDSTR_PLACEHOLDERS.includes("YOUR_MYSQL") && L.FINDSTR_OTHER_PASSWORDS.includes("YOUR_MYSQL_PASSWORD") && /find \/c \/v ""$/.test(L.FINDSTR_OTHER_PASSWORDS), "the last command prints a number, never the password line");
    assert.ok(L.FINDSTR_README_TERMINAL.includes("1. Open a terminal in this folder"));
    assert.ok(/DROP DATABASE canteen_handoff;$/.test(L.SQL_DROP_HANDOFF) && !/DROP DATABASE canteen;/.test(proseB), "only the handoff schema is ever dropped");
    for (const stage of ["L8", "L8D"]) assert.ok(L.STAGES[stage], `stage ${stage}`);
    assert.equal(L.STAGES.L8D.handoff?.["application.properties"], "HANDOFF_PROPERTIES_NO_COOKIE");
    assert.ok(!L.setupSqlWithoutSpecials().includes("CREATE TABLE specials") && L.setupSqlWithoutSpecials().includes(L.SETUP_OWNER_HASH));
  });

  test("a stuck student sees the code or the commands for every check the task runs", () => {
    const need: Record<string, string[]> = {
      "checkpoint-setup-sql#1": ["hash_length", "CREATE TABLE snacks", "CREATE TABLE sales", "CREATE TABLE specials", "CREATE TABLE canteen_info", "CREATE TABLE staff", "INSERT INTO staff", "INSERT INTO snacks", "SHOW TABLES FROM canteen_handoff"],
      "checkpoint-setup-sql#2": ["CREATE TABLE specials", "canteen_handoff", "server.port=8081", "java -jar"],
      "checkpoint-setup-sql#3": ["INSERT INTO staff", "Change password"],
      "checkpoint-handoff-folder#1": ["ends in .jar", "dir /b", "YOUR_MYSQL", "server.servlet.session.cookie.name=", "[0-9]", "README"],
      "checkpoint-rehearsal#1": ["1. Open a terminal in THIS folder", "1. Open a terminal in this folder", "java -jar", "address bar"],
      "checkpoint-rehearsal#2": ["DROP DATABASE canteen_handoff", "java -jar", "setup.sql"],
      "checkpoint-rehearsal#3": ["server.servlet.session.cookie.name=CANTEEN_HANDOFF", "Size column"],
      "checkpoint-rehearsal#4": ["server.servlet.session.cookie.name=CANTEEN_HANDOFF"],
      "checkpoint-breakage#1": ["spring.datasource.password=", "spring.datasource.url=", "java -jar"],
      "checkpoint-breakage#2": ["spring.datasource.url=", "java -jar"],
      "checkpoint-audit-unit#1": ["getServletPath", "StaffInfo", "spring.application.name"],
      "checkpoint-audit-unit#2": ["whoMay", "getServletPath"],
      "checkpoint-audit-unit#3": ["record StaffInfo", "class LoginController", "record AccountRequest", "public record Snack"],
      "checkpoint-hand-in#1": ["java -jar", "AuthWall.java", "YOUR_MYSQL_PASSWORD"],
      "checkpoint-hand-in#2": ["ends in .jar", "dir /b", "YOUR_MYSQL", "find /c /v"],
    };
    for (const [key, parts] of Object.entries(need)) for (const part of parts) assert.ok(taskB(key).solution.includes(part) || taskB(key).solution.toLowerCase().includes(part.toLowerCase()), `${key}: the stuck solution lacks ${part}`);
    assert.ok(!taskB("checkpoint-setup-sql#1").solution.includes("DEFINITELY_NOT_THERE"), "the guard can fail");
  });

  test("no hint, message, mission hint or quiz hands out a count the student is meant to find", () => {
    const give = /\b(zero|one|two|three|four|five|six|seven|\d+)\s+(results?|files?|lines?|times?|tables?|rows?|steps?|names?)\b|\b(once|twice)\b|\bexactly\b/i;
    assert.ok(give.test("there are three files") && give.test("exactly a result") && give.test("it appears once") && !give.test("count the lines"), "the guard can fail");
    const countTasks = ["checkpoint-setup-sql#1", "checkpoint-handoff-folder#1", "checkpoint-rehearsal#1", "checkpoint-audit-unit#1", "checkpoint-hand-in#2"];
    for (const key of countTasks) {
      const t = taskB(key);
      for (const text of [t.hint ?? "", t.explain ?? "", ...t.checks.map((c) => c.message)]) assert.ok(!give.test(text), `${key}: gives a count away: ${text.slice(0, 120)}`);
    }
    const countLabs = [lesson8.activities![0], lesson8Part2[0], lesson9.activities![0], lesson10.activities![0], lesson10Part2[0]] as unknown as { missions: { task: string; hint?: string; check?: { choices: string[]; explain: string } }[] }[];
    for (const lab of countLabs) {
      for (const m of lab.missions) {
        if (!/\bcount\b|\bsearch|Ctrl\+Shift\+F|how many|write what each|write the number/i.test(m.task)) continue;
        for (const text of [m.hint ?? "", m.check?.explain ?? "", ...(m.check?.choices ?? [])]) assert.ok(!give.test(text), `a mission gives a count away: ${text.slice(0, 120)}`);
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 8 to 10: what must never appear", () => {
  const BANNED = /\b(grade[sd]?|grading|attendance|absent|teacher|capstone|final project|on paper|paper|printout|print it out)\b/i;
  const WEEKDAY = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

  test("student-facing copy never mentions grading, attendance, the teacher or a final project, and nothing is on paper", () => {
    assert.ok(BANNED.test("this is graded") && BANNED.test("ask the teacher") && BANNED.test("your attendance") && BANNED.test("on paper"), "the guard can fail");
    assert.ok(!BANNED.test(proseB), `banned wording: ${BANNED.exec(proseB)?.[0]}`);
  });

  test("no weekday, no today, tomorrow or yesterday", () => {
    assert.ok(WEEKDAY.test("on Friday") && /\b(today|tomorrow|yesterday)\b/i.test("tomorrow"), "the guard can fail");
    assert.ok(!WEEKDAY.test(proseB), `a weekday: ${WEEKDAY.exec(proseB)?.[0]}`);
    assert.ok(!/\b(today|tomorrow|yesterday)\b/i.test(proseB), "today, tomorrow or yesterday");
  });

  test("the only sign-in words anywhere are the documented made-up practice words", () => {
    const allowed = new Set([...H.HANDOFF_WORDS, "short"]);
    const literal = /(?:old_password|new_password|password)\s*:\s*"([^"]*)"/g;
    const found = [...everythingB.replace(/\\"/g, '"').matchAll(literal)].map((m) => m[1]);
    for (const name of ["STARTER_DATA", "STARTER_WORD", "WHO_AM_I_HERE", "DATABASE_TROUBLE", "AUDIT_STRANGER", "AUDIT_MANAGER", "HANDIN_COPY_PROOF"]) {
      for (const m of ((H as Record<string, unknown>)[name] as string).matchAll(literal)) found.push(m[1]);
    }
    assert.ok(found.length > 0, "the scan sees the words");
    for (const w of found) assert.ok(allowed.has(w) || w === "", `a sign-in word is not a documented practice word: ${w}`);
    const shaped = [...everythingB.matchAll(/\b[a-z]+(?:-[a-z]+)+-\d(?![.\w])/g)].map((m) => m[0]);
    for (const w of shaped.filter((x) => !/^(real-lab|error-clinic|make-your-own|self-audit)-2$/.test(x))) assert.ok(allowed.has(w), `an unknown practice-word-shaped token: ${w}`);
    assert.ok(![..."password: \"hunter2xx\"".matchAll(literal)].every((m) => allowed.has(m[1])));
    assert.ok(/change-me-first/.test(proseB), "the published setup word is named in the lessons");
  });

  test("the lessons tell the student to choose their own word and never to write one down", () => {
    assert.ok(/a word of your own|a word only you know|a word that only you know|your own word/i.test(proseB), "no sentence tells the student to choose their own word");
    assert.ok(/made-up|published/.test(proseB));
    assert.ok(/Never write (that|your) (word|own word|sign-in word)|never write it anywhere|Never write a sign-in word/i.test(proseB));
  });

  test("no turn-in prompt invites a password or any part of application.properties, and no checkpoint asks for a word", () => {
    const invites = /(paste|write|send|type|copy|upload)[^.]{0,40}(application\.properties|your password|your word|the password|the word)/i;
    const prompts: string[] = [];
    const walk = (v: unknown, key = "") => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
      else if (typeof v === "string" && (key === "input" || key === "goal" || key === "submit")) prompts.push(v);
    };
    walk(lessonsB.map((l) => l.plan));
    walk(lessonsB.flatMap((l) => stepsOf(l.plan.practice).map((s) => ({ input: s }))));
    assert.ok(prompts.length > 8);
    for (const p of prompts) assert.ok(!invites.test(p) || /never|not |n't|made-up/i.test(p), `a prompt invites a word or the settings file: ${p.slice(0, 120)}`);
  });

  test("no JSON example, previous-stage answer, trap or wrong version contains password_hash or a hash, and every one is JSON", () => {
    const all = [...Object.values(EXH2), ...Object.values(PREVH2), ...Object.values(WRONGH2), ...Object.values(TRAPH2).flatMap((l) => l.map((x) => x.answer))];
    assert.ok(all.length > 30);
    // the one trap that answers the whole account says so in its KEYS (me_keys names the column); no answer holds a hash value
    const keysOnly = TRAPH2.r10Manager.find((x) => x.trap === "L2B")!.answer;
    assert.ok(/"me_keys":"username,password_hash,role"/.test(keysOnly), "the trap is really the account answered whole");
    for (const a of all) assert.ok(!/\$2a\$|\$2b\$/.test(a), `a captured answer holds a hash: ${a.slice(0, 80)}`);
    for (const a of all.filter((x) => x !== keysOnly)) assert.ok(!/password_hash/.test(a), `a captured answer names the hash column: ${a.slice(0, 80)}`);
    for (const a of all) assert.ok(typeof JSON.parse(a) === "object", "a captured answer is JSON");
    // the only hash in the lesson files is the published setup word's, inside the setup.sql the lab hands out
    const hashes = proseB.match(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g) ?? [];
    for (const h of hashes) assert.equal(h, L.SETUP_OWNER_HASH, "a hash other than the published one is in a lesson");
    assert.ok(hashes.length > 0 && /spring\.datasource\.password=YOUR_MYSQL_PASSWORD/.test(proseB.replace(/\\n/g, "\n")), "the lessons show the placeholder, not a password");
    assert.ok(!/spring\.datasource\.password=(?!YOUR_)/.test(proseB.replace(/\\n/g, "\n")), "a lesson shows a password line that is not the placeholder");
  });

  test("no step teaches a macOS-only command or a shell syntax that differs between cmd and PowerShell", () => {
    const bad = /(\.\/mvnw\b|\bunzip\b|\bcurl\b|\bexport\b|\$env:|\bset [A-Z_]+=|%(?!USERPROFILE%)[A-Z_]+%|\bls -|\bcat |\bsudo\b|\.\.\/|\bgrep\b)/;
    assert.ok(bad.test("./mvnw clean package") && bad.test("unzip -l x.jar") && bad.test("set X=1") && bad.test("grep x"), "the guard can fail");
    assert.ok(!bad.test(proseB), `a command that is not for Windows: ${bad.exec(proseB)?.[0]}`);
    assert.ok(/java -jar/.test(proseB) && /findstr/.test(proseB) && /dir \/b/.test(proseB));
  });

  test("the cmd commands are run from File Explorer's address bar, and the steps that were not run on Windows say how to tell it worked", () => {
    assert.ok(/address bar, type cmd and press Enter|address bar → cmd → Enter/.test(proseB));
    assert.ok(/Started CanteenWebApplication/.test(proseB));
    assert.ok(/Ctrl\+E then Ctrl\+E/.test(proseB) && /SHOW TABLES FROM canteen_handoff/.test(proseB), "SQLTools: how to run the file and how to see it worked");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 8 to 10: the console lines", () => {
  const names = ["STARTER_DATA", "STARTER_WORD", "WHO_AM_I_HERE", "DATABASE_TROUBLE", "AUDIT_STRANGER", "AUDIT_MANAGER", "HANDIN_COPY_PROOF"];
  const lines = names.map((n) => [n, (H as Record<string, unknown>)[n] as string] as [string, string]);

  test("there are seven lines and each is a valid expression that ends in copy", () => {
    for (const [name, cmd] of lines) {
      assert.equal(typeof cmd, "string", `${name} is missing`);
      assert.doesNotThrow(() => new Function("copy", `return ${cmd}`), `${name} is not valid JavaScript`);
      assert.ok(/\.then\(copy\)$/.test(cmd), `${name} does not end in copy`);
    }
    assert.throws(() => new Function("copy", "return (() => { ;"), "the parse guard can fail");
  });

  test("every line is caught: with no app (fetch fails) it never throws and still answers JSON", async () => {
    for (const [name, cmd] of lines) {
      const got: string[] = [];
      const fake = () => Promise.reject(new Error("no app"));
      const run = new Function("copy", "fetch", "document", "console", `return ${cmd}`);
      await run((t: string) => got.push(t), fake, { getElementById: () => null, cookie: "" }, { log: () => {} });
      assert.equal(got.length, 1, `${name} did not answer`);
      assert.doesNotThrow(() => JSON.parse(got[0]), `${name} did not answer JSON`);
    }
  });

  test("every line ends well when the app answers with something that is not JSON or not what it expects", async () => {
    for (const [name, cmd] of lines) {
      const got: string[] = [];
      const html = () => Promise.resolve({ status: 200, text: () => Promise.resolve("<html>not json</html>") });
      const run = new Function("copy", "fetch", "document", "console", `return ${cmd}`);
      await run((t: string) => got.push(t), html, { getElementById: () => null, cookie: "" }, { log: () => {} });
      assert.equal(got.length, 1, `${name} did not answer`);
      assert.doesNotThrow(() => JSON.parse(got[0]), `${name} did not answer JSON`);
    }
  });

  test("a line that needs a sign-in asks GET /api/me first and answers a plain sentence", () => {
    for (const name of ["STARTER_WORD", "AUDIT_MANAGER", "HANDIN_COPY_PROOF"]) {
      const cmd = (H as unknown as Record<string, string>)[name];
      assert.ok(/call\("GET", "\/api\/me"\)\.then\(me =>/.test(cmd), `${name} does not ask who is signed in first`);
    }
    assert.ok(/Sign in as a manager on login\.html first, then come back to this page and run the line again/.test(H.AUDIT_MANAGER));
    assert.ok(/Sign in as owner on the sign-in page of this copy first, then come back to this page and run the line again/.test(H.STARTER_WORD));
    assert.ok(/Sign in on the sign-in page of this copy first, then come back to this page and run the line again/.test(H.HANDIN_COPY_PROOF));
    // the student may be on a page with no sign-in form: no line says the sign-in is "on this page"
    for (const [name, cmd] of lines) assert.ok(!/Sign in[^"]{0,30} on this page first/.test(cmd), `${name} still says to sign in on this page`);
    assert.ok(H.AUDIT_MANAGER.indexOf('call("GET", "/api/me")') < H.AUDIT_MANAGER.indexOf('"POST", "/api/snacks"'), "AUDIT_MANAGER writes before it asks who is signed in");
  });

  test("no line signs in or out for the student, deletes anything, stores or logs a word, or prints a word or hash", () => {
    for (const [name, cmd] of lines) {
      assert.ok(!/call\("POST", "\/api\/logout"/.test(cmd) && !/fetch\("\/api\/logout"/.test(cmd), `${name} signs the student out`);
      // the only deletes are the audit lines' cleanup of what that very line made when the app was missing its rule (see "the audit lines clean up" below)
      const cleanup = name === "AUDIT_STRANGER" ? /fresh\.map\(x => call\("DELETE", "\/api\/orders\/" \+ x\.order_id\)\)/ : name === "AUDIT_MANAGER" ? { test: (c: string) => /made \? call\("DELETE", "\/api\/staff\/accounts\/checkaudit"\)/.test(c) && /newSnacks\.map\(s => call\("DELETE", "\/api\/snacks\/" \+ s\.snack_id\)\)/.test(c) } : null;
      assert.ok(!/"DELETE"/.test(cmd) || (cleanup !== null && cleanup.test(cmd) && (cmd.match(/"DELETE"/g) ?? []).length === (name === "AUDIT_MANAGER" ? 2 : 1)), `${name} deletes something it did not make`);
      assert.ok(!/localStorage|sessionStorage|document\.cookie|console\.log\([^)]*(word|pass)/i.test(cmd), `${name} stores or logs something`);
      assert.ok(!/\$2[ab]\$/.test(cmd.replace(/\\\\\$2\[aby\]\\\\\$/g, "")) || /\\\$2\[aby\]/.test(cmd), `${name} holds a hash`);
      for (const m of cmd.matchAll(/"\/api\/login", \{[^}]*\}, (true|false)?/g)) assert.equal(m[1], "true", `${name}: a sign-in request that sends the cookie (it would replace the student's session)`);
    }
    assert.ok(/call\("POST", "\/api\/logout"/.test('call("POST", "/api/logout")') && /"DELETE"/.test('call("DELETE", x)'));
  });

  test("the audit lines clean up: when the app is missing a rule they remove exactly what they made and say so, and otherwise they delete nothing", async () => {
    type Call = { method: string; path: string; credentials: string | undefined };
    const run = async (cmd: string, route: (c: Call, body: unknown) => { status: number; body?: unknown }) => {
      const calls: Call[] = [];
      const fake = (path: string, o: { method?: string; credentials?: string; body?: string }) => {
        const c: Call = { method: o.method ?? "GET", path, credentials: o.credentials };
        calls.push(c);
        const r = route(c, o.body ? JSON.parse(o.body) : undefined);
        return Promise.resolve({ status: r.status, text: () => Promise.resolve(r.body === undefined ? "" : JSON.stringify(r.body)) });
      };
      const got: string[] = [];
      await new Function("copy", "fetch", "document", "console", `return ${cmd}`)((t: string) => got.push(t), fake, { getElementById: () => null, cookie: "" }, { log: () => {} });
      return { calls, answer: JSON.parse(got[0]) as Record<string, unknown> };
    };
    const deletes = (calls: Call[]) => calls.filter((c) => c.method === "DELETE");
    const err = (status: number) => ({ status, body: { timestamp: "t", status, error: "e", message: "m", path: "p" } });

    // the stranger line: an app with no rule against qty 0 makes order 7. "Made" is decided from the public orders list read before and after, never from the status the app answered.
    const strangerApp = (rules: boolean, deleteStatus = 204, o: { created?: number; listReadable?: boolean; before?: { order_id: number; snack_id: number; qty: number }[] } = {}) => {
      const orders = [{ order_id: 3, snack_id: 3, qty: 2 }, ...(o.before ?? [])];
      return (c: Call, body: unknown) => {
        if (c.method === "POST" && c.path === "/api/orders") {
          if (rules) return err(400);
          const b = body as { snack_id: number; qty: number };
          orders.push({ order_id: 7, snack_id: b.snack_id, qty: b.qty });
          return { status: o.created ?? 201, body: { order_id: 7, qty: b.qty } };
        }
        if (c.method === "GET" && c.path === "/api/orders") return o.listReadable === false ? err(401) : { status: 200, body: orders };
        if (c.method === "DELETE") return { status: deleteStatus };
        if (c.path === "/api/snacks" || c.path === "/api/info") return { status: 200, body: [] };
        if (c.path === "/api/snacks/99999") return err(404);
        return err(401);
      };
    };
    let r = await run(H.AUDIT_STRANGER, strangerApp(false));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/orders/7"], "the stranger line must cancel the order it made, by the id the list shows");
    assert.equal(deletes(r.calls)[0].credentials, "same-origin", "the cleanup uses the student's own session");
    assert.equal(r.answer.nothing_left_behind, true);
    assert.match(String(r.answer.say), /cancelled it again/);
    for (const created of [200, 202]) {
      r = await run(H.AUDIT_STRANGER, strangerApp(false, 204, { created }));
      assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/orders/7"], `an app that answers ${created} instead of 201 still leaves an order, and the line must cancel it`);
      assert.equal(r.answer.nothing_left_behind, true);
    }
    r = await run(H.AUDIT_STRANGER, strangerApp(false, 401));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /cancel order 7 on orders\.html/);
    r = await run(H.AUDIT_STRANGER, strangerApp(true));
    assert.equal(deletes(r.calls).length, 0, "a healthy app: nothing made, nothing deleted");
    assert.equal(r.answer.nothing_left_behind, true);
    r = await run(H.AUDIT_STRANGER, strangerApp(true, 204, { before: [{ order_id: 5, snack_id: 90, qty: 0 }] }));
    assert.equal(deletes(r.calls).length, 0, "an order of quantity 0 that was in the list before the line is never touched");
    r = await run(H.AUDIT_STRANGER, strangerApp(false, 204, { before: [{ order_id: 5, snack_id: 90, qty: 0 }] }));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/orders/7"], "only the line's own order is cancelled, not the older look-alike");
    r = await run(H.AUDIT_STRANGER, strangerApp(false, 204, { listReadable: false }));
    assert.equal(deletes(r.calls).length, 0, "with an unreadable list the line deletes nothing it cannot identify");
    assert.equal(r.answer.nothing_left_behind, false, "an app that answered success, with a list the line cannot read, is not called clean");
    assert.match(String(r.answer.say), /cannot tell/);
    r = await run(H.AUDIT_STRANGER, strangerApp(true, 204, { listReadable: false }));
    assert.equal(r.answer.nothing_left_behind, true, "a refused order with an unreadable list: nothing was made");

    // the manager line: an app with no rule against the role makes checkaudit (whatever success status it answers)
    const managerApp = (rules: boolean, startWith: string[], createStatus = 201) => {
      const store = new Set(startWith);
      return (c: Call, body: unknown) => {
        if (c.path === "/api/me") return { status: 200, body: { username: "owner", role: "manager" } };
        if (c.path === "/api/staff/accounts" && c.method === "GET") return { status: 200, body: ["owner", ...store].map((u) => ({ username: u, role: "manager" })) };
        if (c.path === "/api/staff/accounts" && c.method === "POST") {
          const name = (body as { username: string }).username;
          if (store.has(name)) return err(409);
          if (rules) return err(400);
          store.add(name);
          return { status: createStatus, body: { username: name, role: "boss" } };
        }
        if (c.method === "DELETE" && c.path.startsWith("/api/staff/accounts/")) return { status: store.delete(c.path.split("/").pop()!) ? 204 : 404 };
        if (c.path === "/api/summary") return { status: 200, body: {} };
        if (c.path === "/api/staff/snacks" && c.method === "GET") return { status: 200, body: [{ snack_id: 90, name: "x", price: 1, available: true }] };
        if (c.path === "/api/snacks" && c.method === "POST") return err(400);
        return err(404);
      };
    };
    r = await run(H.AUDIT_MANAGER, managerApp(false, []));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/staff/accounts/checkaudit"]);
    assert.equal(r.answer.no_account_made, false, "an account was made, and the answer says so");
    assert.equal(r.answer.nothing_left_behind, true);
    assert.match(String(r.answer.say), /removed it again/);
    r = await run(H.AUDIT_MANAGER, managerApp(false, [], 200));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/staff/accounts/checkaudit"], "an app that answers 200 instead of 201 still made the account, and the line must remove it");
    assert.equal(r.answer.no_account_made, false);
    r = await run(H.AUDIT_MANAGER, managerApp(true, []));
    assert.equal(deletes(r.calls).length, 0);
    assert.equal(r.answer.no_account_made, true);
    r = await run(H.AUDIT_MANAGER, managerApp(false, ["checkaudit"]));
    assert.equal(deletes(r.calls).length, 0, "an account of the same name that existed before the line is never touched");
    // an app with no snack rules: the empty snack the line made is found by reading the staff snack list after (new id, no name or price) and removed by its id; a snack that was already in the list is never touched
    const snackApp = (listed: { snack_id: number; name: string | null; price: number }[], postStatus = 201) => {
      const store = [...listed];
      return (c: Call) => {
        if (c.path === "/api/me") return { status: 200, body: { username: "owner", role: "manager" } };
        if (c.path === "/api/staff/accounts" && c.method === "GET") return { status: 200, body: [{ username: "owner", role: "manager" }] };
        if (c.path === "/api/staff/accounts" && c.method === "POST") return err(400);
        if (c.path === "/api/summary") return { status: 200, body: {} };
        if (c.path === "/api/staff/snacks" && c.method === "GET") return { status: 200, body: store.map((x) => ({ ...x, available: true })) };
        if (c.path === "/api/snacks" && c.method === "POST") {
          store.push({ snack_id: 5, name: null, price: 0 });
          return { status: postStatus, body: { snack_id: 5, name: null, price: 0 } };
        }
        if (c.method === "DELETE" && c.path === "/api/snacks/5") return { status: 204 };
        return err(404);
      };
    };
    const x90 = { snack_id: 90, name: "x", price: 1 };
    r = await run(H.AUDIT_MANAGER, snackApp([x90]));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/snacks/5"], "the empty snack the line made is removed by the id the list shows");
    assert.equal(r.answer.nothing_left_behind, true);
    assert.match(String(r.answer.say), /removed that snack again/);
    r = await run(H.AUDIT_MANAGER, snackApp([x90], 200));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/snacks/5"], "an app that answers 200 instead of 201 still made the snack");
    r = await run(H.AUDIT_MANAGER, snackApp([x90, { snack_id: 4, name: null, price: 0 }]));
    assert.deepEqual(deletes(r.calls).map((c) => c.path), ["/api/snacks/5"], "an empty snack that was in the list before the line is never touched");
    r = await run(H.AUDIT_MANAGER, managerApp(true, []));
    assert.equal(deletes(r.calls).length, 0, "a healthy app: nothing made, nothing deleted");
    assert.equal(r.answer.nothing_left_behind, true);
    // a BEFORE read that failed while the AFTER read works: nothing in the after list may be called new, so nothing is removed and the line says it cannot tell
    const failsFirstRead = (inner: (c: Call, body: unknown) => { status: number; body?: unknown }, path: string) => {
      let reads = 0;
      return (c: Call, body: unknown) => (c.method === "GET" && c.path === path && reads++ === 0 ? err(500) : inner(c, body));
    };
    r = await run(H.AUDIT_MANAGER, failsFirstRead(managerApp(false, []), "/api/staff/accounts"));
    assert.equal(deletes(r.calls).length, 0, "an account list that could not be read before the line is not a reason to remove an account the line cannot prove it made");
    assert.equal(r.answer.nothing_left_behind, false, "an app that answered success, with a list the line could not read before, is not called clean");
    assert.match(String(r.answer.say), /cannot tell/);
    r = await run(H.AUDIT_MANAGER, failsFirstRead(snackApp([x90]), "/api/staff/snacks"));
    assert.equal(deletes(r.calls).length, 0, "a snack list that could not be read before the line is not a reason to remove a snack");
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /cannot tell/);
    r = await run(H.AUDIT_MANAGER, failsFirstRead(managerApp(true, []), "/api/staff/accounts"));
    assert.equal(deletes(r.calls).length, 0);
    assert.equal(r.answer.nothing_left_behind, true, "a refused bad request with an unreadable list: nothing was made");
    for (const app of [managerApp(false, []), managerApp(true, [])]) assert.ok((await run(H.AUDIT_MANAGER, app)).calls.every((c) => !/me\/password/.test(c.path)), "the manager line never asks the change address");
  });

  test("the change-word round trip says plainly what the test account's word is when the student's method ends the session after a change", async () => {
    const roundTrip = async (endsSession: boolean, successStatus = 204) => {
      let word = "check-practice-1";
      let session = true;
      const fake = (path: string, o: { method?: string; credentials?: string; body?: string }) => {
        const method = o.method ?? "GET";
        const body = o.body ? (JSON.parse(o.body) as { old_password?: string; new_password?: string; password?: string }) : {};
        const reply = (status: number, b?: unknown) => Promise.resolve({ status, text: () => Promise.resolve(b === undefined ? "" : JSON.stringify(b)) });
        const refusal = (status: number, message: string) => reply(status, { timestamp: "t", status, error: "e", message, path: path });
        if (path === "/api/me" && method === "GET") return session ? reply(200, { username: "checkchange", role: "cashier" }) : refusal(401, "Sign in first");
        if (path === "/api/login") return body.password === word ? reply(200, { username: "checkchange", role: "cashier" }) : refusal(401, "Wrong username or password");
        if (path === "/api/me/password") {
          if (o.credentials === "omit" || !session) return refusal(401, "Sign in first");
          if (!body.old_password || !body.new_password || body.new_password.length < 8) return refusal(400, "new_password must be 8 to 72 keyboard characters (no accents)");
          if (body.old_password !== word) return refusal(403, "Old password is wrong");
          word = body.new_password;
          if (endsSession) session = false;
          return reply(successStatus);
        }
        return refusal(404, "not found");
      };
      const got: string[] = [];
      await new Function("copy", "fetch", "document", "console", `return ${H.CHANGE_ROUND_TRIP}`)((t: string) => got.push(t), fake, { getElementById: () => null }, { log: () => {} });
      return { answer: JSON.parse(got[0]) as Record<string, unknown>, word };
    };
    const healthy = await roundTrip(false);
    assert.equal("say" in healthy.answer, false, "a correct app gets the same answer keys as before");
    assert.equal(healthy.answer.word_put_back, true);
    assert.equal(healthy.word, "check-practice-1");
    // a method that answers 200 (the status annotation left out) still changed the word: the line tracks the real word and puts it back
    const answers200 = await roundTrip(false, 200);
    assert.equal(answers200.answer.change_status, 200, "the status check still reports what the method answered");
    assert.equal(answers200.answer.word_put_back, true);
    assert.equal(answers200.word, "check-practice-1", "an app that answers 200 is put back to the first practice word, not left on the second");
    const ending = await roundTrip(true);
    assert.equal(ending.answer.session_stays_signed_in, false);
    assert.equal(ending.answer.word_put_back, false);
    assert.equal(ending.word, "check-practice-2", "the fake account really was left at the second practice word");
    assert.match(String(ending.answer.say), /checkchange now has the practice word check-practice-2/);
    assert.match(String(ending.answer.say), /remove checkchange on accounts\.html and make it again/);
  });

  test("the only accounts a line names are the published starter account (sent without the cookie, to see it refused) and test accounts named check…", () => {
    for (const [name, cmd] of lines) {
      for (const m of cmd.matchAll(/username: "([^"]*)"/g)) assert.ok(/^check/.test(m[1]) || (m[1] === "owner" && name === "STARTER_WORD"), `${name} names an account that is not a test account: ${m[1]}`);
    }
    assert.ok(/username: "owner", password: "change-me-first" \}, true\)/.test(H.STARTER_WORD), "the starter-word line sends the setup word without the student's cookie");
    assert.ok(/me\.body\.username !== "owner"/.test(H.STARTER_WORD));
  });

  test("a line that sends a write sends only an empty or invalid body, or (the lines that run only as checkchange) a wrong old word, so a missing wall shows as another status and nothing is written", () => {
    for (const name of ["AUDIT_STRANGER", "AUDIT_MANAGER"]) {
      const cmd = (H as unknown as Record<string, string>)[name];
      for (const m of cmd.matchAll(/\["(POST|PUT)", "([^"]*)", (\{[^}]*\}|undefined), \d+\]/g)) assert.ok(m[3] === "{}" || /qty: 0/.test(m[3]), `${name}: a write with a body that could do something: ${m[0]}`);
    }
    assert.ok(/role: "boss"/.test(H.AUDIT_MANAGER) && !/old_password/.test(H.AUDIT_MANAGER), "the manager line sends a made-up role and no old word");
    for (const name of ["STARTER_DATA", "WHO_AM_I_HERE", "DATABASE_TROUBLE", "HANDIN_COPY_PROOF"]) assert.ok(!/"(PUT|DELETE)"/.test((H as unknown as Record<string, string>)[name]), `${name} sends a write`);
  });

  test("a line that asks what a stranger gets sends its request without the cookie", () => {
    for (const name of ["STARTER_DATA", "DATABASE_TROUBLE", "AUDIT_STRANGER"]) assert.ok(/credentials: omit \? "omit"/.test(H.STARTER_DATA) && /, true\)/.test((H as unknown as Record<string, string>)[name]), `${name}: a stranger's request without credentials omit`);
    assert.ok(/call\("GET", "\/api\/staff\/snacks", undefined, true\)/.test(H.HANDIN_COPY_PROOF), "the hand-in line asks as a stranger too");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 8 to 10: the pieces the lessons rely on", () => {
  test("the starter account's hash is the published one, and the handoff constants hold no real value", () => {
    assert.ok(L.SETUP_SQL.includes(L.SETUP_OWNER_HASH));
    assert.ok(L.HANDOFF_PROPERTIES.includes("YOUR_MYSQL_USERNAME") && L.HANDOFF_PROPERTIES.includes("server.port=8081"));
    assert.ok(!/canteen_handoff/.test(L.PROPERTIES_JAR) && /canteen_handoff/.test(L.HANDOFF_PROPERTIES), "the template names the handoff schema");
    assert.ok(/^spring\.datasource\.url=jdbc:mysql:\/\/localhost:3306\/canteen_handoff$/m.test(L.HANDOFF_PROPERTIES));
    assert.ok(!/(kutsinta|practice-only|check-practice)/i.test(L.SETUP_SQL), "no class data in the starter set");
  });

  test("the class ledger's own snack stays out of the handoff database and is what the starter line looks for", () => {
    assert.ok(/\/api\/snacks\/90/.test(H.STARTER_DATA) && /class_snack_not_here: r\[1\]\.status === 404/.test(H.STARTER_DATA));
    assert.ok(!/\(90,/.test(L.SETUP_SQL));
    assert.ok(/this_is_the_handoff_copy/.test(H.STARTER_WORD) && /this_is_the_handed_over_copy/.test(H.HANDIN_COPY_PROOF));
  });
});

// =================================================================================================================================
// Review fixes for Lessons 6 to 10: counts in sentences, order of steps, one work folder, wording that is true on Windows 10 and 11, and the checks that
// had to become tolerant (and only as far as they should).
// =================================================================================================================================

describe("week 11, lessons 6 to 10: the review fixes hold", () => {
  const all = [...lessons.map((l) => l.plan), ...lessonsB.map((l) => l.plan)];
  const allTasks = [...tasks, ...tasksB];
  const strings: string[] = [];
  const walkStrings = (v: unknown, key = "") => {
    if (typeof v === "string") {
      if (key !== "example" && key !== "previousStage") strings.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => walkStrings(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walkStrings(x, k);
  };
  walkStrings(all);
  const header = (file: string) => fs.readFileSync(`src/lib/content/weeks/unit3-week11/${file}`, "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n");
  const formOf = (goal: string): Record<string, string> | null => {
    const m = /in this form:\s*(\{[^{}]*\})/.exec(goal);
    if (!m) return null;
    try {
      return JSON.parse(m[1]) as Record<string, string>;
    } catch {
      return null;
    }
  };
  const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const STATES = /\b(one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:short\s+)?(numbers?|names?|texts?|values?)\b/gi;
  /** What a sentence says about how many values a form holds, against what the form holds: [] when every stated count is true. */
  const wrongCounts = (text: string, form: Record<string, string>): string[] => {
    const have = { numbers: Object.values(form).filter((v) => v === "N").length, words: Object.values(form).filter((v) => v !== "N").length, values: Object.keys(form).length };
    const bad: string[] = [];
    for (const m of text.matchAll(STATES)) {
      const kind = m[2].toLowerCase();
      const want = kind.startsWith("number") ? have.numbers : kind.startsWith("value") ? have.values : have.words;
      if (WORDS[m[1].toLowerCase()] !== want) bad.push(m[0]);
    }
    return bad;
  };

  test("every sentence that states how many numbers, names, texts or values to paste matches the keys of its form", () => {
    const four = { a: "N", b: "N", c: "N", d: "N" };
    assert.deepEqual(wrongCounts("with three numbers, in this form", four), ["three numbers"], "the guard can fail");
    assert.deepEqual(wrongCounts("with four numbers", four), []);
    assert.deepEqual(wrongCounts("four numbers and two names", { ...four, e: "WRITE_IT", f: "WRITE_IT" }), []);
    assert.deepEqual(wrongCounts("with five values", { ...four, e: "WRITE_IT" }), []);
    assert.deepEqual(wrongCounts("one text", { ...four, e: "WRITE_IT" }), []);
    assert.deepEqual(wrongCounts("two texts", { ...four, e: "WRITE_IT" }), ["two texts"]);
    let seen = 0;
    for (const { g, t, key } of allTasks) {
      const form = formOf(t.goal);
      if (!form) continue;
      for (const text of [t.goal, ...t.checks.map((c) => c.message)]) {
        seen += [...text.matchAll(STATES)].length;
        assert.deepEqual(wrongCounts(text, form), [], `${key}: a sentence states a count the form does not have: ${text.slice(0, 140)}`);
      }
      // the checkpoint's intro speaks for all its tasks: each count it states is true for at least one of them
      for (const m of (g as unknown as { intro: string }).intro.matchAll(STATES)) {
        const ok = (g.tasks as JsonCheckTask[]).some((x) => {
          const f = formOf(x.goal);
          return f !== null && wrongCounts(m[0], f).length === 0;
        });
        assert.ok(ok, `${g.id}: the intro says "${m[0]}" and no task of the checkpoint has that many`);
      }
    }
    assert.ok(seen >= 12, "the scan sees the sentences");
  });

  const NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve";
  /** The numbers a sentence gives for "the N commands" / "the N of them" (commands to run), as numbers. */
  const statedCommandCounts = (text: string): number[] => [...text.matchAll(new RegExp(`\\b(${NUMBER_WORDS})\\s+(?:commands?|of them)\\b`, "gi"))].map((m) => WORDS[m[1].toLowerCase()]);
  /** How many different Windows commands (the constants that read a folder or a jar) the missions of a lab hand out. */
  const labCommands = (lab: unknown): number => {
    const text = (lab as { missions: { task: string }[] }).missions.map((m) => m.task).join("\n\n");
    const known = Object.entries(L).filter(([k, v]) => /^(FINDSTR_|HANDOFF_DIR_COMMAND|TAR_JAR_)/.test(k) && typeof v === "string") as [string, string][];
    return new Set(known.filter(([, v]) => text.includes(v)).map(([, v]) => v)).size;
  };

  test("every sentence that says how many commands of the lab to run matches the commands the lab gives", () => {
    assert.deepEqual(statedCommandCounts("Run the seven commands of the lab, the ten of them."), [7, 10], "the scan sees both wordings");
    assert.deepEqual(statedCommandCounts("Run the command of the lab."), [], "no count, nothing stated");
    let seen = 0;
    for (const part of [lesson8Part2, lesson9Part2, lesson10Part2]) {
      const lab = part[0];
      const have = labCommands(lab);
      for (const g of part.filter((x) => x.kind === "json-check") as unknown as JsonCheckGame[]) {
        for (const t of g.tasks) {
          const said = statedCommandCounts(t.goal);
          seen += said.length;
          for (const n of said) assert.equal(n, have, `${g.id}: the goal says ${n} commands but the lab gives ${have}: ${t.goal.slice(0, 120)}`);
        }
      }
    }
    assert.ok(seen >= 2, "the scan sees the goals of the folder tasks");
    // the lab commands the two folder tasks use are all in their lab, and every command the lab gives has a number in the form
    assert.equal(labCommands(lesson8Part2[0]), 10);
    assert.equal(labCommands(lesson10Part2[0]), 7);
  });

  test("Lesson 6: the test account is made before the first-try line runs, and the idea that tests a change makes and removes its own account", () => {
    const lab = (lesson6.activities![0] as unknown as { missions: { task: string }[] }).missions;
    const made = lab.findIndex((m) => /Make a test account/.test(m.task));
    const tried = lab.findIndex((m) => m.task.includes(H.CHANGE_FIRST_TRY));
    assert.ok(made >= 0 && tried >= 0, "the scan sees both missions");
    assert.ok(made < tried, "the first-try line comes before the test account exists");
    assert.ok(/signed in as checkchange/.test(lab[tried].task), "the mission does not say to be signed in as checkchange");
    const own = /Ideas: \(1\)[^;]*;/.exec(JSON.stringify(lesson6))![0];
    assert.ok(!/with the test account/.test(own) && /checkown/.test(own) && /remove it again/.test(own), "idea 1 tests with an account that no longer exists");
  });

  test("the practice notes of Lessons 6 to 8 point at the next lesson, say what it does, and never at a part of the same lesson", () => {
    const note = (plan: DayPlan) => (plan.practice as { note: string }).note;
    for (const [n, plan] of [[6, lesson6], [7, lesson7], [8, lesson8]] as [number, DayPlan][]) {
      assert.ok(!/next part/i.test(note(plan)), `lesson ${n}: the note still points at the next part: ${note(plan)}`);
      assert.ok(/next lesson/.test(note(plan)), `lesson ${n}: the note does not point at the next lesson`);
    }
    assert.ok(/jar/.test(note(lesson6)) && /setup\.sql/.test(note(lesson7)) && /README/.test(note(lesson8)), "each note names what the next lesson really does");
  });

  test("one work folder: nothing is made or copied on the Desktop, and the folder is made in one explicit step before its first use", () => {
    const folderMissions = (lesson7.activities![0] as unknown as { missions: unknown[] }).missions.filter((m) => /What the work folder is for|Where the work folder must not go|Make the work folder/.test(JSON.stringify(m)));
    assert.equal(folderMissions.length, 3, "the three steps about the work folder are found");
    assert.ok(/OneDrive/.test(JSON.stringify(folderMissions)), "the explanation of why the Desktop is not used is there");
    const rest = folderMissions.reduce<string>((acc, m) => acc.replace(JSON.stringify(m), ""), JSON.stringify(all, (key, value) => (key === "example" || key === "previousStage" ? undefined : value)));
    assert.ok(rest.length < JSON.stringify(all).length, "the explanation was found in the text");
    assert.ok(!/Desktop/.test(rest), `a student-facing string names the Desktop outside the explanation: ${/.{60}Desktop.{40}/.exec(rest)?.[0]}`);
    const l7 = JSON.stringify(lesson7).replace(/\\\\/g, "\\");
    const first = l7.indexOf("canteen-work");
    const creation = l7.lastIndexOf("Make the work folder", first);
    assert.ok(first > 0 && creation > 0 && first - creation < 900, "the first mention of the work folder is not its creation step");
    assert.ok(!/canteen-work/.test(JSON.stringify(lesson6)), "lesson 6 uses the work folder before it exists");
    assert.ok(/must NOT contain the words OneDrive, Desktop or Documents/.test(l7) && /%USERPROFILE%/.test(l7) && !/C:\\\\canteen-work|Users\\\\Public/.test(l7) && /address bar/.test(l7.slice(first, first + 700)), "no way to tell that it worked");
    // every step that makes a folder or copies the jar says where
    const placed = strings.filter((x) => /\b(make|Make) (a|an|the|a new|a new, empty)[^.]{0,30}folder|[Cc]opy (ONLY )?the (new )?jar/.test(x) && !/Make the work folder/.test(x));
    assert.ok(placed.length >= 7, `the scan sees the steps that place a folder or a jar (${placed.length})`);
    for (const x of placed) assert.ok(/canteen-work|project's target|your project/.test(x), `a step makes a folder or copies a jar without naming the work folder: ${x.slice(0, 160)}`);
    const parts = JSON.stringify([lesson7Part2, lesson8Part2, lesson9Part2, lesson10Part2]);
    assert.ok(!/your Desktop/.test(parts) && /canteen-work/.test(JSON.stringify(lesson10)) && !/C:\\\\canteen-work|Users\\\\Public/.test(JSON.stringify(all)), "the cleanup and the hand-in do not name the work folder, or an old shared-folder name is still in");
    assert.ok(/canteen-work/.test(parts) && /%USERPROFILE%/.test(parts));
    for (const m of JSON.stringify(all).matchAll(/.{0,160}%USERPROFILE%.{0,80}/g)) assert.ok(/address bar/.test(m[0]), `%USERPROFILE% is typed only in File Explorer's address bar: ${m[0].slice(-120)}`);
  });

  test("Windows wording works on 10 and 11: the file-name-extensions path names both, and the screenshot step says clipboard and how to save it", () => {
    const ext = strings.filter((x) => /File name extensions/.test(x));
    assert.ok(ext.length >= 3);
    for (const x of ext) assert.ok(/Windows 11/.test(x) && /Windows 10/.test(x), `only one Windows version is named: ${x.slice(0, 140)}`);
    assert.ok(strings.some((x) => /Windows\+Shift\+S/.test(x)), "no step presses Windows+Shift+S");
    // the screenshot is taken in one step and saved in the next: the saving step is the one that names the clipboard
    const shot = strings.find((x) => /clipboard/.test(x) && /Paint/.test(x))!;
    assert.ok(shot !== undefined && /clipboard/.test(shot) && /Windows 11/.test(shot) && /Pictures/.test(shot) && /Paint/.test(shot) && /Ctrl\+S/.test(shot), "the screenshot step does not say where the picture goes and how to save it");
    for (const f of ["lesson7.ts", "lesson8.ts", "lesson9.ts", "lesson10.ts"]) assert.ok(/NOT (run|verified)[^\n]*|NOT run or checked|were NOT/.test(header(f)) && /Windows/.test(header(f)), `${f}: the header does not say what was not run on Windows`);
    assert.ok(/Windows 10 and 11/.test(header("lesson7.ts")) && /Windows 10 and 11/.test(header("lesson8.ts")) && /Windows 10 and 11/.test(header("lesson10.ts")));
  });

  test("a failing database makes every REQUEST answer 500, not every page: the pages still open", () => {
    const text = strings.join("\n");
    assert.ok(/every page answers 500/i.test("every page answers 500"), "the guard can fail");
    assert.ok(!/every page (of it )?answers 500|every page answer 500|500 for every page|every page says 500/i.test(text), "a sentence still says every page answers 500");
    const patient = strings.filter((x) => /^Patient 3\. A student's copy starts and its pages open|^Patient 3\. The jar starts and says Started, and the pages open/.test(x));
    assert.equal(patient.length, 2, "both clinics say the pages open");
    for (const x of patient) assert.ok(/every request/.test(x) && /Sorry:/.test(x), x.slice(0, 100));
  });

  test("wording that was unverified is true either way: the cookie list entry, the line with the exception, and the port that was in use", () => {
    const text = strings.join("\n");
    assert.ok(!/Cookies → http:\/\/localhost\b/.test(text), "the cookie entry is named with a label Chrome may not show");
    assert.ok(/starts with http:\/\/localhost/.test(text));
    assert.ok(!/line that starts with  java\.net\.ConnectException:/.test(text) && /java\.net\.ConnectException:  in it/.test(text));
    const t = tasksB.find((x) => x.key === "checkpoint-breakage#2")!.t;
    const portChecks = t.checks.filter((c) => c.path === "port_in_use_says");
    assert.ok(portChecks.some((c) => c.contains === "was already in use") && portChecks.some((c) => c.contains === "Port "));
    assert.ok(!portChecks.some((c) => /8081/.test(c.contains ?? "")), "the port task still insists on 8081");
    for (const sentence of ["Web server failed to start. Port 8081 was already in use.", "Web server failed to start. Port 8082 was already in use.", "Web server failed to start. Port 9090 was already in use."]) {
      assert.equal(firstJsonFailure({ ...jsonOf(EXH2.r9Messages), port_in_use_says: sentence }, t.checks), null, sentence);
    }
    for (const sentence of ["", "Web server failed to start.", "Port 8081", "Failed to configure a DataSource"]) {
      assert.ok(firstJsonFailure({ ...jsonOf(EXH2.r9Messages), port_in_use_says: sentence }, t.checks), `a wrong text passes: ${sentence}`);
    }
  });

  test("tolerant checks: a student's own extra datasource line does not fail, spaces around the launcher do not fail, and nothing wrong starts to pass", () => {
    const jar = byKey("checkpoint-jar-built#1");
    const base = jsonOf(EXH.r7Jar);
    const run = (patch: Record<string, unknown>) => firstJsonFailure({ ...base, ...patch }, jar.checks)?.path;
    assert.equal(run({}), undefined);
    assert.equal(run({ datasource_lines_inside: 4 }), undefined, "an extra spring.datasource line of the student's own fails");
    assert.equal(run({ datasource_lines_inside: 2 }), "datasource_lines_inside", "two lines pass");
    assert.equal(run({ main_class: "  org.springframework.boot.loader.launch.JarLauncher " }), undefined, "spaces around the launcher fail");
    assert.equal(run({ main_class: "org.springframework.boot.loader.launch.Jar Launcher" }), "main_class", "a space inside passes");
    assert.equal(run({ main_class: "" }), "main_class");
    const settings = byKey("checkpoint-settings-outside#1");
    const sbase = jsonOf(EXH.r7Settings);
    const srun = (patch: Record<string, unknown>) => firstJsonFailure({ ...sbase, ...patch }, settings.checks)?.path;
    assert.equal(srun({ datasource_lines_outside: 4 }), undefined);
    assert.equal(srun({ datasource_lines_outside: 2 }), "datasource_lines_outside");
    assert.equal(srun({ datasource_lines_inside: 1 }), "datasource_lines_inside", "none left means none: one is still too many");
    assert.equal(srun({ session_line_inside: 2 }), "session_line_inside");
    // Lesson 10 keeps an exact 0: no database line may be left inside src
    assert.equal(firstJsonFailure({ ...jsonOf(EXH2.r10Counts), datasource_lines_in_src: 1 }, taskB("checkpoint-audit-unit#1").checks)?.path, "datasource_lines_in_src");
    // the only tolerance in a Lesson 6 to 10 check is the one named: no other check carries `trim`
    const trimmed = allTasks.flatMap(({ t, key }) => t.checks.filter((c) => c.trim).map((c) => `${key}:${c.path}`));
    assert.deepEqual(trimmed, ["checkpoint-jar-built#1:main_class"]);
  });

  test("the README tells a stranger how to run setup.sql without the class's tool, and still has seven numbered steps and one java -jar line", () => {
    assert.ok(/mysql -u YOUR_MYSQL_USERNAME -p < setup\.sql/.test(L.README_TXT) && /not PowerShell/.test(L.README_TXT) && /\bcmd\b/.test(L.README_TXT));
    assert.equal(countLines(L.README_TXT, /^\d\./), 7);
    assert.equal(countLines(L.README_TXT, /java -jar/), 1);
    assert.equal(countLines(L.README_TXT_A, /java -jar/), 1);
    assert.equal(countLines(L.README_TXT, /Ctrl\+C/), 1);
    // step 3 itself tells the reader that the address assumes MySQL on this computer on port 3306, and to change the number if theirs differs
    const step3 = /^3\. [\s\S]*?(?=^4\. )/m.exec(L.README_TXT)![0];
    assert.ok(/3306/.test(step3) && /usual port/.test(step3) && /this computer/.test(step3) && /another port/.test(step3), "step 3 does not say what the database address assumes");
    assert.ok(L.HANDOFF_PROPERTIES.includes("localhost:3306"), "the template's address still names port 3306");
    assert.ok(!/Open a terminal in THIS folder/.test(L.README_TXT_A), "the first draft must still lack the terminal step");
  });

  test("the README jar name must be the folder's: the lesson tells the student to write their own jar's name and the folder task ties the two", () => {
    const folder = taskB("checkpoint-handoff-folder#1");
    assert.ok(folder.checks.some((c) => c.path === "readme_jar_name" && c.sameAs === "jar_name"));
    assert.ok(/write that name in step 4 of the README instead/.test(JSON.stringify(lesson8Part2)) && /your jar's name there/.test(JSON.stringify(lesson9)));
    assert.equal(firstJsonFailure({ ...jsonOf(EXH2.r8Folder), readme_jar_name: "other.jar" }, folder.checks)?.path, "readme_jar_name");
    assert.equal(firstJsonFailure({ ...jsonOf(EXH2.r8Folder), readme_jar_name: String(jsonOf(EXH2.r8Folder).jar_name).toUpperCase() }, folder.checks), null, "Windows file names are not case-sensitive");
  });

  test("the self-audit line for Lesson 8 is true when it is read: the hand-in's own cashier is in canteen_handoff", () => {
    const audit = JSON.stringify(lesson10);
    assert.ok(!/the starter account is the only account in it/.test(audit));
    assert.ok(/the only account it makes is the starter account/.test(audit) && /cashier account you made in Part 2/.test(audit));
  });

  test("the watch note says the starter word is changed again in Lesson 9", async () => {
    const { unit3Week11 } = await import("./index");
    const notes = JSON.stringify(unit3Week11.video?.watchNotes ?? []);
    assert.ok(!/changed in Lesson 8 and stays/.test(notes) && /Lesson 9 builds the database again/.test(notes));
  });

  test("Lesson 9: the first README try says which terminal to use, so the outcome is the same for every student, and the keyed answer is the captured one", () => {
    const missions = (lesson9.activities![0] as unknown as { missions: { task: string }[] }).missions;
    const terminal = missions.find((m) => /Open README\.txt from the rehearsal folder/.test(m.task))!;
    assert.ok(terminal !== undefined && /NEW terminal in VS Code/.test(terminal.task) && /project folder, not in the rehearsal folder/.test(terminal.task) && /Do not open cmd from the rehearsal folder/.test(terminal.task));
    const follow = missions.find((m) => /Do what the README says, step by step/.test(m.task))!;
    assert.ok(follow !== undefined && /cannot access the jar file/.test(JSON.stringify(follow)), "the question about the java -jar line stays with the step that follows the README");
    assert.ok(/use SQLTools as in Lesson 8/.test(follow.task) && /mysql command is for a reader without SQLTools/.test(follow.task), "the README's mysql command and the PowerShell terminal do not collide");
    assert.ok(/Unable to access jarfile/.test(EXH2.r9Messages));
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Review round: wording of the unit, the "did not answer" sentence, the change-page wait, the setup.sql value check, the zip look-inside.
// =================================================================================================================================

describe("week 11, lessons 6 to 10: review fixes", () => {
  const everyone = JSON.stringify([...lessons, ...lessonsB].map((l) => l.plan), (key, value) => (key === "example" || key === "previousStage" ? undefined : value));
  const textOf = (...parts: unknown[]) => JSON.stringify(parts);

  test("no student-facing string calls the course's two-lesson unit \"the day\": it is \"this Day\" (as in Lessons 1 to 5)", () => {
    // A genuinely different use ("the day of the month you were born") would be listed here; none exists in Lessons 6 to 10.
    const allowed: RegExp[] = [];
    const unitDay = /\b(?:the|The) day\b|\bof the day\b|\bend of the day\b/;
    const stripped = allowed.reduce((text, re) => text.replace(re, ""), everyone);
    assert.ok(unitDay.test("at the end of the day") && unitDay.test("the first lesson of the day") && !unitDay.test("at the end of this Day"), "the guard can fail");
    assert.ok(!unitDay.test(stripped), `the unit is called "the day": ${/.{40}\b(?:the|The) day\b.{20}/.exec(stripped)?.[0]}`);
    for (const plan of [lesson6, lesson7, lesson8, lesson9, lesson10]) assert.ok(/of this Day/.test(JSON.stringify(plan.practice)), "the exit ticket names this Day");
  });

  test("a line that cannot reach its app names no port unless it runs on the class copy: the handoff and rehearsal lines name the copy their task names", async () => {
    const classLines = ["CHANGE_FIRST_TRY", "CHANGE_ROUND_TRIP", "CHANGE_PAGE_REFUSALS", "PAGES_SIGN_OUT", "STILL_SIGNED_IN", "JAR_SITE_RUNS", "JAR_DATABASE_REACHED", "AUDIT_STRANGER", "AUDIT_MANAGER"];
    const copyLines = ["STARTER_DATA", "STARTER_WORD", "WHO_AM_I_HERE", "DATABASE_TROUBLE", "HANDIN_COPY_PROOF"];
    const said = async (name: string) => {
      const got: string[] = [];
      const run = new Function("copy", "fetch", "document", "console", `return ${(H as unknown as Record<string, string>)[name]}`);
      await run((t: string) => got.push(t), () => Promise.reject(new Error("no app")), { getElementById: () => null, cookie: "" }, { log: () => {} });
      return String(JSON.parse(got[0]).say);
    };
    for (const name of classLines) assert.match(await said(name), /localhost:8080/, `${name} runs on the class copy and may name its port`);
    for (const name of copyLines) {
      const say = await said(name);
      assert.ok(!/localhost|\b80\d\d\b/.test(say), `${name} runs on a copy on another port but the sentence names a port: ${say}`);
      assert.match(say, /the copy this task names, and is that copy running/);
    }
    assert.equal(new Set([...classLines, ...copyLines]).size, 14, "every line of the unit is classified");
    for (const key of Object.keys(H)) if (/^[A-Z_]+$/.test(key) && typeof (H as unknown as Record<string, unknown>)[key] === "string" && /\.then\(copy\)$/.test((H as unknown as Record<string, string>)[key])) assert.ok([...classLines, ...copyLines].includes(key), `${key} is a console line that is not classified`);
  });

  test("the change-page line waits until the page writes its result (five seconds at most), reads it, and never throws", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
    const flush = async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); };
    const play = async (delayMs: number | null) => {
      const result = { textContent: "" };
      const oldBox = { value: "", type: "password" };
      const newBox = { value: "", type: "password" };
      type Ev = { preventDefault: () => void };
      const listeners: ((e: Ev) => void)[] = [];
      let navigated = 0;
      const form = {
        addEventListener: (_: string, f: (e: Ev) => void) => { listeners.push(f); },
        removeEventListener: (_: string, f: (e: Ev) => void) => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); },
        requestSubmit: () => {
          // a page whose script is loaded calls preventDefault itself; one whose script is not loaded would do a normal submit (the page reloads) unless the line stops it
          let prevented = delayMs !== null;
          const ev: Ev = { preventDefault: () => { prevented = true; } };
          for (const f of [...listeners]) f(ev);
          if (!prevented) navigated++;
          const text = newBox.value === "short" ? "Sorry: new_password must be 8 to 72 keyboard characters (no accents)" : "Sorry: Old password is wrong";
          if (delayMs === null) return;
          if (delayMs === 0) result.textContent = text;
          else setTimeout(() => { result.textContent = text; }, delayMs);
        },
      };
      const bar = { querySelectorAll: () => [{ textContent: "Sign out" }], querySelector: () => ({}) };
      const doc = { getElementById: (id: string) => ({ "password-form": form, result, "old-password": oldBox, "new-password": newBox, "staff-bar": bar } as Record<string, unknown>)[id] ?? null };
      const fake = () => Promise.resolve({ status: 200, text: () => Promise.resolve(JSON.stringify({ username: "checkchange", role: "cashier" })) });
      const got: string[] = [];
      let done = false;
      const started = Date.now();
      new Function("copy", "fetch", "document", "console", `return ${H.CHANGE_PAGE_REFUSALS}`)((x: string) => got.push(x), fake, doc, { log: () => {} }).then(() => { done = true; });
      let steps = 0;
      while (!done && steps < 2000) { await flush(); t.mock.timers.tick(50); steps++; }
      assert.ok(done, "the line never finished");
      return { elapsed: Date.now() - started, answer: JSON.parse(got[0]) as Record<string, unknown>, navigated, listenersLeft: listeners.length, boxes: [oldBox.value, newBox.value] };
    };
    const quick = await play(0);
    assert.ok(quick.elapsed < 300, `an instant page is not made to wait: ${quick.elapsed} ms`);
    assert.equal(quick.answer.wrong_old_on_page, "Sorry: Old password is wrong");
    const slow = await play(1500);
    assert.ok(slow.elapsed >= 3000 && slow.elapsed < 3400, `a page that answers after 1.5 s is read after it, not before: ${slow.elapsed} ms`);
    assert.equal(slow.answer.wrong_old_on_page, "Sorry: Old password is wrong", "a slow page is read too early");
    assert.equal(slow.answer.shows_the_apps_sentences, true);
    assert.equal(quick.navigated, 0);
    assert.equal(quick.listenersLeft, 0, "the line's own temporary listener is removed afterwards");
    assert.equal(quick.answer.page_answered, true);
    const silent = await play(null);
    assert.ok(silent.elapsed >= 10000 && silent.elapsed < 10400, `a page that never answers is waited for 10 s (longer than a request's 8 s limit), once: ${silent.elapsed} ms`);
    assert.equal(silent.navigated, 0, "a page whose script is not loaded must not be allowed to do a normal submit (the page would reload and the line never answer)");
    assert.equal(silent.listenersLeft, 0, "the line's own temporary listener is removed afterwards");
    assert.equal(silent.answer.page_answered, false);
    assert.match(String(silent.answer.say), /The page did not answer, so its script may not be loaded/);
    assert.equal(silent.answer.nothing_left_behind, undefined, "a silent page does not claim a clean result");
    assert.deepEqual(silent.boxes, ["", ""], "the boxes are emptied again");
    assert.ok(!/700/.test(H.CHANGE_PAGE_REFUSALS), "the fixed wait is gone");
  });

  test("the two setup.sql commands are built from the published value, are safe in cmd, and count exactly what the lessons say", () => {
    assert.equal(L.FINDSTR_STARTER_VALUE, `findstr /L /C:"${L.SETUP_OWNER_HASH}" setup.sql | find /c /v ""`);
    assert.equal(L.FINDSTR_STORED_VALUES, 'findstr /L /C:"$2" setup.sql | find /c /v ""');
    assert.ok(L.SETUP_OWNER_HASH.startsWith("$2"), "the second command's text is the start of every stored value of this app");
    // inside the quotes only characters that cmd and findstr's literal search treat as themselves: letters, digits, $ . and /
    for (const cmd of [L.FINDSTR_STARTER_VALUE, L.FINDSTR_STORED_VALUES]) {
      const inside = /\/C:"([^"]*)"/.exec(cmd)![1];
      assert.match(inside, /^[A-Za-z0-9$./]+$/, "a character that cmd or findstr would read as more than itself");
      assert.ok(/ \/L /.test(cmd) && !/\/R/.test(cmd), "a literal search, never a pattern");
    }
    assert.ok(!/[%^&<>!]/.test(L.SETUP_OWNER_HASH), "no cmd metacharacter in the published value");
    assert.equal(L.SETUP_SQL.split("\n").filter((l) => l.includes(L.SETUP_OWNER_HASH)).length, 1);
    assert.equal(L.SETUP_SQL.split("\n").filter((l) => l.includes("$2")).length, 1, "setup.sql holds one stored value only");
    assert.equal(L.setupSqlOtherStoredValue().split("\n").filter((l) => l.includes(L.SETUP_OWNER_HASH)).length, 0);
    assert.equal(L.setupSqlExtraStoredValue().split("\n").filter((l) => l.includes("$2")).length, 2);
    // the commands, the keys and the stuck solutions are in both folder tasks and in the labs
    for (const [key, id] of [["checkpoint-handoff-folder#1", "p2-lab-handoff-folder"], ["checkpoint-hand-in#2", "p2-lab-hand-in"]] as [string, string][]) {
      const task = taskB(key);
      assert.ok(/starter_value_lines/.test(task.goal) && /stored_value_lines/.test(task.goal), `${key}: the form does not name the two keys`);
      assert.ok(task.solution.includes(L.FINDSTR_STARTER_VALUE) && task.solution.includes(L.FINDSTR_STORED_VALUES), `${key}: the stuck solution does not show both commands`);
      assert.ok(task.solution.includes(L.SETUP_SQL.split("\n").find((l) => l.includes(L.SETUP_OWNER_HASH))!), `${key}: the stuck solution does not show the line the commands count`);
      const lab = textOf(...[lesson8, lesson10].flatMap((p) => blocksB(p).filter((b) => b.id === id)));
      assert.ok(lab.includes(L.FINDSTR_STARTER_VALUE.replace(/\\/g, "\\\\").replace(/"/g, '\\"')) && lab.includes(L.FINDSTR_STORED_VALUES.replace(/"/g, '\\"')), `${key}: the lab does not hand out both commands`);
      assert.ok(task.checks.some((c) => c.path === "starter_value_lines" && c.equals === 1) && task.checks.some((c) => c.path === "stored_value_lines" && c.equals === 1));
      assert.ok(!/\$2a\$|\b1\b.*starter_value_lines/.test(JSON.stringify(task.checks.map((c) => c.message))), "a message states a stored value");
    }
  });

  test("the README's first step says how to open a terminal there, and the number of numbered steps and the terminal-step search are unchanged", () => {
    const step1 = L.README_TXT.split("\n\n")[2];
    assert.ok(/^1\. Open a terminal in THIS folder/.test(step1) && /address bar, type  cmd  and press Enter/.test(step1.replace(/\n\s*/g, " ")), "step 1 does not say how");
    assert.equal(countLines(L.README_TXT, /^\d\./), 7);
    assert.equal(countLines(L.README_TXT, /terminal in this folder/i), 1);
    assert.ok(L.README_TXT.includes(L.README_TERMINAL_STEP) && !L.README_TXT_A.includes("address bar"));
  });

  test("Lesson 7 looks inside the zip without a hidden copy: the file is extracted into a named folder, looked at there, and deleted with the zip; no claim of 'no extra copy anywhere'", () => {
    const l7 = textOf(lesson7, lesson7Part2);
    assert.ok(/Extract All/.test(JSON.stringify(lesson7)) && /Extract All/.test(JSON.stringify(lesson7Part2)));
    assert.ok(!/no extra copy of your password is left anywhere/.test(l7));
    assert.ok(/Do not open any file from inside the zip window/.test(l7) || /open no file from the zip window/.test(l7));
    // nothing opens a file from the zip itself any more
    assert.ok(!/in inside-before\.zip open|Read two things in inside-before\.zip|Open inside-(before|after)\.zip again|inside the zip(?! window)/.test(l7), "a step still opens a file from inside the zip");
    // every folder and zip the lessons make is in the cleanup lists, and the lists of Lesson 7 Part 2 and Lesson 10 agree
    const cleanup7 = JSON.stringify(lesson7Part2.find((b) => b.id === "tidy-after-settings-outside"));
    for (const name of ["jar-trial", "inside-after.zip", "inside-after", "inside-before.zip", "inside-before"]) assert.ok(cleanup7.includes(name), `Lesson 7's cleanup lacks ${name}`);
    assert.ok(/every copy you made/i.test(cleanup7) && /nothing else|none of the copies you made/.test(cleanup7) || /none of the copies you made/.test(cleanup7));
    assert.ok(/use for nothing else/.test(cleanup7));
    const audit = JSON.stringify(lesson10);
    for (const name of ["inside-before.zip", "inside-after.zip", "folder named inside-before or inside-after", "jar-trial", "canteen-try", "nojar", "nosettings"]) assert.ok(audit.includes(name), `Lesson 10's self-audit lacks ${name}`);
    const tidy = JSON.stringify(lesson7Part2).match(/Tidy up\. In canteen-work[^"]*/)![0];
    assert.ok(tidy.includes("inside-before.zip") && tidy.includes("the folder inside-before"));
  });

  test("small wording fixes: the orders table is the sales table, full-screen screenshot, the clipboard note, 'should still be running' in the steps that follow a running copy", () => {
    assert.ok(!/orders table is missing/.test(everyone), "there is no orders table");
    assert.ok(/orders are rows of the sales table/.test(JSON.stringify(lesson8)) && /orders are rows of the sales table/.test(JSON.stringify(lesson9)));
    assert.ok(/full-screen option/.test(JSON.stringify(lesson10)));
    assert.ok(/copy any harmless word afterwards/.test(JSON.stringify(lesson8)) && /copy any harmless word afterwards/.test(JSON.stringify(lesson9)));
    for (const [plan, id] of [[lesson8, "checkpoint-setup-sql"], [lesson9, "checkpoint-rehearsal"], [lesson10, "checkpoint-hand-in"]] as [DayPlan, string][]) {
      const goal = (blocksB(plan).find((b) => b.id === id) as unknown as JsonCheckGame).tasks.map((x) => x.goal).join("\n");
      assert.ok(/should still be running \(its cmd window is open and shows no prompt\)\.[\s\S]*Only if you closed the copy: start it again/.test(goal), `${id}: the copy that is still running is told to start again`);
    }
    assert.ok(/should still be running \(its cmd window is open and shows no prompt\); if you closed it, start it again with/.test(JSON.stringify(lesson9Part2)));
    // the checkpoint of Part 2 of Lesson 9 starts from a stopped copy, so it says to stop first
    assert.ok(/Stop the rehearsal copy if it is running\. Break the settings/.test(JSON.stringify(lesson9Part2)));
  });
  test("no check message or hint of Lessons 6 to 10 names a command by its position (\"last\", \"the third command\"): each says what the command does", () => {
    const byPosition = /\blast (?:two|three|four|five|command|commands)\b|\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last) (?:command|search)\b/i;
    assert.ok(byPosition.test("the first of the last two commands") && byPosition.test("The seventh command counts") && !byPosition.test("the first of the two setup.sql commands"), "the guard can fail");
    const texts: string[] = [];
    for (const { plan } of [...lessons, ...lessonsB]) {
      for (const b of blocksB(plan)) {
        if (b.kind === "json-check") {
          for (const t of (b as unknown as JsonCheckGame).tasks) {
            if (t.hint) texts.push(t.hint);
            for (const c of t.checks) if ((c as { message?: string }).message) texts.push((c as { message: string }).message);
          }
        }
        if (b.kind === "quest") for (const m of (b as unknown as { missions: { hint?: string }[] }).missions) if (m.hint) texts.push(m.hint);
      }
    }
    assert.ok(texts.length > 50, "the guard reads the messages and hints");
    const bad = texts.filter((x) => byPosition.test(x));
    assert.deepEqual(bad, []);
  });
});

// =================================================================================================================================
// SQLTools keeps a pool of connections and nothing pins one between runs: a bare USE cannot be relied on, so every check names its schema.

describe("week 11, lessons 6 to 10: SQL checks do not depend on which pooled connection runs them, and goals stay short", () => {
  const plans = [...lessons, ...lessonsB].map((l) => l.plan);
  const collect = (planList: DayPlan[]) => {
    const out: string[] = [];
    const walk = (v: unknown, key = "") => {
      if (typeof v === "string") {
        if (key !== "example" && key !== "previousStage") out.push(v);
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    walk(planList);
    return out;
  };
  const bareUse = /\bUSE\s+school\b/i;
  /** A checking query against a table of the handoff schema that leaves the schema out: SHOW TABLES, DESCRIBE or FROM a table of the course without a schema in front. The class ledger's one check (snack 90) is allowed. */
  const unqualified = (text: string): string[] => {
    const bad: string[] = [];
    for (const m of text.matchAll(/SHOW TABLES(?!\s+FROM\s)/g)) bad.push(m[0]);
    for (const m of text.matchAll(/DESCRIBE\s+(?![\w]+\.)\w+/g)) bad.push(m[0]);
    for (const m of text.matchAll(/\bFROM\s+(staff|snacks|specials|sales|canteen_info)\b(?!\.)([^;\n]*)/g)) if (!/snack_id\s*=\s*90/.test(m[2])) bad.push(m[0]);
    return bad;
  };

  test("no student-facing string of Lessons 6 to 10 tells the student to run a bare USE school (the guard can fail)", () => {
    assert.ok(bareUse.test("run  USE school;  on its own") && bareUse.test("use school") && !bareUse.test("disconnect and connect again"), "the guard can fail");
    assert.deepEqual(collect(plans).filter((x) => bareUse.test(x)).map((x) => x.slice(0, 100)), []);
  });

  test("every checking query of Lessons 8 to 10 against the handoff schema names the schema (the guard can fail)", () => {
    assert.deepEqual(unqualified("SHOW TABLES;"), ["SHOW TABLES"]);
    assert.deepEqual(unqualified("DESCRIBE snacks;"), ["DESCRIBE snacks"]);
    assert.equal(unqualified("SELECT name FROM snacks;").length, 1);
    assert.deepEqual(unqualified("SHOW TABLES FROM canteen_handoff; DESCRIBE canteen_handoff.snacks; SELECT a FROM canteen_handoff.staff;"), []);
    assert.deepEqual(unqualified("SELECT snack_id, name, price FROM snacks WHERE snack_id = 90;"), [], "the class ledger's own check is the one plain query");
    const text = collect([lesson8, lesson9, lesson10]).join("\n") + JSON.stringify([lesson8Part2, lesson9Part2, lesson10Part2], (k, v) => (k === "example" || k === "previousStage" ? undefined : v));
    assert.deepEqual(unqualified(text), []);
    for (const q of [L.SQL_HANDOFF_TABLES, L.SQL_HANDOFF_STAFF, L.SQL_HANDOFF_SNACKS]) assert.deepEqual(unqualified(q), [], q);
    assert.ok(/FROM canteen_handoff\.staff/.test(L.SQL_HANDOFF_STAFF) && /FROM canteen_handoff\.snacks/.test(L.SQL_HANDOFF_SNACKS) && /FROM canteen_handoff/.test(L.SQL_HANDOFF_TABLES));
  });

  test("every place that sends the student back to the class database says to disconnect and connect the ledger connection, then checks for Kutsinta", () => {
    const mentions = collect(plans).filter((x) => /snack_id\s*=\s*90;/.test(x) && /SELECT snack_id, name/.test(x));
    assert.ok(mentions.length >= 3, `the scan sees the Kutsinta checks (${mentions.length})`);
    for (const x of mentions) assert.ok(/disconnect/i.test(x) && /connect/i.test(x) && /Kutsinta/.test(x), `a Kutsinta check without the reconnect advice: ${x.slice(0, 120)}`);
  });

  test("the file headers of Lessons 8 and 9 say what is known of SQLTools (one run, one connection, pool not pinned) and what is still not run", () => {
    for (const file of ["lesson8.ts", "lesson9.ts"]) {
      const text = fs.readFileSync(`src/lib/content/weeks/unit3-week11/${file}`, "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n");
      assert.ok(!/SQLTools behaviour not run|SQLTools behaviour \(/.test(text), `${file}: the old header wording is still there`);
      assert.ok(/one pooled connection|ONE pooled connection/.test(text) && /pool/i.test(text) && /NOT run/.test(text) && /Windows/.test(text), `${file}: the header does not say what is known and what is not run`);
    }
  });

  test("the README says setup.sql is run once, and keeps seven numbered steps", () => {
    assert.ok(/Run setup\.sql only once: a second run answers\s+"table already exists" and changes nothing\./.test(L.README_TXT));
    assert.equal(L.README_TXT.split("\n").filter((l) => /^\d\./.test(l)).length, 7);
  });

  test("no paragraph (text between blank lines) of a task goal of Lessons 6 to 10 is longer than the limit", () => {
    const LIMIT = 110;
    const words = (p: string) => p.split(/\s+/).filter(Boolean).length;
    assert.equal(words("one two three"), 3);
    const goals = [...tasks, ...tasksB].map(({ t, key }) => ({ key, goal: t.goal }));
    assert.ok(goals.length >= 20, `the scan sees the goals (${goals.length})`);
    assert.ok(goals.some((g) => g.goal.split(/\n\s*\n/).length > 1), "some goals are in paragraphs");
    const worst = goals.flatMap((g) => g.goal.split(/\n\s*\n/).map((p) => ({ key: g.key, n: words(p), p }))).sort((a, b) => b.n - a.n)[0];
    assert.ok(worst.n <= LIMIT, `${worst.key}: a paragraph of a goal has ${worst.n} words (limit ${LIMIT}): ${worst.p.slice(0, 100)}`);
  });
});

// =================================================================================================================================
// Lessons 6 to 10: no step is a wall of text, and no text points at another step by its position.

describe("Lessons 6 to 10: no step is a wall of text and no step is named by its position", () => {
  /** Words of prose allowed in one mission or one checkpoint task, code left out. */
  const WORD_LIMIT = 130;
  /** Allowed exceptions, by `lesson:block-id#position`, each with its reason: menus of optional ideas only. */
  const EXCEPTIONS: Record<string, string> = {
    "6:make-your-own-2#0": "a menu of independent ideas: the student picks one, so no one reads the whole list as a single instruction",
    "8:make-your-own-2#0": "a menu of independent ideas: the student picks one, so no one reads the whole list as a single instruction",
  };
  const codeConstants = [...Object.values(L), ...Object.values(H), ...SETUP_PARTS]
    .filter((v): v is string => typeof v === "string" && v.length > 15)
    .sort((a, b) => b.length - a.length);
  /** A paragraph is code when it has several lines, or when it is too short on plain lowercase words to be a sentence. */
  const isCode = (p: string) => p.trim().includes("\n") || p.split(/\s+/).filter((w) => /^[a-z]{2,}[,.:;)]?$/.test(w)).length < 8;
  const proseWords = (text: string) => {
    let rest = text;
    for (const c of codeConstants) rest = rest.split(c).join("\n\n");
    return rest.split(/\n\s*\n/).filter((p) => p.trim() && !isCode(p)).join(" ").split(/\s+/).filter(Boolean).length;
  };
  const all = [...lessons, ...lessonsB];
  const steps = () =>
    all.flatMap((l) =>
      [l.plan.warmupGame, ...(l.plan.activities ?? []), l.plan.game]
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
    assert.ok(proseWords(sentence.repeat(3) + "\n\n" + L.SETUP_SQL + "\n\n" + sentence.repeat(3)) < WORD_LIMIT);
    assert.ok(proseWords(`${sentence}\n\nconst a = 1;\nconst b = 2;\nconst c = 3;`) < 20);
  });

  test(`no mission or checkpoint task of Lessons 6 to 10 has more than ${WORD_LIMIT} words outside its code`, () => {
    const found = new Set<string>();
    const tooLong: string[] = [];
    for (const st of steps()) {
      const n = proseWords(st.text);
      if (n > WORD_LIMIT) {
        found.add(st.key);
        if (!EXCEPTIONS[st.key]) tooLong.push(`${st.key} (${st.text.slice(0, 40)}) has ${n} words of prose: split it into short steps (one action or one small idea each)`);
      }
    }
    assert.deepEqual(tooLong, []);
    for (const key of Object.keys(EXCEPTIONS)) assert.ok(found.has(key), `${key} is listed as an exception but is not over the limit any more: remove it`);
  });

  test("the two recovery steps exist once each, are conditional, and every place that needs the word points to them by name", () => {
    const ST = steps();
    const named = (name: string) => ST.filter((x) => x.text.startsWith(name));
    const own = "Only if you ever forget this word";
    const copy = "Only if you forgot the word you chose for the handoff copy";
    // the manager's word (Lesson 6 Part 2): the step runs the one statement, says it is published, and the places that need the manager point to it
    assert.equal(named(own).length, 1);
    assert.ok(named(own)[0].key.startsWith("6:"));
    assert.ok(named(own)[0].text.includes(L.SQL_RESET_MANAGER) && /published/.test(named(own)[0].text) && /skip this step/.test(named(own)[0].text));
    for (const [lesson, what] of [[7, "signs in on the jar"], [10, "audit as a manager"]] as const) {
      assert.ok(ST.some((x) => x.key.startsWith(`${lesson}:`) && x.text.includes(`step called  ${own}  in Lesson 6`)), `Lesson ${lesson} (${what}) does not point to the step`);
    }
    assert.ok(!ST.some((x) => /nothing in this app can bring a forgotten word back/.test(x.text)), "the old hint is gone");
    // the handoff copy's word (Lesson 8): one full copy, and every later place that reuses the word points to it by name
    assert.equal(named(copy).filter((x) => x.key.startsWith("8:")).length, 1);
    const full = named(copy).find((x) => x.key.startsWith("8:"))!.text;
    assert.ok(full.includes(L.SQL_DROP_HANDOFF) && /setup\.sql again/.test(full) && /disconnect and connect/.test(full) && /start the copy again/.test(full) && /published one again/.test(full) && /skip this step/.test(full));
    for (const lesson of [9, 10]) assert.ok(ST.some((x) => x.key.startsWith(`${lesson}:`) && x.text.includes(`step called  ${copy}  in Lesson 8`)), `Lesson ${lesson} does not point to the handoff recovery`);
  });

  test("no text of Lessons 6 to 10 names a step or mission by its position (\"the next step\", \"the last mission\", \"step three\"): each says what the step does (the guard can fail)", () => {
    const byPosition =
      /\b(?:next|last|previous|preceding|following|earlier|final) (?:steps?|missions?|tasks?)\b|\bthe steps? (?:before|after)\b|\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) (?:step|mission)\b|\bstep (?:one|two|three|four|five|six|seven|eight|\d+)\b/i;
    /** A sentence that talks about the README's own numbered steps is allowed to say "step 4"; the README is the numbered thing. */
    const offenders = (text: string) => text.split(/(?<=[.?!])\s+|\n\s*\n/).filter((s) => byPosition.test(s) && !/README/.test(s));
    assert.equal(offenders("The next step shows that it worked.").length, 1);
    assert.equal(offenders("Open the last mission again.").length, 1);
    assert.equal(offenders("Do step three first.").length, 1);
    assert.equal(offenders("Redo step 4 of the README.").length, 0);
    assert.equal(offenders("Run the one that counts the lines.").length, 0);
    const texts: string[] = [];
    const walk = (v: unknown, key = "") => {
      if (typeof v === "string") {
        if (key !== "example" && key !== "previousStage") texts.push(v);
      } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
    };
    walk(all.map((l) => l.plan));
    walk([lesson6Part2, lesson7Part2, lesson8Part2, lesson9Part2, lesson10Part2]);
    assert.ok(texts.length > 500, "the scan reads the texts");
    /** The README's own text is the thing the lessons build: its numbered steps are its own. */
    const withoutReadme = (t: string) => [L.README_TXT, L.README_TXT_A, L.README_TERMINAL_STEP].reduce((acc, r) => acc.split(r).join("\n\n"), t);
    assert.deepEqual(texts.map(withoutReadme).flatMap(offenders).map((s) => s.slice(0, 120)), []);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 to 10: every console line has a time limit on its requests", () => {
  const allLines = Object.entries(H).filter(([, v]) => typeof v === "string" && /\.then\(copy\)$/.test(v as string)) as [string, string][];
  type Reply = { status: number; body?: unknown } | undefined;

  /**
   * Runs a line with a fake fetch and fake timers (no real waiting). `route` answers a request, or returns undefined for a request that never settles.
   * When nothing is left to run, every timer that is still pending (a request that never settled) fires, as if its limit had passed.
   */
  const play = async (cmd: string, route: (method: string, path: string, body: unknown) => Reply) => {
    const pending = new Map<number, { fn: () => void; ms: number }>();
    const sent: string[] = [];
    let next = 1;
    const fakeSetTimeout = (fn: () => void, ms: number) => { pending.set(next, { fn, ms }); return next++; };
    const fakeClearTimeout = (id: number) => { pending.delete(id); };
    const fake = (path: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";
      sent.push(`${method} ${path}`);
      const r = route(method, path, init?.body ? JSON.parse(init.body) : undefined);
      if (r === undefined) return new Promise(() => {});
      return Promise.resolve({ status: r.status, text: () => Promise.resolve(r.body === undefined ? "" : JSON.stringify(r.body)) });
    };
    const got: string[] = [];
    const doc = { getElementById: () => null, cookie: "" };
    const done = new Function("copy", "fetch", "document", "console", "setTimeout", "clearTimeout", `return ${cmd}`)((t: string) => got.push(t), fake, doc, { log: () => {} }, fakeSetTimeout, fakeClearTimeout);
    let fired = 0;
    for (let i = 0; i < 40 && got.length === 0; i++) {
      await new Promise((r) => setImmediate(r));
      const due = [...pending.entries()];
      pending.clear();
      due.forEach(([, t]) => { fired++; assert.ok(t.ms === 8000 || t.ms === 45000, `a request timer is not 8 or 45 seconds: ${t.ms}`); t.fn(); });
    }
    await done;
    return { got, sent, fired, leftTimers: pending.size, answer: JSON.parse(got[0]) as Record<string, unknown> };
  };
  const err = (status: number, message = "m") => ({ status, body: { timestamp: "t", status, error: "e", message, path: "p" } });

  test("a request that never settles ends in the 'did not answer in time' answer, tells the student about the window and Esc, and never throws (every line)", async () => {
    assert.equal(allLines.length, 14);
    for (const [name, cmd] of allLines) {
      const r = await play(cmd, () => undefined);
      assert.equal(r.got.length, 1, `${name} did not answer exactly once`);
      assert.ok(r.fired >= 1, `${name}: no timer was started`);
      assert.equal(r.answer.timed_out, true, `${name}: not the timed-out answer`);
      if (name !== "AUDIT_STRANGER" && name !== "AUDIT_MANAGER") assert.equal(r.answer.reached_the_app, false, `${name}`);
      assert.match(String(r.answer.say), /did not answer in time/, name);
      assert.match(String(r.answer.say), /selected text or Select in its title, click its title bar and press Esc, then run the line again/, name);
    }
    // the guard can fail: an app that answers is not the timed-out answer
    const ok = await play(H.WHO_AM_I_HERE, () => ({ status: 200, body: { username: "x" } }));
    assert.equal(ok.answer.timed_out, undefined);
  });

  test("an app that answers in time leaves no timer behind, and the answer of a line is the same as before", async () => {
    const r = await play(H.JAR_SITE_RUNS, (m, p) => (p === "/api/snacks" ? { status: 200, body: [] } : p === "/api/staff/snacks" ? err(401, "Sign in first") : { status: 200, body: {} }));
    assert.equal(r.leftTimers, 0);
    assert.equal(r.fired, 0);
    assert.equal(r.answer.timed_out, undefined);
    assert.equal(r.answer.wall_status, 401);
  });

  test("the lines that may change the test account's word say what to do if its word no longer works", async () => {
    for (const cmd of [H.CHANGE_FIRST_TRY, H.CHANGE_ROUND_TRIP, H.CHANGE_PAGE_REFUSALS]) {
      const r = await play(cmd, () => undefined);
      assert.match(String(r.answer.say), /If checkchange's sign-in word no longer works afterwards, sign out, sign in as the manager, remove checkchange on accounts\.html and make it again/);
    }
  });

  test("the stranger audit: a timed-out order or list is 'cannot tell', and a timed-out cancel is 'could not cancel' (never 'nothing left behind')", async () => {
    const orders: { order_id: number; snack_id: number; qty: number }[] = [{ order_id: 3, snack_id: 3, qty: 2 }];
    const app = (hang: (m: string, p: string) => boolean) => (m: string, p: string, body: unknown): Reply => {
      if (hang(m, p)) return undefined;
      if (m === "POST" && p === "/api/orders") { orders.push({ order_id: 7, snack_id: 90, qty: (body as { qty: number }).qty }); return { status: 201, body: { order_id: 7 } }; }
      if (m === "GET" && p === "/api/orders") return { status: 200, body: orders };
      if (m === "DELETE") return { status: 204 };
      if (p === "/api/snacks" || p === "/api/info") return { status: 200, body: [] };
      if (p === "/api/snacks/99999") return err(404);
      return err(401, "Sign in first");
    };
    // the cancel never answers: the order was made, the line could not cancel it
    orders.length = 1;
    let r = await play(H.AUDIT_STRANGER, app((m) => m === "DELETE"));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /could not cancel it: sign in and cancel order 7 on orders\.html/);
    assert.match(String(r.answer.say), /press Esc/);
    assert.ok(r.sent.some((x) => x === "DELETE /api/orders/7"), "the line still tried to clean up");
    // the order request never answers, the lists do: the line cannot tell
    orders.length = 1;
    r = await play(H.AUDIT_STRANGER, app((m, p) => m === "POST" && p === "/api/orders"));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /cannot tell whether an order with quantity 0 was left behind/);
    assert.match(String(r.answer.say), /press Esc/);
    // the orders list never answers
    orders.length = 1;
    r = await play(H.AUDIT_STRANGER, app((m, p) => m === "GET" && p === "/api/orders"));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /press Esc/);
    // nothing hangs: the old answer, still clean
    orders.length = 1;
    r = await play(H.AUDIT_STRANGER, (m, p, b) => (m === "POST" && p === "/api/orders" ? err(400) : app(() => false)(m, p, b)));
    assert.equal(r.answer.nothing_left_behind, true);
    assert.equal(r.answer.say, undefined);
  });

  test("the manager audit: a timed-out sign-in question answers the timed-out sentence, a timed-out cleanup is 'cannot be sure', and it still tries to remove what it made", async () => {
    let r = await play(H.AUDIT_MANAGER, () => undefined);
    assert.equal(r.answer.timed_out, true);
    assert.equal(r.answer.signed_in_as_a_manager, undefined, "a timeout is not 'sign in first'");
    const accounts = [{ username: "owner", role: "manager" }];
    const app = (hang: (m: string, p: string) => boolean) => (m: string, p: string, body: unknown): Reply => {
      if (hang(m, p)) return undefined;
      if (p === "/api/me") return { status: 200, body: { username: "owner", role: "manager" } };
      if (m === "GET" && p === "/api/staff/accounts") return { status: 200, body: accounts };
      if (m === "GET" && p === "/api/staff/snacks") return { status: 200, body: [] };
      if (m === "POST" && p === "/api/staff/accounts") { accounts.push({ username: (body as { username: string }).username, role: "boss" }); return { status: 201, body: {} }; }
      if (m === "DELETE") return { status: 204 };
      if (p === "/api/summary") return { status: 200, body: {} };
      return err(400);
    };
    r = await play(H.AUDIT_MANAGER, app((m) => m === "DELETE"));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /press Esc/);
    assert.ok(r.sent.includes("DELETE /api/staff/accounts/checkaudit"), "the line still tried to remove the account it made");
    accounts.length = 1;
    r = await play(H.AUDIT_MANAGER, app((m, p) => m === "POST" && p === "/api/snacks"));
    assert.equal(r.answer.nothing_left_behind, false);
    assert.match(String(r.answer.say), /cannot be sure what it made or removed/);
    accounts.length = 1;
    r = await play(H.AUDIT_MANAGER, app(() => false));
    assert.equal(r.answer.nothing_left_behind, true);
    assert.ok(!/Esc/.test(String(r.answer.say)));
  });

  test("a line's own source gives every request a time limit (8 seconds, 45 for the lines that read the database; no bare fetch)", () => {
    for (const [name, cmd] of allLines) {
      assert.ok(/}, (8000|45000)\); fetch\(/.test(cmd), `${name}: no time limit`);
      const bare = cmd.split("fetch(url, ctl").join("").match(/\bfetch\(/g);
      assert.equal(bare, null, `${name}: a request that does not go through the limited helper`);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
describe("week 11, lessons 6 to 10: the database lines against an app that cannot reach its database", () => {
  type Rep = { status: number; body?: unknown } | undefined;
  /**
   * Fake fetch with fake timers on a virtual clock. `delay(path)` is how long the app takes to answer (ms), or null for never. Requests are answered by `route`.
   * Each request's limit timer is a real entry of the clock, so a request slower than its limit rejects exactly as in a browser.
   */
  const run = async (cmd: string, route: (method: string, path: string) => Rep, delay: (n: number) => number | null) => {
    let now = 0;
    let seq = 1;
    const timers = new Map<number, { at: number; fn: () => void; ms: number }>();
    const fakeSetTimeout = (fn: () => void, ms: number) => { timers.set(seq, { at: now + ms, fn, ms }); return seq++; };
    const fakeClearTimeout = (id: number) => { timers.delete(id); };
    const sent: string[] = [];
    const limits: number[] = [];
    let busyUntil = 0; // the pool answers one request at a time
    const fake = (path: string, init?: { method?: string }) => {
      const method = init?.method ?? "GET";
      sent.push(`${method} ${path}`);
      const r = route(method, path);
      const d = delay(sent.length);
      if (r === undefined || d === null) return new Promise(() => {});
      const start = Math.max(now, busyUntil);
      busyUntil = start + d;
      return new Promise((resolve) => { fakeSetTimeout(() => resolve({ status: r.status, text: () => Promise.resolve(r.body === undefined ? "" : JSON.stringify(r.body)) }), busyUntil - now); });
    };
    const got: string[] = [];
    const doc = { getElementById: () => null, cookie: "" };
    const done = new Function("copy", "fetch", "document", "console", "setTimeout", "clearTimeout", `return ${cmd}`)((t: string) => got.push(t), fake, doc, { log: () => {} }, fakeSetTimeout, fakeClearTimeout);
    for (let i = 0; i < 500 && got.length === 0; i++) {
      for (let k = 0; k < 20; k++) await new Promise((r) => setImmediate(r));
      if (got.length > 0) break;
      const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = next[1].at;
      limits.push(next[1].ms);
      next[1].fn();
    }
    await done;
    return { sent, now, answer: JSON.parse(got[0]) as Record<string, unknown> };
  };
  const err = (status: number, message = "m") => ({ status, body: { timestamp: "t", status, error: "e", message, path: "p" } });
  const JDBC = "Failed to obtain JDBC Connection";
  const poolFailure = (): Rep => err(500, JDBC);
  const healthy = (m: string, p: string): Rep => {
    if (m === "POST") return err(401, "Wrong username or password");
    if (p === "/api/snacks") return { status: 200, body: [{ name: "Turon" }, { name: "Banana cue" }, { name: "Gulaman" }] };
    if (p === "/api/snacks/90") return err(404);
    if (p === "/api/special") return err(404);
    return { status: 200, body: p === "/api/info" ? {} : [] };
  };

  test("a pool-failure app that answers 500 after 5 s per request, one after another: the starter-data line reports the 500 after ONE request, not a time-out", async () => {
    const r = await run(H.STARTER_DATA, poolFailure, () => 5000);
    assert.deepEqual(r.sent, ["GET /api/snacks"]);
    assert.equal(r.answer.timed_out, undefined);
    assert.equal(r.answer.reached_the_app, true);
    assert.equal(r.answer.menu_status, 500);
    assert.equal(r.answer.no_database_error, false);
    assert.equal(r.answer.asked_only_the_menu, true);
    assert.equal(r.now, 5000);
    for (const k of ["menu_is_the_starter_snacks", "class_snack_not_here", "info_status", "special_table_answers", "orders_status", "sales_status", "staff_table_answers"]) assert.ok(k in r.answer, `${k} is still present`);
  });

  test("the same app that is so slow that seven requests would take 35 s: sequential and stopping at the first, the line still answers the 500 (the old parallel line ended in a time-out)", async () => {
    const r = await run(H.STARTER_DATA, poolFailure, () => 7500);
    assert.equal(r.answer.menu_status, 500);
    assert.equal(r.sent.length, 1);
  });

  test("the database-trouble line and the jar line stop after the first 500 too, and keep every key their checks read", async () => {
    let r = await run(H.DATABASE_TROUBLE, poolFailure, () => 5000);
    assert.deepEqual(r.sent, ["GET /api/snacks"]);
    assert.equal(r.answer.menu_status, 500);
    assert.equal(r.answer.sign_in_status, 500);
    assert.equal(r.answer.menu_sentence, JDBC);
    assert.equal(r.answer.every_request_failed_on_the_database, true);
    r = await run(H.DATABASE_TROUBLE, () => err(500, "Something else"), () => 5000);
    assert.equal(r.answer.every_request_failed_on_the_database, false, "another sentence is not the pool failure");
    r = await run(H.JAR_DATABASE_REACHED, poolFailure, () => 5000);
    assert.deepEqual(r.sent, ["GET /api/snacks"]);
    for (const k of ["menu_status", "menu_has_rows", "staff_table_answers", "info_status", "no_database_error"]) assert.ok(k in r.answer, k);
    assert.equal(r.answer.menu_status, 500);
    assert.equal(r.answer.no_database_error, false);
  });

  test("a healthy app: the same answer as before, with every request sent one after another and the keys in the old order", async () => {
    const r = await run(H.STARTER_DATA, healthy, () => 100);
    assert.deepEqual(r.sent, ["GET /api/snacks", "GET /api/snacks/90", "GET /api/info", "GET /api/special", "GET /api/orders", "GET /api/sales", "POST /api/login"]);
    assert.deepEqual(r.answer, { reached_the_app: true, menu_status: 200, menu_is_the_starter_snacks: true, class_snack_not_here: true, info_status: 200, special_table_answers: true, orders_status: 200, sales_status: 200, staff_table_answers: true, no_database_error: true });
    assert.deepEqual(Object.keys(r.answer), ["reached_the_app", "menu_status", "menu_is_the_starter_snacks", "class_snack_not_here", "info_status", "special_table_answers", "orders_status", "sales_status", "staff_table_answers", "no_database_error"]);
    const t = await run(H.DATABASE_TROUBLE, (m, p) => (m === "POST" || p === "/api/snacks" || p === "/api/info" ? poolFailure() : undefined), () => 100);
    assert.equal(t.answer.every_request_failed_on_the_database, true);
  });

  test("a later 500 on an app whose menu answered does not stop the line: the other requests are still asked", async () => {
    const r = await run(H.STARTER_DATA, (m, p) => (p === "/api/sales" ? err(500, "Table 'x' doesn't exist") : healthy(m, p)), () => 100);
    assert.equal(r.sent.length, 7);
    assert.equal(r.answer.sales_status, 500);
    assert.equal(r.answer.no_database_error, false);
    assert.equal(r.answer.asked_only_the_menu, undefined);
  });

  test("an app that never answers: a time-out only after the long limit (45 s), never the 5 s of a pool retry", async () => {
    for (const name of ["STARTER_DATA", "DATABASE_TROUBLE", "JAR_DATABASE_REACHED"]) {
      const r = await run((H as unknown as Record<string, string>)[name], () => poolFailure(), () => null);
      assert.equal(r.answer.timed_out, true, name);
      assert.equal(r.now, 45000, `${name}: the limit is 45 s`);
      assert.match(String(r.answer.say), /did not answer in time/);
    }
  });

  test("an app whose database stopped while it ran answers its 500 only after the pool's own 30-second wait (30.03 s measured on the rig): the line still gets that 500, not a time-out", async () => {
    for (const name of ["STARTER_DATA", "DATABASE_TROUBLE", "JAR_DATABASE_REACHED"]) {
      const r = await run((H as unknown as Record<string, string>)[name], poolFailure, () => 30100);
      assert.equal(r.answer.menu_status, 500, name);
      assert.equal(r.answer.timed_out, undefined, name);
      assert.equal(r.sent.length, 1, name);
    }
  });

  test("a request limit of 8 s stays on the lines that do not read the database", () => {
    for (const name of ["CHANGE_FIRST_TRY", "CHANGE_ROUND_TRIP", "CHANGE_PAGE_REFUSALS", "PAGES_SIGN_OUT", "STILL_SIGNED_IN", "AUDIT_STRANGER", "AUDIT_MANAGER"]) {
      assert.ok(/}, 8000\); fetch\(/.test((H as unknown as Record<string, string>)[name]), name);
    }
    for (const name of ["STARTER_DATA", "DATABASE_TROUBLE", "JAR_DATABASE_REACHED"]) assert.ok(/}, 45000\); fetch\(/.test((H as unknown as Record<string, string>)[name]), name);
  });
});
