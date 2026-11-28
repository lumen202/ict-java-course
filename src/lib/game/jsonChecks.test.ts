import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { firstJsonFailure, parsePasted } from "@/lib/game/jsonChecks";
import type { JsonCheck } from "@/lib/content/types";

// The judge for json-check checkpoints. The JSON fixtures are real answers
// from a Spring Boot 4.1.1 build of the Week 7 controller (2026-10-11).

const SNACKS =
  '[{"snack_id":1,"name":"Banana cue","price":15},{"snack_id":2,"name":"Turon","price":12},{"snack_id":3,"name":"Kwek-kwek","price":20}]';
const NOT_FOUND =
  '{"timestamp":"2026-10-11T13:11:17.309Z","status":404,"error":"Not Found","message":"No snack with id 99","path":"/api/snacks/99"}';

const c = (check: Omit<JsonCheck, "message">): JsonCheck => ({ message: JSON.stringify(check), ...check });
const judge = (text: string, checks: JsonCheck[]) => {
  const parsed = parsePasted(text);
  assert.ok(parsed.ok, "fixture should parse");
  return firstJsonFailure(parsed.value, checks);
};

describe("parsePasted", () => {
  test("accepts Chrome's select-all, which includes the Pretty-print label", () => {
    const parsed = parsePasted(`Pretty-print\n${SNACKS}\n`);
    assert.ok(parsed.ok && Array.isArray(parsed.value) && parsed.value.length === 3);
  });

  test("a console copy that took the typed line and the Promise along uses the printed answer", () => {
    const pasted = `> fetch("/api/snacks/99").then(r => r.text()).then(t => { console.log(t); copy(t); })\n< Promise {<pending>}\n${NOT_FOUND}\n`;
    const parsed = parsePasted(pasted);
    assert.ok(parsed.ok && (parsed.value as { status: number }).status === 404);
  });

  test("a console line with a source link after it still parses; the command alone is named", () => {
    const linked = parsePasted(`${NOT_FOUND}   VM123:1`);
    assert.ok(linked.ok && (linked.value as { status: number }).status === 404);
    const command = parsePasted('fetch("/api/snacks/99").then(r => r.text()).then(t => { console.log(t); return t; }).then(copy)');
    assert.ok(!command.ok && /console line you typed/.test(command.message));
  });

  test("names an empty box, a Whitelabel page, non-JSON and a half copy differently", () => {
    const empty = parsePasted("   ");
    const whitelabel = parsePasted("Whitelabel Error Page\nThere was an unexpected error (type=Not Found, status=404).");
    const text = parsePasted("hello");
    const half = parsePasted('[{"snack_id":1,"name":"Banana cue"');
    assert.ok(!empty.ok && /empty/.test(empty.message));
    assert.ok(!whitelabel.ok && /Whitelabel/.test(whitelabel.message));
    assert.ok(!text.ok && /starts with \[ or \{/.test(text.message));
    assert.ok(!half.ok && /part of the JSON/.test(half.message));
  });
});

describe("firstJsonFailure", () => {
  test("reports the first failing check, in authored order", () => {
    const a = c({ is: "object" });
    const b = c({ min: 99 });
    assert.equal(judge(SNACKS, [a, b]), a);
    assert.equal(judge(SNACKS, [c({ is: "array" }), b]), b);
  });

  test("min and exact count array items, and fail on a non-array", () => {
    assert.equal(judge(SNACKS, [c({ exact: 3 }), c({ min: 2 })]), null);
    const exact = c({ exact: 6 });
    assert.equal(judge(SNACKS, [exact]), exact);
    const onObject = c({ min: 1 });
    assert.equal(judge(NOT_FOUND, [onObject]), onObject);
  });

  test("atLeast accepts a number at or above it and fails on a smaller number, a string or a missing key", () => {
    const five = c({ path: "n", atLeast: 5 });
    assert.equal(judge('{"n":5}', [five]), null);
    assert.equal(judge('{"n":6}', [five]), null);
    assert.equal(judge('{"n":4}', [five]), five);
    assert.equal(judge('{"n":"6"}', [five]), five);
    assert.equal(judge('{"m":6}', [five]), five);
  });

  test("endsWith needs text that ends with it, case-insensitively, so a longer name does not pass", () => {
    const jar = c({ path: "f", endsWith: ".jar" });
    assert.equal(judge('{"f":"canteen-web-0.0.1-SNAPSHOT.jar"}', [jar]), null);
    assert.equal(judge('{"f":"CANTEEN.JAR"}', [jar]), null);
    assert.equal(judge('{"f":"canteen.jar "}', [jar]), null, "a space typed after the name is not part of it");
    assert.equal(judge('{"f":"canteen.jar.original "}', [jar]), jar);
    assert.equal(judge('{"f":"canteen-web-0.0.1-SNAPSHOT.jar.original"}', [jar]), jar);
    assert.equal(judge('{"f":"my.jar.zip"}', [jar]), jar);
    assert.equal(judge('{"f":""}', [jar]), jar);
    assert.equal(judge('{"f":5}', [jar]), jar);
    assert.equal(judge('{"g":"a.jar"}', [jar]), jar);
  });

  test("trim ignores spaces around a pasted text on equals, and only there: the words inside, other types and empty text still fail", () => {
    const plain = c({ path: "m", equals: "org.Launcher" });
    const trimmed = c({ path: "m", equals: "org.Launcher", trim: true });
    assert.equal(judge('{"m":" org.Launcher "}', [plain]), plain, "without trim a space still fails");
    assert.equal(judge('{"m":" org.Launcher\\t"}', [trimmed]), null);
    assert.equal(judge('{"m":"org.Launcher"}', [trimmed]), null);
    assert.equal(judge('{"m":"org. Launcher"}', [trimmed]), trimmed, "a space inside is a different word");
    assert.equal(judge('{"m":"Launcher"}', [trimmed]), trimmed);
    assert.equal(judge('{"m":"   "}', [c({ path: "m", equals: "x", trim: true })])?.path, "m", "blank never equals a word");
    assert.equal(judge('{"n":7}', [c({ path: "n", equals: 7, trim: true })]), null);
    assert.ok(judge('{"n":"7"}', [c({ path: "n", equals: 7, trim: true })]), "a string is still not a number");
  });

  test("sameAs needs two present, non-blank texts that name the same thing (case and surrounding spaces ignored)", () => {
    const tie = c({ path: "a", sameAs: "b" });
    assert.equal(judge('{"a":"x.jar","b":"x.jar"}', [tie]), null);
    assert.equal(judge('{"a":"X.JAR","b":" x.jar "}', [tie]), null);
    assert.equal(judge('{"a":"x.jar","b":"y.jar"}', [tie]), tie);
    assert.equal(judge('{"a":"","b":""}', [tie]), tie, "two blanks are not a match");
    assert.equal(judge('{"a":"x.jar"}', [tie]), tie, "the other path is missing");
    assert.equal(judge('{"a":3,"b":3}', [tie]), tie, "numbers are not names");
  });

  test("notEquals fails on the named value, passes on any other present value, and fails on a missing key", () => {
    const notDefault = c({ path: "port", notEquals: 8080 });
    assert.equal(judge('{"port":8081}', [notDefault]), null);
    assert.equal(judge('{"port":"8080"}', [notDefault]), null, "strict: the text 8080 is not the number 8080");
    assert.equal(judge('{"port":8080}', [notDefault]), notDefault);
    assert.equal(judge('{"other":1}', [notDefault]), notDefault);
  });

  test("paths reach into arrays and objects, and a missing path fails", () => {
    assert.equal(judge(SNACKS, [c({ path: "1.name", equals: "Turon" })]), null);
    assert.equal(judge(NOT_FOUND, [c({ path: "status", equals: 404 })]), null);
    const missing = c({ path: "7.name", is: "string" });
    assert.equal(judge(SNACKS, [missing]), missing);
  });

  test("equals is strict: the number 12 is not the text \"12\"", () => {
    const strict = c({ path: "1.price", equals: 12 });
    assert.equal(judge(SNACKS, [strict]), null);
    assert.equal(judge(SNACKS.replace('"price":12', '"price":"12"'), [strict]), strict);
  });

  test("contains is case-insensitive and needs text", () => {
    assert.equal(judge(NOT_FOUND, [c({ path: "message", contains: "NO SNACK" })]), null);
    const onNumber = c({ path: "status", contains: "404" });
    assert.equal(judge(NOT_FOUND, [onNumber]), onNumber);
  });

  test("keys and types apply to every item — one camelCase row fails it", () => {
    const shape = c({ keys: ["snack_id", "name", "price"], types: { snack_id: "number", price: "number" } });
    assert.equal(judge(SNACKS, [shape]), null);
    assert.equal(judge(SNACKS.replace('"snack_id":2', '"snackId":2'), [shape]), shape);
    const empty = c({ keys: ["snack_id"] });
    assert.equal(judge("[]", [empty]), empty, "an empty list has no rows to show the keys");
  });

  test("some finds one matching item; everyAtMost holds for all", () => {
    assert.equal(judge(SNACKS, [c({ some: { name: "Turon", price: 12 } })]), null);
    const wrongPrice = c({ some: { name: "Turon", price: 15 } });
    assert.equal(judge(SNACKS, [wrongPrice]), wrongPrice);
    const cheap = c({ everyAtMost: { key: "price", max: 12 } });
    assert.equal(judge(SNACKS, [cheap]), cheap);
    assert.equal(judge('[{"price":12},{"price":8}]', [cheap]), null);
  });
});
