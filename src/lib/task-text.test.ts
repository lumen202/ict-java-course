import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { weeks } from "@/lib/content";
import type { DayActivity, DayGame, DayPlan, Practice } from "@/lib/content/types";
import { dayLessons } from "@/lib/lesson-steps";
import { codeBlock, splitTaskText } from "@/lib/task-text";

const kinds = (t: string) => splitTaskText(t).map((b) => b.kind);

describe("splitTaskText", () => {
  test("prose only comes back as one block, unchanged", () => {
    const t = "Open the page.\n\nThen reload it.\n";
    assert.deepEqual(splitTaskText(t), [{ kind: "prose", text: t }]);
  });

  test("prose + Java block with blank lines inside merges into one code block", () => {
    const java = "public record Snack(\n    int id,\n    String name\n) {\n}\n\nclass Helper {\n}";
    const out = splitTaskText(`Open Snack.java and replace the file with this:\n\n${java}\n\nThen restart the app.`);
    assert.deepEqual(out, [
      { kind: "prose", text: "Open Snack.java and replace the file with this:" },
      { kind: "code", text: java },
      { kind: "prose", text: "Then restart the app." },
    ]);
  });

  test("unindented Java lines are code when every line looks like code", () => {
    assert.deepEqual(kinds("Add this:\n\npackage com.school;\nimport java.util.List;\n\n@Entity\n}"), ["prose", "code"]);
  });

  test("tab-indented XML is code", () => {
    const xml = "<dependency>\n\t<artifactId>x</artifactId>\n</dependency>";
    assert.deepEqual(splitTaskText(`Add this to pom.xml:\n\n${xml}`)[1], { kind: "code", text: xml });
  });

  test("a very long console one-liner is code", () => {
    const line = "(() => { const t = [1,2,3].map((x) => x * 2).join(','); copy(t); return t; })()".repeat(5);
    assert.deepEqual(splitTaskText(`Paste this into the console.\n\n${line}`)[1], { kind: "code", text: line });
  });

  test("sentences that mention code stay prose", () => {
    assert.deepEqual(kinds("Call fetch( with the address, then read the answer."), ["prose"]);
    assert.deepEqual(kinds("Open Snack.java in the editor.\n\nOpen Snack.java and look at the fields:"), ["prose"]);
    assert.deepEqual(kinds("Use fetch(url) to load it?\n\nRun SELECT * FROM snacks and read it."), ["prose"]);
  });

  test("a numbered instruction ending in a colon stays prose", () => {
    assert.deepEqual(kinds("1. Open the file and add this line:\n\nx"), ["prose"]);
    assert.deepEqual(kinds("2. Type the following:\n\nSELECT * FROM snacks;"), ["prose", "code"]);
  });

  test("a terminal command on its own line is code; a sentence about one stays prose", () => {
    for (const cmd of [
      "dir pom.xml",
      ".\\mvnw.cmd clean package",
      "java -jar target\\canteen-web-0.0.1-SNAPSHOT.jar",
      'findstr /B /C:"spring.datasource.password" application.properties | findstr /V /C:"YOUR_MYSQL_PASSWORD" | find /c /v ""',
      "dir /b\nfindstr /C:\"YOUR_MYSQL\" application.properties",
    ]) {
      const out = splitTaskText(`Type this and press Enter:\n\n${cmd}\n\nWrite what it prints.`);
      assert.deepEqual(out.map((b) => b.kind), ["prose", "code", "prose"], cmd);
      assert.equal(out[1].text, cmd);
    }
    for (const sentence of ["dir shows the files in the folder you are in", "java runs the jar you built", "cd changes the folder."]) {
      assert.deepEqual(splitTaskText(`Read this:\n\n${sentence}`).map((b) => b.kind), ["prose"], sentence);
    }
  });

  test("code that is pasted in different places gets one box each, so one Copy never carries two tools' code", () => {
    const fetchLine = 'fetch("/api/orders/7", { method: "PUT" }).then(r => r.text()).then(console.log)';
    const select = "SELECT sale_id, qty FROM sales WHERE sale_id = 7;";
    const java = "import java.util.List;\n\npublic class SaleRepository {\n}";
    const props = "spring.datasource.url=jdbc:mysql://localhost:3306/canteen";
    const shell = ".\\mvnw.cmd clean package\njava -jar target\\app.jar"; // one part: stays one box
    const boxes = (...parts: string[]) => splitTaskText(`Do this:\n\n${parts.join("\n\n")}`).filter((b) => b.kind === "code").map((b) => b.text);
    assert.deepEqual(boxes(fetchLine, select), [fetchLine, select]);
    assert.deepEqual(boxes("DELETE FROM sales WHERE qty = 19;", java), ["DELETE FROM sales WHERE qty = 19;", java]);
    assert.deepEqual(boxes(java, fetchLine), [java, fetchLine]);
    assert.deepEqual(boxes(props, shell), [props, shell]);
  });

  test("the parts of one file stay in one box, and a comment header goes with the code below it", () => {
    const js = 'const rows = document.getElementById("rows");\n\nfetch("/api/sales")\n  .then(r => r.json())\n  .then(show);\n\ndocument.getElementById("f").addEventListener("submit", save);\n\nloadAll();';
    const boxes = (t: string) => splitTaskText(`Replace the file with this:\n\n${t}`).filter((b) => b.kind === "code").map((b) => b.text);
    assert.deepEqual(boxes(js), [js]);
    const header = "// ---- PasswordConfig.java ----";
    const cls = "@Configuration\npublic class PasswordConfig {\n}";
    const pom = "<dependency>\n\t<groupId>org.example</groupId>\n</dependency>";
    assert.deepEqual(boxes(`${pom}\n\n${header}\n\n${cls}`), [pom, `${header}\n\n${cls}`], "a header naming a file starts that file's own box");
    assert.deepEqual(boxes(`SELECT 1;\n\n${header}\n\n${cls}`), ["SELECT 1;", `${header}\n\n${cls}`]);
  });

  test("a fenced region is one code block, verbatim, whatever is inside", () => {
    const readme = "My Canteen\n\n1. Open a terminal in this folder.\n\n2. Type the command below.\n   java -jar app.jar  \n\n\n3. Open the page.";
    const out = splitTaskText("Do this:\n\n" + codeBlock(readme) + "\n\nThen save.");
    assert.deepEqual(out, [
      { kind: "prose", text: "Do this:" },
      { kind: "code", text: readme },
      { kind: "prose", text: "Then save." },
    ]);
  });

  test("a fenced block keeps its edge whitespace", () => {
    const code = "  indented first\n\nlast  \n";
    assert.deepEqual(splitTaskText(codeBlock(code)), [{ kind: "code", text: code }]);
  });

  test("two fences in a row stay two boxes, and a fence never merges with unfenced code", () => {
    const a = "SELECT 1;";
    const b = "SELECT 2;";
    assert.deepEqual(splitTaskText(codeBlock(a) + "\n\n" + codeBlock(b)).map((x) => x.text), [a, b]);
    assert.deepEqual(splitTaskText(codeBlock(a) + "\n\n" + b).map((x) => x.text), [a, b]);
    assert.deepEqual(splitTaskText(a + "\n\n" + codeBlock(b)).map((x) => x.text), [a, b]);
  });

  test("an unclosed fence runs to the end of the text", () => {
    assert.deepEqual(splitTaskText("Do this:\n\n```\nline one\n\nline two"), [
      { kind: "prose", text: "Do this:" },
      { kind: "code", text: "line one\n\nline two" },
    ]);
  });

  test("terminal commands each get their own box; lines of one command part stay together", () => {
    const boxes = (t: string) => splitTaskText(`Run these one at a time:\n\n${t}`).filter((b) => b.kind === "code").map((b) => b.text);
    assert.deepEqual(boxes("dir /b\n\n.\\mvnw.cmd clean package\n\njava -jar app.jar"), ["dir /b", ".\\mvnw.cmd clean package", "java -jar app.jar"]);
    assert.deepEqual(boxes("dir /b\ndir target"), ["dir /b\ndir target"]);
  });

  test("a file-name header moves with the class below it when a second public type starts a new box", () => {
    const a = "// ---- StaffAccount.java ----";
    const ca = "public record StaffAccount(String u) {\n}";
    const b = "// ---- StaffInfo.java ----";
    const cb = "public record StaffInfo(String u) {\n}";
    const out = splitTaskText(`Make both files:\n\n${a}\n\n${ca}\n\n${b}\n\n${cb}`);
    assert.deepEqual(out.filter((x) => x.kind === "code").map((x) => x.text), [`${a}\n\n${ca}`, `${b}\n\n${cb}`]);
  });

  test("imports go with their class: header, then imports, then class; and imports with no header", () => {
    const A = "// ---- A.java ----\n\npublic class A {\n}";
    const B = "// ---- B.java ----\n\nimport java.util.List;\n\npublic class B {\n}";
    const code = (t: string) => splitTaskText(t).filter((x) => x.kind === "code").map((x) => x.text);
    assert.deepEqual(code(`Compare:\n\n${A}\n\n${B}`), [A, B]);
    const C = "import java.util.List;\n\npublic class C {\n}";
    assert.deepEqual(code(`Compare:\n\n${A}\n\n${C}`), [A, C]);
    // one file, header then package then imports then class, stays one box
    const one = "// ---- A.java ----\n\npackage x;\n\nimport java.util.List;\n\npublic class A {\n}";
    assert.deepEqual(code(`Make:\n\n${one}`), [one]);
  });

  test("a CRLF line ending is not part of the line", () => {
    const out = splitTaskText("Do this:\r\n\r\nint x = 1;\r\nint y = 2;\r\n\r\nint z = 3;");
    assert.deepEqual(out, [
      { kind: "prose", text: "Do this:" },
      { kind: "code", text: "int x = 1;\nint y = 2;\n\nint z = 3;" },
    ]);
  });

  test("codeBlock refuses text that holds a fence line", () => {
    assert.throws(() => codeBlock("a\n```\nb"), /fence/);
    assert.throws(() => codeBlock("a\n  ```  \nb"), /fence/);
    assert.doesNotThrow(() => codeBlock("a ``` b"));
  });

  test("a header that names a file starts a new box, even after code of the same kind", () => {
    const pom = "// ---- pom.xml ----\n\n<dependency>\n\t<groupId>org.example</groupId>\n</dependency>";
    const cfg = "// ---- PasswordConfig.java ----\n\n@Configuration\npublic class PasswordConfig {\n}";
    const sql = "-- ---- setup.sql ----\n\nCREATE TABLE t (id INT);";
    const check = "-- ---- run this after it ----\n\nSHOW TABLES;";
    const boxes = (t: string) => splitTaskText(`Compare:\n\n${t}`).filter((b) => b.kind === "code").map((b) => b.text);
    assert.deepEqual(boxes(`${pom}\n\n${cfg}`), [pom, cfg]);
    assert.deepEqual(boxes(`${sql}\n\n${check}`), [sql, check]);
    // an ordinary comment is not a file's title, and keeps its code in one box
    const js = 'const a = document.getElementById("a");\n\n// and below it:\n\nconst b = 2;';
    assert.deepEqual(boxes(js), [js]);
  });

  test("code text keeps tabs, spaces and quotes exactly", () => {
    const code = "if (x) {\n\treturn \"a  b\";\n  }\n\n\n\n\tlast('q')";
    const out = splitTaskText(`Do it:\n\n${code}`);
    assert.equal(out.length, 2);
    assert.equal(out[1].text, "if (x) {\n\treturn \"a  b\";\n  }\n\n\tlast('q')");
    assert.ok(out[1].text.includes("\t"), "tab survives");
  });
});

// ---- corpus -------------------------------------------------------------

const isGame = (x: DayActivity | DayGame): x is DayGame => "kind" in x;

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

const normalise = (s: string) =>
  s.replace(/\r\n/g, "\n").replace(/\n(?:[ \t]*\n)+/g, "\n\n").replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, "");

describe("splitTaskText over every week's step text", () => {
  for (const w of weeks) {
    w.video.days.forEach((d, i) => {
      test(`${w.slug} day ${i + 1}: nothing lost or reordered`, () => {
        for (const text of dayTexts(d)) {
          const blocks = splitTaskText(text);
          // Fence lines are never shown, and a fenced block keeps its own blank lines: compare without whitespace there.
          const fenced = text.includes("```");
          const flat = (s: string) => (fenced ? s.replace(/^[ \t]*```[ \t]*$/gm, "").replace(/\s+/g, "") : s);
          assert.equal(
            flat(blocks.map((b) => b.text).join("\n\n").replace(/\r\n/g, "\n")),
            flat(normalise(text)),
            `lost or reordered: ${text.slice(0, 80)}`,
          );
        }
      });
    });
  }
});
