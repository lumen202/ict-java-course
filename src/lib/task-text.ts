// Splits a lesson step's text (sentences and code samples separated by blank
// lines) into blocks so the page can show code in a monospace box. Pure and
// conservative: a block is prose unless it clearly looks like code. A block's
// text is always the exact characters from the input.

export type Block = { kind: "prose" | "code"; text: string };

const CONSOLE_START = /^(?:\(\(\) =>|fetch\(|await |copy\(|document\.|console\.)/;
const SQL_WORDS =
  /^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|USE|SHOW|DESCRIBE|DESC|SET|GRANT|TRUNCATE|FROM|WHERE|JOIN|LEFT|INNER|GROUP|ORDER|VALUES|WITH|EXPLAIN|BEGIN|COMMIT|ROLLBACK|START)\b/;

/** An ordinary sentence: capital letter or emoji first, has spaces, ends with . : ? ! */
function isSentence(line: string): boolean {
  return /^[A-Z\p{Extended_Pictographic}0-9]/u.test(line) && /\s/.test(line) && /[.:?!]$/.test(line);
}

const withoutStrings = (l: string) => l.replace(/"[^"]*"|'[^']*'|`[^`]*`/g, '""');

/**
 * A terminal command a student types into cmd: a lowercase program name (or the Maven wrapper)
 * followed by arguments, ending in no sentence mark. Case-sensitive on purpose: a sentence starts
 * with a capital ("Type this and press Enter:"), a command never does.
 */
const SHELL_COMMAND =
  /^(?:\.\\mvnw(?:\.cmd)?|mvnw(?:\.cmd)?|\.\/mvnw|java|javac|jar|dir|cd|copy|xcopy|robocopy|mkdir|del|rmdir|findstr|tar|mysql|curl|ren|move)(?:\s|$)/;
function isShellCommand(line: string): boolean {
  if (!SHELL_COMMAND.test(line) || /[.?!:]$/.test(line)) return false;
  // `dir shows the files` is a sentence about a command, not one: three plain words in a row outside quotes
  return !/\b[a-z]{2,}\s+[a-z]{2,}\s+[a-z]{2,}\b/.test(withoutStrings(line).replace(/^\S+\s*/, ""));
}

/** Starts like a sentence and runs on in plain words ("A CSS rule looks like:  h1 { ... }") */
function isProseish(line: string): boolean {
  // `fetch() sends the body as text` / `@RequestBody Snack snack reuses the record`: a symbol, then plain words
  if (/^[\w.]+\(\)\s+[a-z]{2,}\s+[a-z]{2,}\s/.test(line)) return true;
  if (/^@\w+\s+\w+\s+[a-z]{2,}\s+[a-z]{2,}\s+[a-z]{2,}\s/.test(line)) return true;
  if (!/^[A-Z\p{Extended_Pictographic}0-9]/u.test(line) || SQL_WORDS.test(line)) return false;
  return /[A-Za-z]{2,}\s+[a-z]{2,}\s+[a-z]{2,}/.test(withoutStrings(line));
}

function lineLooksLikeCode(raw: string): boolean {
  const line = raw.trim();
  if (line === "") return true; // a stray blank-ish line never decides
  if (isSentence(line) || isProseish(line)) return false;
  if (/^[\]})]+[;,]?$/.test(line)) return true; // lone closing bracket
  if (/^(?:\/\/|--|\/\*|\*)/.test(line)) return true; // comment
  if (/^@\w+(?:\(.*\))?$/.test(line)) return true; // annotation
  if (/^<[^>]*>$/.test(line) || /^<\/?[A-Za-z!?][^>]*>.*<\/[A-Za-z][^>]*>$/.test(line)) return true; // tag line
  if (/^[A-Za-z_][\w.-]*=\S/.test(line) || /^[A-Za-z_][\w.-]*=$/.test(line)) return true; // key=value
  if (/[{}]$/.test(line)) return true;
  if (line.endsWith(";")) {
    if (/^[a-z_@]/.test(line) || /^[^A-Za-z]/.test(line)) return true; // package/import/Java/JS
    if (SQL_WORDS.test(line)) return true;
    // Capitalised Java: `Snack s = ...;`, `Foo.bar();`, `List<Snack> x;`
    return /^[A-Z]\w*(?:<[^>]*>)?(?:\[\])?\s+\w+\s*(?:=.*)?;$/.test(line) || /^[A-Z]\w*[.(]/.test(line);
  }
  if (line.endsWith(")")) return /[\w\]]\(|=>/.test(line) || /^\)/.test(line);
  if (line.endsWith(",")) return /[(){}[\]="'<>:]/.test(line) && !/^[A-Z][a-z]+ [a-z]+ /.test(line);
  return false;
}

function blockIsCode(text: string): boolean {
  const lines = text.split(/\r?\n/);
  if (lines.some((l) => /^[ \t]/.test(l))) return true;
  const first = lines[0];
  if (
    CONSOLE_START.test(first) &&
    !/[.:?!]$/.test(lines[lines.length - 1]) &&
    !isProseish(first.trim()) &&
    !/[)\]]\s+[a-z]{2,}\s+[a-z]{2,}\s/.test(withoutStrings(first))
  )
    return true;
  if (SQL_WORDS.test(first) && lines[lines.length - 1].endsWith(";")) return true;
  if (lines.every((l) => isShellCommand(l.trim()))) return true;
  // A lone comment-shaped sentence ("// turns a line into a comment, so ...") is prose.
  if (lines.length === 1 && /^\/\/\s+\S+(?:\s+\S+){5,}[.?!]$/.test(first.trim())) return false;
  return lines.every(lineLooksLikeCode);
}

/**
 * Where a piece of code is pasted. Two code parts in a row share one box (and one Copy) unless they go
 * to different places: a console line, SQL, and a terminal command each run somewhere of their own, so a
 * console line followed by a SELECT gets two boxes. Everything else is "file": the parts of one Java, JS,
 * HTML or README file stay in one box even where a part starts with `document.` or an indented command.
 * A part that is only comments, `package` and `import` lines (a `// ---- pom.xml ----` header, a file's
 * imports) has no target of its own: it goes with the code after it.
 */
type Target = "console" | "sql" | "shell" | "file" | "header";
/** A top-level public Java type: at the start of a line, not indented (a nested `public record` inside a class is indented). */
const PUBLIC_TYPE = /^public\s+(?:(?:abstract|final|sealed)\s+)*(?:class|record|interface|enum)\s/m;
/** A comment line that is a file's title: `// ---- name ----` or `-- ---- name ----` (four or more dashes on both sides). */
const FILE_HEADER = /^\s*(?:\/\/|--)\s*-{4,}\s+\S.*\s-{4,}\s*$/m;
function codeTarget(part: string): Target {
  const lines = part.split(/\r?\n/);
  if (lines.every((l) => /^\s*(?:\/\/|--|#|(?:package|import)\s[^;]*;\s*$|$)/.test(l))) return "header";
  const first = lines.find((l) => l.trim() !== "" && !/^\s*(?:\/\/|--)/.test(l)) ?? "";
  if (/^\s/.test(first)) return "file"; // indented: a line inside a file (a README's own command)
  // A console line is one line; a `fetch(…)\n  .then(…)` over several lines is a statement inside a .js file.
  const code = lines.filter((l) => l.trim() !== "" && !/^\s*(?:\/\/|--)/.test(l));
  if (code.length === 1 && CONSOLE_START.test(first) && !/^(?:document|console)\./.test(first)) return "console";
  if (SQL_WORDS.test(first)) return "sql";
  if (lines.every((l) => l.trim() === "" || isShellCommand(l.trim()))) return "shell";
  return "file";
}

const FENCE = "```";

/** Marks text as one code box, whatever it looks like: a README of plain-English steps, say. */
export function codeBlock(text: string): string {
  if (text.split(/\r?\n/).some((l) => l.trim() === FENCE)) throw new Error("codeBlock: text contains a fence line, which would end the box early");
  return FENCE + "\n" + text + "\n" + FENCE;
}

/** The text cut at its fence lines: `fenced` segments are one code block each, verbatim. */
function splitFences(text: string): { fenced: boolean; text: string }[] {
  const segments: { fenced: boolean; text: string }[] = [];
  let current: string[] = [];
  let inFence = false;
  const close = () => {
    segments.push({ fenced: inFence, text: current.join("\n") });
    current = [];
  };
  for (const line of text.split("\n")) {
    if (line.trim() === FENCE) {
      close();
      inFence = !inFence;
    } else current.push(line);
  }
  close(); // an unclosed fence runs to the end of the string
  return segments;
}

function splitPlain(text: string): Block[] {
  const parts = text
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .filter((p) => p.trim() !== "")
    // Drop leading blank lines only; never touch the first line's own indentation.
    .map((raw) => raw.replace(/^(?:[ \t]*\r?\n)+/, ""));
  const blocks: Block[] = [];
  // Header-only parts (`// ---- StaffInfo.java ----`, `import …;` lines) wait here and go with the code after them.
  let headers: string[] = [];
  let prevTarget: Target | null = null; // target of the part just before, when it was code
  const flushHeaders = () => {
    if (headers.length === 0) return;
    const prev = blocks[blocks.length - 1];
    if (prev?.kind === "code" && prevTarget === "file") prev.text += "\n\n" + headers.join("\n\n");
    else blocks.push({ kind: "code", text: headers.join("\n\n") });
    headers = [];
    prevTarget = "file";
  };
  for (const part of parts) {
    if (!blockIsCode(part)) {
      flushHeaders();
      blocks.push({ kind: "prose", text: part });
      prevTarget = null;
      continue;
    }
    const target = codeTarget(part);
    if (target === "header") {
      headers.push(part);
      continue;
    }
    const prev = blocks[blocks.length - 1];
    // Java allows one public top-level type per file, so a second one starts a second file (and a second Copy).
    const secondJavaType = prev !== undefined && PUBLIC_TYPE.test(part) && PUBLIC_TYPE.test(prev.text);
    // A header that names a file (`// ---- PasswordConfig.java ----`, `-- ---- setup.sql ----`) says a new file starts here.
    const namedFile = headers.some((h) => FILE_HEADER.test(h));
    // Terminal commands are run one at a time, so each is its own box.
    const sameBox = prev?.kind === "code" && prevTarget === target && target !== "shell" && !secondJavaType && !namedFile;
    const joined = [...headers, part].join("\n\n");
    if (sameBox) prev.text += "\n\n" + joined;
    else blocks.push({ kind: "code", text: joined });
    headers = [];
    prevTarget = target;
  }
  flushHeaders();
  if (!blocks.some((b) => b.kind === "code")) return [{ kind: "prose", text }];
  return blocks;
}

/**
 * Splits step text into blocks. A region between two lines that are exactly ``` is one code block,
 * verbatim, never merged with a neighbour; the rest is classified by the blank-line heuristics above.
 */
export function splitTaskText(input: string): Block[] {
  // A CRLF line ending is not part of the line.
  const text = input.replace(/\r(?=\n|$)/g, "");
  if (!text.includes(FENCE)) return splitPlain(text);
  const blocks: Block[] = [];
  for (const seg of splitFences(text)) {
    if (seg.fenced) {
      if (seg.text !== "") blocks.push({ kind: "code", text: seg.text });
    } else if (seg.text.trim() !== "") {
      // The blank lines that sat next to a fence belong to the fence, not to the prose.
      blocks.push(...splitPlain(seg.text.replace(/^(?:[ \t]*\r?\n)+|(?:\r?\n[ \t]*)+$/g, "")));
    }
  }
  return blocks.length > 0 ? blocks : [{ kind: "prose", text }];
}
