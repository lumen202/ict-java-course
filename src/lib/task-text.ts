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
 * A part that is only comments (a `// ---- pom.xml ----` header) has no target of its own: it goes with
 * the code after it.
 */
type Target = "console" | "sql" | "shell" | "file" | "comment";
function codeTarget(part: string): Target {
  const lines = part.split(/\r?\n/);
  if (lines.every((l) => /^\s*(?:\/\/|--|#|$)/.test(l))) return "comment";
  const first = lines.find((l) => l.trim() !== "" && !/^\s*(?:\/\/|--)/.test(l)) ?? "";
  if (/^\s/.test(first)) return "file"; // indented: a line inside a file (a README's own command)
  // A console line is one line; a `fetch(…)\n  .then(…)` over several lines is a statement inside a .js file.
  const code = lines.filter((l) => l.trim() !== "" && !/^\s*(?:\/\/|--)/.test(l));
  if (code.length === 1 && CONSOLE_START.test(first) && !/^(?:document|console)\./.test(first)) return "console";
  if (SQL_WORDS.test(first)) return "sql";
  if (lines.every((l) => l.trim() === "" || isShellCommand(l.trim()))) return "shell";
  return "file";
}

export function splitTaskText(text: string): Block[] {
  const parts = text
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .filter((p) => p.trim() !== "")
    // Drop leading blank lines only; never touch the first line's own indentation.
    .map((raw) => raw.replace(/^(?:[ \t]*\r?\n)+/, ""));
  const kinds: Block["kind"][] = parts.map((p) => (blockIsCode(p) ? "code" : "prose"));
  const targets: (Target | null)[] = parts.map((p, i) => (kinds[i] === "code" ? codeTarget(p) : null));
  // A comment-only part takes the target of the code right after it (a header names the file below it).
  for (let i = targets.length - 1; i >= 0; i--) {
    if (targets[i] === "comment") targets[i] = targets[i + 1] && targets[i + 1] !== "comment" ? targets[i + 1] : "file";
  }
  const blocks: Block[] = [];
  parts.forEach((part, i) => {
    const prev = blocks[blocks.length - 1];
    if (kinds[i] === "code" && prev?.kind === "code" && targets[i] === targets[i - 1]) prev.text += "\n\n" + part;
    else blocks.push({ kind: kinds[i], text: part });
  });
  if (!blocks.some((b) => b.kind === "code")) return [{ kind: "prose", text }];
  return blocks;
}
