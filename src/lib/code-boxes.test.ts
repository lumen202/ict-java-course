import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { weeks } from "@/lib/content";
import type { DayActivity, DayGame, DayPlan, Practice } from "@/lib/content/types";
import { dayLessons } from "@/lib/lesson-steps";
import { codeBlock, splitTaskText } from "@/lib/task-text";

// Every fenced region in the course must reach the page as exactly one code block, verbatim. Quest `code`
// goes through codeBlock() in Quest.tsx; it is checked on its own below (gameTexts does not collect it).

const isGame = (x: DayActivity | DayGame): x is DayGame => "kind" in x;

/** Every quest mission's `code`, from every game in a day. */
function questCodes(day: DayPlan): string[] {
  const games: DayGame[] = dayLessons(day).flatMap((l) => [
    ...(l.warmupGame ? [l.warmupGame] : []),
    ...(l.activities ?? []).filter(isGame),
    ...(l.game ? [l.game] : []),
  ]);
  return games.flatMap((g) => (g.kind === "quest" ? g.missions.flatMap((m) => (m.code ? [m.code] : [])) : []));
}

function gameTexts(g: DayGame): string[] {
  switch (g.kind) {
    case "quest":
      return g.missions.flatMap((m) => [m.task, ...(m.hint ? [m.hint] : [])]);
    case "workbench-sim":
      return g.steps.flatMap((s) => [s.task, ...(s.hint ? [s.hint] : [])]);
    case "json-check":
      return g.tasks.map((t) => t.goal);
    case "upload":
      return g.steps;
    default:
      return [];
  }
}
const activityTexts = (a: DayActivity | DayGame) => (isGame(a) ? gameTexts(a) : a.steps);
const practiceTexts = (p: Practice | undefined) => (p === undefined ? [] : typeof p === "string" ? [p] : p.steps);

function dayTexts(day: DayPlan): string[] {
  return dayLessons(day).flatMap((l) => [
    ...(l.warmupGame ? gameTexts(l.warmupGame) : []),
    ...(l.warmup ? l.warmup.steps : []),
    ...l.videos.flatMap((v) => practiceTexts(v.practice)),
    ...(l.activities ?? []).flatMap(activityTexts),
    ...(l.game ? gameTexts(l.game) : []),
    ...practiceTexts(l.practice),
  ]);
}

/** The text of every closed ``` region, as the splitter should return it. */
function fencedRegions(text: string): string[] {
  const out: string[] = [];
  let cur: string[] | null = null;
  for (const line of text.split("\n")) {
    if (line.trim() === "```") {
      if (cur) out.push(cur.join("\n"));
      cur = cur ? null : [];
    } else cur?.push(line);
  }
  if (cur) out.push(cur.join("\n"));
  return out.filter((r) => r !== "");
}

describe("fenced code blocks", () => {
  test("a multi-paragraph plain-English README fenced as code is exactly one code block", () => {
    const readme = "Canteen web app\n\n1. Open a terminal in this folder.\n\n2. Type this and press Enter.\n   java -jar canteen.jar\n\n3. Open the page in your browser.";
    assert.deepEqual(splitTaskText("Do this:\n\n" + codeBlock(readme) + "\n\nThen save."), [
      { kind: "prose", text: "Do this:" },
      { kind: "code", text: readme },
      { kind: "prose", text: "Then save." },
    ]);
  });

  test("every quest mission's code is exactly one code block, equal to the code", () => {
    let seen = 0;
    for (const w of weeks)
      for (const d of w.video.days)
        for (const code of questCodes(d)) {
          seen++;
          assert.deepEqual(splitTaskText(codeBlock(code)), [{ kind: "code", text: code }], code.slice(0, 80));
        }
    assert.ok(seen > 0, "no quest mission has code: the collector is broken");
  });

  test("every course string has an even number of fence lines", () => {
    for (const w of weeks)
      for (const d of w.video.days)
        for (const text of dayTexts(d)) {
          const fences = text.split("\n").filter((l) => l.trim() === "```").length;
          assert.equal(fences % 2, 0, `odd fences in: ${text.slice(0, 80)}`);
        }
  });

  for (const w of weeks) {
    w.video.days.forEach((d, i) => {
      test(`${w.slug} day ${i + 1}: every fenced block survives whole as one code block`, () => {
        for (const text of dayTexts(d)) {
          const regions = fencedRegions(text);
          if (regions.length === 0) continue;
          const codes = splitTaskText(text).filter((b) => b.kind === "code").map((b) => b.text);
          for (const r of regions) {
            assert.equal(codes.filter((c) => c === r).length >= 1, true, `fenced block lost or merged: ${r.slice(0, 80)}`);
          }
          assert.equal(splitTaskText(text).some((b) => b.text.includes("```")), false, "a fence line is shown");
        }
      });
    });
  }
});
