// Content model for course weeks.
// Every week page is rendered entirely from a `Week` object — no page-specific
// JSX per week. To add a week, create a file in `weeks/` and register it in
// `index.ts`. See docs/agent/codebase-map/course-content.md.

export type ReadingItem = {
  label: string;
  url: string;
  /** Why/how to use this resource, shown under the link. */
  note?: string;
};

export type SelfCheckItem = {
  question: string;
  /** Hidden until the student clicks "Show answer". */
  answer: string;
};

/**
 * A practice instruction. A plain string for a one-line task; the object form
 * when the task is a sequence — steps render as a numbered do-this-then-this
 * list, which students follow far more reliably than a paragraph.
 */
export type Practice =
  | string
  | {
      /** Optional framing line shown above the steps. */
      intro?: string;
      /** The steps, in order. Each one action, imperative. */
      steps: string[];
      /** Optional muted aside under the steps — fallback plan, outlook, encouragement. */
      note?: string;
    };

export type VideoAssignment = {
  title: string;
  /** YouTube video ID (the `v=` param) — rendered as an in-page player. */
  youtubeId: string;
  /** Duration as shown on YouTube, e.g. "10:30" — lets students plan. */
  length: string;
  /**
   * What to do straight after *this* video, shown directly beneath it. Watching
   * two videos then doing one lump of practice loses the first one — pair each
   * video with the thing it enables.
   */
  practice?: Practice;
};

export type DayActivity = {
  /**
   * Stable slug for this activity's turn-in box (lowercase/dashes). Never
   * change it once students have submitted — it keys their saved work.
   */
  id: string;
  /**
   * Optional challenge step: shown with a "Challenge — optional" badge and a
   * skip affordance, and never blocks the day's progression. This is the
   * unbounded ceiling for fast finishers — the gate is mastery, not time.
   */
  optional?: boolean;
  /** Shown as the card heading — lead with an emoji, e.g. "🎮 Level 1: …". */
  title: string;
  /**
   * Rendered as a numbered list — one concrete action per step. Activities are
   * solo, hands-on tasks written in plain language: no "ask a classmate" steps
   * and no game-flavored prose ("level", "boss", points) — the playable game
   * lives in `DayPlan.game`, not in activity text.
   */
  steps: string[];
  /** Optional why-this-matters / encouragement line under the steps. */
  tip?: string;
  /**
   * What to paste into this activity's own turn-in box. Every activity should
   * have one — turning in each block's output is what keeps the day active
   * instead of read-through.
   */
  submit?: string;
};

export type GameQuestion = {
  prompt: string;
  /** Optional SQL snippet, rendered monospace under the prompt. */
  code?: string;
  choices: string[];
  /** Index into `choices`. */
  answer: number;
  /** Shown after answering — teach the why, especially on a wrong pick. */
  explain: string;
};

/**
 * A playable boss-battle quiz: the student answers questions to knock the
 * boss's HP down before running out of hearts. Wrong answers send the question
 * back into the queue, so every concept is answered correctly by the end —
 * retrieval practice dressed as an RPG. Rendered by `components/BossBattle.tsx`.
 */
export type BossBattleGame = {
  kind: "boss-battle";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  boss: { name: string; emoji: string };
  questions: GameQuestion[];
};

export type RowHuntRound = {
  /** The query, in words: "Find everyone whose favorite subject is Math." */
  question: string;
  /** Row indexes (into `rows`) that answer it. */
  matches: number[];
  /** The same query as real SQL, revealed after the round. */
  sql?: string;
  explain?: string;
};

/**
 * "You are the database": a table appears on screen and each round asks a
 * query in plain words — the student answers by clicking the matching rows,
 * then sees the same query as real SQL. Teaches scanning/WHERE/AND/OR by
 * doing, before the syntax exists. Rendered by `components/RowHunt.tsx`.
 */
export type RowHuntGame = {
  kind: "row-hunt";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /** Display name of the table, e.g. "friends". */
  tableName: string;
  columns: string[];
  rows: string[][];
  rounds: RowHuntRound[];
};

export type QuestMission = {
  /** What to actually do, in one or two short sentences of plain language. */
  task: string;
  /** Optional SQL to run, shown monospace under the task. */
  code?: string;
  /**
   * Multiple-choice check that clears the mission — wrong picks stay on
   * screen for retry, so it can't be skipped without engaging.
   */
  check?: { question: string; choices: string[]; answer: number; explain: string };
  /**
   * If set instead of `check`, the mission clears by typing/pasting into a
   * box (label = this text). What's entered is included in the turn-in.
   */
  input?: string;
  /**
   * A nudge for a student who is stuck — where to look, what the thing looks
   * like on screen, or the first step, never the answer itself. On a `check`
   * it appears after the first wrong pick; on a do-it mission (no check) the
   * student opens it with a "Stuck?" button, since the page can't see their
   * machine to know they're stuck. Required from Unit 2 on
   * (`content-integrity.test.ts`).
   */
  hint?: string;
};

/**
 * A quest: real work (in Workbench, in a file) broken into missions shown ONE
 * at a time, each cleared by a quick check or a paste — built for students who
 * drown in long instruction lists. Rendered by `components/Quest.tsx`.
 */
export type QuestGame = {
  kind: "quest";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /**
   * Render on the page instead of behind a door in the full-screen modal.
   *
   * Set it for quests whose work happens on the student's OWN MACHINE — the
   * real labs. A modal takes the browser window over and locks page scroll,
   * which is right for a game demanding full attention and wrong for
   * instructions you need visible beside an editor while you type. The mission
   * flow is identical either way; only the container changes.
   *
   * Opt-in, so every quest authored before this existed keeps its door.
   */
  inline?: boolean;
  missions: QuestMission[];
};

export type TypingRound = {
  /** What to accomplish, in words: "List every database on the server." */
  prompt: string;
  /**
   * The SQL with blanks: text inside {curly braces} is what the student must
   * type. "CREATE {DATABASE} school;" renders with one typing box; a template
   * that is one big blank ("{SHOW DATABASES;}") means type it all from
   * memory. Matching is case-insensitive and whitespace-tolerant.
   */
  template: string;
  /** Shown after the round is typed correctly. */
  explain?: string;
};

/**
 * A typing game: fill in the blanks of real SQL, escalating to whole commands
 * from memory. Muscle memory for syntax — the thing watching a video can't
 * give. Rendered by `components/TypingGame.tsx`.
 */
export type TypingGame = {
  kind: "typing";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /**
   * Judge the typed text case-sensitively. Set it for **Java** rounds and
   * leave it off for SQL: matching is meant to accept whatever the language
   * would accept, and `preparedstatement` is a compile error where
   * `select` is not.
   *
   * ⚠️ `{` and `}` are the blank markers in `template`, so a Java template can
   * never contain a block brace — write the round as a single statement or as
   * a block *header* (`while (rs.next())`, `try (…)`) with no trailing `{`.
   * A stray brace silently becomes part of a blank rather than failing loudly;
   * `content-integrity.test.ts` catches it.
   */
  caseSensitive?: boolean;
  rounds: TypingRound[];
};

/**
 * One mission inside the Workbench simulator. Each step draws a scene (what
 * the fake Workbench shows) and names the one hotspot that clears it.
 */
export type WorkbenchSimStep = {
  /** What to do, in words: "Click the refresh icon next to SCHEMAS." */
  task: string;
  /**
   * Hotspot that clears the step: "run-all" | "run-cursor" |
   * "schemas-refresh" | "output-panel" | "result-grid" | "editor" |
   * `schema:<name>` (an item in the SCHEMAS panel).
   */
  target: string;
  /** Extra nudge shown after two wrong clicks. */
  hint?: string;
  /** Shown after the correct click — teach what the thing is for. */
  explain: string;
  /** SQL shown in the editor during this step (author a cursor marker inline if needed). */
  editor?: string;
  /** Items in the SCHEMAS panel. Defaults to ["sys"]. */
  schemas?: string[];
  /** Lines in the Output panel: green (ok) or red circles, like Workbench. */
  output?: { ok: boolean; text: string }[];
  /** Rows in the result grid, when a SELECT "ran". */
  result?: { columns: string[]; rows: string[][] };
};

/**
 * A clickable mock of MySQL Workbench: missions like "click the bolt that
 * runs only the statement under the cursor", cleared by clicking the right
 * part of the window. Builds tool familiarity before (or without) the real
 * install — wrong clicks explain what was clicked instead. Rendered by
 * `components/WorkbenchSim.tsx`.
 */
export type WorkbenchSimGame = {
  kind: "workbench-sim";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  steps: WorkbenchSimStep[];
};

export type ConsoleTask = {
  /** The goal in words: "Show every student in grade 9." */
  goal: string;
  /**
   * A canonical statement that does the job. The student's run is judged by
   * its EFFECT — the result it returns and/or what it changed — never by its
   * spelling, so any statement with the same outcome clears the task. If this
   * statement produces an ERROR, the task is cleared by hitting the same
   * error — that's how "break it on purpose" labs work here.
   */
  solution: string;
  /** Extra nudge shown after two runs that didn't clear the task. */
  hint?: string;
  /** Shown when the task clears. */
  explain?: string;
  /**
   * Commit-before-run prediction (PRIMM): the run button stays disabled until
   * the student answers this multiple-choice question about what the statement
   * will do. Turns a 30-second run into a reasoning step — use it on tasks
   * where the outcome is surprising (0 rows, an error, a NULL).
   */
  predict?: { question: string; choices: string[]; answer: number; explain?: string };
};

/** A table pre-existing in the console's starting state. */
export type ConsoleTableSetup = {
  name: string;
  /**
   * type: "INT" | "VARCHAR(n)" | "DATE" — same syntax the student types.
   * `pk` marks the PRIMARY KEY column; `autoInc` additionally makes it
   * AUTO_INCREMENT (allowed on the pk column only — the engine's counter
   * starts just past the largest seeded value).
   */
  columns: { name: string; type: string; pk?: boolean; autoInc?: boolean }[];
  /** null seeds a SQL NULL — used to stage "add the key, hit 1138" labs. */
  rows: (string | null)[][];
};

/**
 * An in-page mini DB Fiddle: a tiny MySQL engine (`lib/minisql.ts`) runs
 * whatever the student types — CREATE/DROP/SHOW DATABASE, USE, CREATE/DROP
 * TABLE, DESCRIBE, INSERT (with or without a column list), SELECT with
 * WHERE/AND/OR/NOT/ORDER BY, ALTER TABLE (ADD COLUMN, ADD PRIMARY KEY,
 * AUTO_INCREMENT = n), UPDATE and DELETE (both behind Workbench's emulated
 * safe-update mode), PRIMARY KEY / AUTO_INCREMENT — and
 * answers with a result grid or a real MySQL-style error (unknown column,
 * syntax error near X, column count mismatch…). Tasks are checked by
 * comparing effects against `solution`, so every correct spelling wins and
 * expected-error labs work. Rendered by `components/SqlConsole.tsx`.
 */
export type SqlConsoleGame = {
  kind: "sql-console";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /** Starting state. Omit for a completely empty server. */
  setup?: {
    /** Databases (and their tables) that already exist. */
    databases?: { name: string; tables?: ConsoleTableSetup[] }[];
    /** Database pre-selected as if `USE` had been run. */
    use?: string;
    /** Workbench-style safe update mode. Defaults to true. */
    safeUpdates?: boolean;
  };
  tasks: ConsoleTask[];
};

export type OrderRound = {
  /** What the assembled lines accomplish, in words. */
  prompt: string;
  /** The lines in CORRECT order — they're shown shuffled. */
  lines: string[];
  /**
   * Wrong lines shuffled in with the real ones — they must be left OUT of the
   * build. Picking one explains why it's wrong. Use for challenge rounds:
   * distractors raise the thinking load without raising the reading load.
   */
  distractors?: string[];
  /** Shown after the round is assembled correctly. */
  explain?: string;
};

/**
 * An arrange-the-lines game: shuffled SQL statements (or the lines of one
 * statement) are clicked into the right order. Teaches sequence and structure
 * — file order, clause order — which typing games can't. Rendered by
 * `components/OrderGame.tsx`.
 */
export type OrderGame = {
  kind: "order";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  rounds: OrderRound[];
};

export type AnswerSheetItem = {
  /** The question, exactly as the student should answer it. */
  question: string;
  /** Optional helper line under the question ("this one may need two queries…"). */
  note?: string;
};

/**
 * An in-site answer sheet: questions shown one at a time, each answered by
 * filling the same set of labeled boxes (e.g. prediction → the SQL run → the
 * real answer). Replaces "make a .txt answer sheet" busywork — everything is
 * typed here and lands in the turn-in as one document. Rendered by
 * `components/AnswerSheet.tsx`.
 */
export type AnswerSheetGame = {
  kind: "answer-sheet";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /** Labels of the boxes every question gets, in order. Keep to 2–3. */
  fields: string[];
  items: AnswerSheetItem[];
};

/**
 * Hand in a file from the student's own machine — the one step that can't be
 * done inside this page, and that's the point. Everything else here is played
 * in the browser, which proves they understood the idea but not that they ever
 * built the thing on a real server. A `mysqldump` export carries artifacts the
 * student didn't write (server version banner, charset declarations, dump
 * timestamp) and, more importantly, *their own data* — the table they designed
 * and the rows they chose — which is what makes it awkward to fabricate.
 *
 * Ask for something session-specific in `proves`, never a generic schema: a
 * request an AI could satisfy without ever seeing the student's database
 * defeats the whole step. Rendered by `components/UploadTurnIn.tsx`.
 */
export type UploadTask = {
  kind: "upload";
  /** Stable slug — keys the turn-in and the storage path. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /** How to produce the file, in order — e.g. the Workbench export click-path. */
  steps: string[];
  /**
   * What the file has to contain that only this student's database has. Shown
   * prominently, because it's the difference between proof and decoration.
   */
  proves: string;
  /**
   * Escape hatch text for a student whose export genuinely won't run (broken
   * install, DB Fiddle, no mysqldump). They upload a screenshot instead — see
   * `docs/agent/bugs/BUG-008-...`: a step that can only be cleared by
   * succeeding traps whoever can't.
   */
  screenshotFallback?: string;
};

/**
 * One thing the student's page must contain for a task to clear. Checked
 * against the page the browser actually built from their HTML — so it judges
 * the RESULT (is there an <h1>? does the table have 7 rows?) the way the SQL
 * console judges effect, and any correct spelling passes.
 */
export type HtmlCheck = {
  /**
   * CSS selector, e.g. "h1", "table tr", "a[href]", "form input[type=number]".
   * Every check has a `selector` or a `log`, never both.
   */
  selector?: string;
  /**
   * Instead of a selector: some line the page's script printed with
   * console.log (or warn/error) must contain this text (case-insensitive).
   * Only meaningful in a game with a `script` editor.
   */
  log?: string;
  /**
   * Instead of a selector or a log: the student's script AS TYPED must not
   * contain this text (case-sensitive, comments included) — for leftover code
   * whose output the checker can't tell apart from the new code's, like a
   * typed price list that happens to hold the API's prices. Script games only.
   */
  scriptNot?: string;
  /**
   * Run this check against the student's HTML AS THEY WROTE IT (parsed with no
   * script run), not the page after their script changed it — to tell "the
   * script wrote this" from "it was typed into the HTML". Script games only;
   * structure and text only (`css`/`cssNot` mean nothing on an unrendered page).
   */
  source?: boolean;
  /** At least this many matches. Defaults to 1. */
  min?: number;
  /** Exactly this many matches — use when "too many" is the mistake. `exact: 0` means "none may exist". */
  exact?: number;
  /** Some match's visible text must contain this (case-insensitive). */
  text?: string;
  /**
   * Some match's visible text must NOT contain this (case-insensitive) — for a
   * mistake that leaves tell-tale text behind, like a literal "${" when a
   * template literal was written in quotes instead of backticks.
   */
  textNot?: string;
  /** Some match must carry this attribute — with this value, if `value` is set. */
  attr?: { name: string; value?: string };
  /**
   * Some match's COMPUTED style must equal this — `{ property: "color", value: "red" }`.
   * The value is normalized by the browser first, so "red", "#f00" and
   * "rgb(255, 0, 0)" all compare equal.
   */
  css?: { property: string; value: string };
  /**
   * Some match's computed style must NOT equal this — "the student changed it
   * from the browser's default", e.g. `{ property: "margin-top", value: "8px" }`
   * on body. Normalized the same way as `css`.
   */
  cssNot?: { property: string; value: string };
  /** Shown when this check fails: what's missing, in words. The first failing one is the feedback. */
  message: string;
};

/**
 * Something the checker does to the page before it checks — the way a user
 * would: type into a box, pick from a drop-down, click a button. Lets a
 * checkpoint judge what the page's SCRIPT does in response, not just what the
 * HTML says. Only meaningful in a game with a `script` editor; the steps are
 * listed to the student under the goal, so nothing the checker does is a
 * surprise.
 */
export type SandboxAction =
  | { action: "click"; target: string }
  /** Sets the box's value, then fires `input` and `change`, like typing. */
  | { action: "type"; target: string; value: string }
  /** Picks the <option> with this value in a <select>, then fires `input` and `change`. */
  | { action: "choose"; target: string; value: string }
  /**
   * Presses the form's submit button, whichever kind it is — <button>,
   * <button type="submit"> or <input type="submit">, all of which Week 5
   * accepted. `target` is the FORM. Clicking it the way a person would also
   * runs a click listener on the button, before the browser's validation.
   */
  | { action: "submit"; target: string };

/** One order in the canteen API fake, shaped like the real app's `Order` record. */
export type CanteenSeedOrder = { order_id: number; snack_id: number; name: string; qty: number; total: number };

export type HtmlSandboxTask = {
  /** What to add or change, in words. */
  goal: string;
  /**
   * Done to a freshly loaded page, in order, before `checks` run (script games
   * only). A target the page doesn't have fails the task with a message that
   * names it.
   */
  actions?: SandboxAction[];
  /**
   * Orders the canteen API fake already holds when this task's page loads, as
   * if customers had ordered before — for pages that LIST orders (Week 7 Day 5's
   * orders board), which have nothing to show on a fresh fake. Needs the game's
   * `api: "canteen"`; each `total` must equal the fake's price × qty (an
   * integrity rule checks it), and new orders are numbered after these. The
   * seed applies on every load for this task — the checker's run AND ▶ Run — so
   * say it in the goal ("the checker starts with 3 orders already placed").
   */
  apiOrders?: CanteenSeedOrder[];
  /**
   * Pretend the student's app is switched off: every fetch("/api/…") rejects
   * with "Failed to fetch", as one does in a real browser when nothing listens
   * on the port. Lets a task prove a page's `.catch` shows something, which a
   * fake that always answers never could. Needs `api: "canteen"`. Say it in the goal.
   */
  apiDown?: boolean;
  /** All must pass. Order them so the first failure is the most useful thing to hear. */
  checks: HtmlCheck[];
  /** Shown after two checks that didn't pass. */
  hint?: string;
  /**
   * The stuck exit (BUG-015): after four misses the student may reveal this
   * snippet — to TYPE, never auto-inserted, so clearing still goes through
   * their own editor and the same checks.
   */
  solution: string;
  /** Shown when the task clears. */
  explain?: string;
};

/**
 * An in-page HTML editor with a live preview: the student edits ONE page
 * across all tasks (like a real file), sees it render beside the code, and
 * each task clears when the page contains what it asks for. The web-week
 * counterpart of `sql-console` — the one part of a web course a browser can
 * genuinely run and check. Rendered by `components/HtmlSandbox.tsx`.
 *
 * Without `script`, nothing the student writes ever executes (the preview is a
 * script-less sandbox), so it judges HTML and CSS only. With `script`, a third
 * editor holds the page's JavaScript file and the page runs in an
 * isolated sandbox — see `lib/game/sandboxPage.ts`.
 */
export type HtmlSandboxGame = {
  kind: "html-sandbox";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  /** What the editor holds when the game starts. */
  starter: string;
  /** The file the student pastes — labels the editor and the turn-in. Defaults to "index.html". */
  fileName?: string;
  /**
   * Set (even to "") to add a second editor, style.css. Its rules are applied
   * to the preview, because a srcdoc preview can't fetch a linked file — see
   * HtmlSandbox. The student's own <link> tag is still what `checks` see.
   */
  stylesheet?: string;
  /**
   * Set (even to "") to add a JavaScript editor and let the page run. The
   * script is loaded where the student's own <script src="…"> tag for
   * `scriptFile` sits, with that tag's attributes (defer and all) — so a page
   * with no such tag runs none of it, exactly as on their machine. The preview
   * then re-renders on ▶ Run instead of on every keystroke, and shows the
   * console under it.
   */
  script?: string;
  /** The JavaScript file the student pastes. Defaults to "script.js". */
  scriptFile?: string;
  /**
   * Files the page's script can `fetch()` by relative name — e.g.
   * { "rows.json": "…" } — standing in for the files beside the page in
   * static/. Each gets its own editor, starting from this text, so the
   * student pastes their own file. Anything else fetches as a 404 with the
   * JSON body Spring Boot sends a fetch (Accept: *\/*), as it would from
   * their app at 8080 — so `response.json()` succeeds and the code fails one
   * step later, exactly as it does there.
   */
  files?: Record<string, string>;
  /**
   * Answer the page's fetch("/api/…") calls like the student's own Week 7 app:
   * status codes and error bodies as observed from a real Spring Boot build
   * (lib/game/canteenApi.ts). Only meaningful with `script`.
   */
  api?: "canteen";
  tasks: HtmlSandboxTask[];
};

/**
 * One thing the JSON a student pasted must satisfy. Each check names at most
 * one condition; the first failing check's `message` is the feedback.
 *
 * `path` picks a value out of the JSON before the check runs: "" (or omitted)
 * is the whole thing, "0" the first item of an array, "message" a key,
 * "0.price" a key of the first item. A path that leads nowhere fails the check.
 */
export type JsonCheck = {
  path?: string;
  /** The value is an array / an object / a number / a string. */
  is?: "array" | "object" | "number" | "string";
  /** For an array: at least / exactly this many items. */
  min?: number;
  exact?: number;
  /** The value equals this (numbers and strings compared strictly: 12 is not "12"). */
  equals?: number | string | boolean;
  /** With `equals` on text: spaces and tabs around the pasted value are ignored (only the two ends: the words inside must still match exactly). Off by default, so no other check is looser. */
  trim?: boolean;
  /** The value is text equal (case-insensitive) to the text at this other path of the same answer: two things the student read in two places that must name the same file. */
  sameAs?: string;
  /** The value is a number that is at least this (for a count that may be larger when the student added something of their own). */
  atLeast?: number;
  /** The value is text containing this (case-insensitive). */
  contains?: string;
  /** The value is text ending with this (case-insensitive, spaces at the two ends ignored): a file name whose end must be right, which a `contains` would also pass for a longer name. */
  endsWith?: string;
  /** The value is present and is not this (numbers and strings compared strictly), for a value that must differ from a known wrong one. */
  notEquals?: number | string | boolean;
  /** Every item of the array (or the object itself) has all these keys. */
  keys?: string[];
  /** Every item of the array (or the object itself) has these keys holding these types. */
  types?: Record<string, "number" | "string" | "boolean">;
  /** Some item of the array has all these key/values. */
  some?: Record<string, number | string | boolean>;
  /** Every item of the array has a number at `key` that is at most `max`. */
  everyAtMost?: { key: string; max: number };
  message: string;
};

export type JsonCheckTask = {
  /** What to do, in words — usually which address to open. */
  goal: string;
  /** The address the student opens, shown monospace, e.g. "localhost:8080/api/snacks". */
  url?: string;
  /**
   * A line to run in the browser's console instead of opening an address —
   * for answers a browser tab can't show as JSON (errors, POSTs). Shown as its
   * own block under the goal. End it with `copy(t)` so the console puts the
   * answer on the clipboard: copying from the console by hand easily takes
   * the typed line and "Promise {<pending>}" along.
   */
  command?: string;
  checks: JsonCheck[];
  /** Shown after two misses. */
  hint?: string;
  /**
   * The stuck exit (BUG-015): after four misses the student may reveal this —
   * the JAVA to fix, never JSON to paste, because pasting the right JSON
   * proves nothing about their app.
   */
  solution: string;
  /**
   * What a correct app really returns for this task, captured from a real
   * Spring Boot build. Never shown to students: an integrity test runs every
   * task's checks against it, so a task nobody could clear fails `npm test`.
   */
  example: string;
  /**
   * What the PREVIOUS stage's real app answered to this same task's address or
   * console line — captured from a real build, like `example`, never shown to
   * students. An integrity test asserts the checks REJECT it, so a checkpoint
   * can't be cleared by last stage's code (Week 8's reviews found checkpoints
   * that the stage before already passed, which proved nothing). Leave it off
   * only for a task that is meant to keep passing (a "still works" regression)
   * and say so where the week's test lists such tasks.
   */
  previousStage?: string;
  /** Shown when the task clears. */
  explain?: string;
};

/**
 * The API weeks' checkpoint: the student opens an address of their own running
 * app (or runs a fetch in the console), copies the JSON it answered with, and
 * pastes it here; each task clears when that JSON has the right shape and
 * values — "your snacks have no price". The JSON counterpart of
 * `html-sandbox`; their Java can't run in this site, but what it answers can be
 * judged. Judge in `lib/game/jsonChecks.ts`, rendered by `components/JsonCheck.tsx`.
 */
export type JsonCheckGame = {
  kind: "json-check";
  /** Stable slug — keys the auto-saved result. Never change once live. */
  id: string;
  title: string;
  intro: string;
  tasks: JsonCheckTask[];
};

/**
 * A playable mini-game. Results auto-save as turn-ins under the game's id.
 * `optional` marks a challenge-tier step: badged, skippable, and never a gate —
 * fast finishers self-serve instead of asking the teacher what's next.
 */
export type DayGame = (
  | BossBattleGame
  | RowHuntGame
  | QuestGame
  | TypingGame
  | WorkbenchSimGame
  | SqlConsoleGame
  | OrderGame
  | AnswerSheetGame
  | UploadTask
  | HtmlSandboxGame
  | JsonCheckGame
) & { optional?: boolean };

/**
 * One lesson: the unit a student works through in about three hours. A
 * `DayPlan` is the first lesson plus, optionally, a second one — the class day
 * is six hours and the teacher releases one Day per class day, so a Day that
 * holds two lessons fills it. Its fields mean exactly what they mean on
 * `DayPlan`.
 */
export type LessonPlan = {
  /**
   * The number the lesson is called in its copy (Week 10 numbers its ten lessons across the week, so Day 3 holds Lesson 5 and Lesson 6).
   * When a Day has two lessons the timeline titles use it ("Lesson 6 · …", "Finish lesson 5"); without it they say "Second lesson" and
   * "Finish the first lesson".
   */
  number?: number;
  /** One line: what this lesson accomplishes. */
  focus: string;
  /**
   * Opening playable game before any video — gets the lesson's core idea into
   * their hands before the watching starts. Prefer this over a text warmup.
   */
  warmupGame?: DayGame;
  /** Opening text activity — use only when a playable warm-up doesn't fit. */
  warmup?: DayActivity;
  /** Keep total video time short — beginners need room to type along. */
  videos: VideoAssignment[];
  /**
   * Hands-on blocks after the videos — what stretches a short video block
   * into a full lesson. Prefer `DayGame`s (quests, row-hunts, battles): one
   * mission at a time beats a wall of steps, especially for weaker readers.
   * Plain `DayActivity` cards are the fallback for short, simple tasks.
   */
  activities?: (DayActivity | DayGame)[];
  /** The lesson's boss battle, rendered after the activities. */
  game?: DayGame;
  /**
   * The lesson's closing task, shown after everything else in the lesson. On a
   * no-video lesson this is the whole lesson.
   */
  practice: Practice;
};

export type DayPlan = LessonPlan & {
  /** "Day 1", "Day 2", … */
  day: string;
  /**
   * An optional second lesson in the same Day. Its steps follow the first
   * lesson's in the timeline (see `lib/lesson-steps.ts`); the Day still has
   * ONE turn-in box at the very end, and every activity/game id must be unique
   * across both lessons because they key the turn-in boxes.
   */
  secondLesson?: LessonPlan;
};

export type Activity = {
  title: string;
  /** One sentence: what the student will have produced when done. */
  goal: string;
  steps: string[];
  /**
   * The part that can't be copied from the tutorial — every activity must
   * have one. Keeps "typed along with the video" from passing as done.
   */
  twist: string;
  deliverables: string[];
};

export type Week = {
  /** URL segment, e.g. "unit1-week1". Never change after students have the link. */
  slug: string;
  unit: string;
  title: string;
  summary: string;
  objectives: string[];
  /**
   * Video track — a paced, day-by-day plan through a playlist. Students with
   * no foundation need small daily portions, not one long video: keep each
   * day's video time short (~10–20 min) and pair it with concrete practice.
   */
  video: {
    /** Playlist name, e.g. the YouTube playlist title. */
    title: string;
    /** Link to the full playlist (escape hatch / watch ahead). */
    playlistUrl: string;
    /** How to watch actively — applies to every day. */
    watchNotes: string[];
    days: DayPlan[];
  };
  /** Reading track — text alternative covering the same material. */
  reading: ReadingItem[];
  activity: Activity;
  selfCheck: SelfCheckItem[];
  status: "available" | "coming-soon";
  /**
   * Open this week for review while it is still the class's CURRENT week: all
   * its days visible and no step gate, exactly like a week the class has moved
   * past. For the gap between finishing a week and releasing the next one
   * (teacher, 2026-09-27, Week 4). Never opens a week the class hasn't reached.
   * Redundant — and safe to remove — once the class moves on.
   */
  openForReview?: boolean;
};
