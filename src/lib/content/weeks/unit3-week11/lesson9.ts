// unit3-week11 · Lesson 9 — the rehearsal: follow ONLY your own README in a fresh folder, against a fresh schema, on another port, while the class copy keeps
// working; fix the README wherever it failed you.
// NOT run: Windows console behaviour (the classic console's text selection pausing a window's output so that the first Ctrl+C only copies the selection; the
// title-bar click, Esc and Ctrl+C advice, and the order stop / replace the locked jar / start again, follow from documented Windows behaviour, not from a run).
//
// Starts from stage L8P2 (the folder with the README as first written, README_TXT_A); Part 1 ends at L9 (README_TXT, the terminal step added). L9A is the folder
// followed literally with README_TXT_A. Part 2 is an error clinic of handoffs (lesson9-part2.ts). Observed on a real build (Spring Boot 4.1.1, Java 17.0.18,
// MySQL 8.0 in Docker, headless Chrome, macOS; Windows, SQLTools, the real mouse, VS Code's new-terminal folder and the label of Chrome's cookie list entry (with or without the port) NOT run or checked), 2026-11-21:
//  - the README followed literally in a fresh folder, a schema made only by setup.sql and the class copy running beside it: Java 17.0.18, setup.sql without an error,
//    placeholders replaced, "Started CanteenWebApplication", owner and the published setup word sign in (200) with the cookie CANTEEN_HANDOFF, the password
//    change answers 204, the setup word then answers 401; the class copy kept working and refused the setup word (401);
//  - README_TXT_A has no "open a terminal in THIS folder" step: java -jar run from another folder says "Error: Unable to access jarfile canteen-web-0.0.1-SNAPSHOT.jar"
//    (the jar is not there), and run with the jar's full path from a folder without the settings file it says "APPLICATION FAILED TO START" / "Failed to configure a
//    DataSource: 'url' attribute is not specified and no embedded datasource could be configured." / "Reason: Failed to determine a suitable driver class";
//  - with both copies signed in, Chrome holds the cookies CANTEEN_HANDOFF and JSESSIONID and both /api/me answer 200; with the template's cookie-name line removed
//    (L8D) the handoff copy and the class copy both use JSESSIONID and, after signing in on the handoff copy, GET /api/me on the class copy answers 401 and its pages
//    send the person to login.html;
//  - SQLTools (known from reading its source, the tool itself NOT run on Windows): one selection of several statements is one call on one pooled connection, so the USE of
//    setup.sql applies to the rest of that run; nothing pins a connection between runs, so a later run may or may not be inside canteen_handoff: the checks after the drop and
//    after setup.sql name canteen_handoff themselves, and the way back to the class database is to disconnect and connect the ledger connection again;
//  - the lines: WHO_AM_I_HERE on the class copy signed in is signed_in true and this_is_the_class_copy true.
// No video: no short, true video of a README rehearsal was found (see the log).

import type { DayPlan } from "../../types";
import { lesson9Part2 } from "./lesson9-part2";
import { EXH2, PREVH2 } from "./captured-handoff";
import { STARTER_DATA, WHO_AM_I_HERE } from "./handoff-commands";
import { mc, mission, paste, bq } from "../unit3-week10/helpers";
import { codeBlock } from "@/lib/task-text";
import {
  FINDSTR_README_JAR,
  FINDSTR_README_STEPS,
  FINDSTR_README_TERMINAL,
  HANDOFF_PROPERTIES,
  JAR_RUN_HERE_COMMAND,
  MVNW_RUN_COMMAND,
  README_TERMINAL_STEP,
  README_TXT,
  SETUP_SQL,
  SQL_DROP_HANDOFF,
  SQL_HANDOFF_TABLES,
} from "./login-snippets";

/** What a student sees when the README task fails: the finished README and the three commands that count. */
const README_SOLUTION = [
  "# ---- README.txt after the rehearsal; step 1 now says where the terminal must be ----",
  README_TXT,
  "# ---- run these in a terminal opened in the folder; each prints the lines it finds ----",
  [FINDSTR_README_STEPS, FINDSTR_README_TERMINAL, FINDSTR_README_JAR].join("\n"),
  "# ---- the port is not read from a file: it is the number after localhost: in the address bar of the rehearsal copy's page, for example localhost:PORT/login.html ----",
].join("\n\n");

const REHEARSAL_SOLUTION = [
  "-- ---- start from nothing (only this schema) ----",
  SQL_DROP_HANDOFF,
  "-- ---- step 2 of the README: run the whole of setup.sql in SQLTools, then check the tables ----",
  SETUP_SQL,
  SQL_HANDOFF_TABLES,
  "# ---- in the rehearsal folder, after step 3 of the README; open the terminal in that folder ----",
  JAR_RUN_HERE_COMMAND,
  "# ---- README.txt ----",
  README_TXT,
].join("\n\n");

/** What a 500 from the rehearsal copy means (the same diagnosis as Lesson 8 gives for its copy). */
const REHEARSAL_500 =
  "A 500 here means the copy cannot reach its database. Read the red text in the copy's window: Access denied means the user or password in this folder's settings file is wrong; Unknown database means setup.sql was not run; Connection refused or Communications link failure means MySQL is not running or the port in the address is wrong. Stop the copy (click its window's title bar, press Ctrl+C, and press Esc then Ctrl+C again if the prompt does not come back), fix the settings file, and start it again.";

const COOKIE_SOLUTION = [
  "# ---- the template (placeholders stay); its last line gives the copy its own cookie name; keep it, with no spaces around the = ----",
  HANDOFF_PROPERTIES,
  "# ---- in F12 \u2192 Application \u2192 Cookies, the entry that starts with http://localhost (it may end with a port): one row per cookie; the Name column holds the names, and the Size column of the JSESSIONID row is the number you write ----",
].join("\n\n");

export const lesson9: DayPlan = {
  day: "Day 5",
  focus: "The rehearsal: follow only your own README in a fresh folder, find where it fails you, and fix it",
  warmupGame: {
    kind: "quest",
    id: "warmup-stranger",
    title: "🔎 Warm-up: the best tester of a README",
    intro: "You wrote a README for someone who was not in your class. The only way to know it works is to be that someone.",
    missions: [
      mission(
        "Who is the best person to find what is missing from your README: you, who wrote it, or someone who has only the folder?",
        "Everything you know is invisible to you: you cannot see what you forgot to write.",
        mc(
          "Who finds the missing step?",
          "Someone who has only the folder and the README: they stop exactly where the README stops",
          ["You, because you know the app best", "Nobody: a README cannot be tested"],
          "In this lesson you become that person. You do exactly what the file says and nothing else.",
        ),
      ),
      mission(
        "While you rehearse, your class copy keeps running. Two copies of the canteen are on one computer. What must differ between them, so that they do not clash and so that the rehearsal proves something?",
        "Think about what two programs cannot share, and what two databases and two logins need.",
        mc(
          "What must be different?",
          "The port, the schema, and the session cookie name",
          ["Only the jar's name", "Nothing: Java separates them"],
          "The template of the last lesson set all three. The same port or cookie name makes the copies clash; a different schema is what makes the rehearsal prove something.",
        ),
      ),
      mission(
        "You find a mistake in your README while following it. What do you do?",
        "The README is the thing you are testing, not you.",
        mc(
          "What is the right move?",
          "Write down what the README said, what you did and what happened, then fix the README, not just your own memory",
          ["Fix it in your head and carry on", "Delete the step"],
          "If the README is wrong and only you know it, it is still wrong for the next person.",
        ),
      ),
    ],
  },
  videos: [],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: be the other person",
      intro:
        "You will follow README.txt in a new folder, on a database that does not exist yet, and write down every place it did not work. This lesson's steps do not help you with the README: when it fails, you write it down, then you fix the file. Your class copy stays on port 8080 and keeps working.",
      missions: [
        mission(
          "Get ready. Stop the copy in canteen-try if it is still running (click its window's title bar, press Ctrl+C, and wait until the prompt comes back; the step in Lesson 8 that starts the copy in canteen-try shows how), then close that window with its X: Windows will not delete a folder while a window is still open in it (it says  Folder In Use). Then delete the folder canteen-try (in canteen-work) for good: select it and press Shift+Delete, then confirm. If it went to the Recycle Bin instead, open the bin and delete only that item there. It holds your real MySQL password.",
          "If the window will not stop, close it with its X: closing it ends the copy.",
        ),
        mission(
          "Check your class copy. Make sure your class copy runs on localhost:8080 (start it the way you have since Lesson 7: the Run button, or the command below in a terminal opened in your project folder; never the jar, which does not see new edits):\n\n" + MVNW_RUN_COMMAND + "\n\nMake sure you are signed in on it (forgot your word? see the step called  Only if you ever forget this word  in Lesson 6): open localhost:8080/staff.html and read the bar.",
          "If localhost:8080 does not answer, start your class copy as usual. It must be running for the whole lesson.",
          mc(
            "Why delete canteen-try now?",
            "It holds your real MySQL password in a file outside your project: nothing should keep it longer than needed",
            ["It is too big", "Java cannot run two folders"],
            "A real password lives in as few places as possible.",
          ),
        ),
        mission(
          "Start from nothing. In SQLTools run this on its own, in queries.sql and never in setup.sql (a setup.sql that drops its own schema would wipe the database it builds). It throws away the handoff schema only, so the rehearsal begins like the other person's computer, with no database at all:\n\n" +
            SQL_DROP_HANDOFF +
            "\n\nNever write another name in that line: your class schema holds your real ledger.",
          "If it says the schema does not exist, nothing was there: that is fine.",
          mc(
            "Why drop the schema before the rehearsal?",
            "So that the database is made only by setup.sql, exactly as on the other computer",
            ["MySQL needs the room", "To delete the jar"],
            "A rehearsal on a database that already had the tables would not prove that setup.sql works.",
          ),
        ),
        mission(
          "Go back to your class database. If a SQLTools connection was inside the handoff schema, it now has no schema selected, and an everyday query on it would fail with  No database selected.  To be sure your ledger connection is on the class database, disconnect and connect it again in the SQLTools side bar. Then, in queries.sql, run this and check that it shows Kutsinta, the snack that only your class ledger has:\n\nSELECT snack_id, name FROM snacks WHERE snack_id = 90;\n\nIf it does not, disconnect and connect again and repeat the run.",
          "The query reads whichever schema the connection is in: Kutsinta tells you it is the class one.",
        ),
        mission(
          "A fresh folder. In canteen-work make a new folder named rehearsal. Copy the files of canteen-handoff into it (the jar, application.properties, setup.sql and README.txt), and nothing else. Never work inside canteen-handoff itself: the rehearsal puts your real MySQL password into application.properties, and canteen-handoff must stay clean.",
          "The rehearsal folder is the other person's folder. Do not look anything up in your project or in these lessons: follow only the README. Using the VS Code terminal and queries.sql as tools is fine.",
          mc(
            "Why copy the folder instead of using canteen-handoff?",
            "Following the README means putting a real password into application.properties, and that must happen in a copy, not in the folder you hand over",
            ["The jar cannot run twice from one folder", "It is faster"],
            "canteen-handoff stays exactly as you would send it.",
          ),
        ),
        mission(
          "Open README.txt from the rehearsal folder and a terminal for its commands. Leave the terminal that runs your class copy alone. For the commands of the README open a NEW terminal in VS Code (Terminal → New Terminal) and type them there: it starts in your project folder, not in the rehearsal folder. A reader who was never told where to open a terminal might be in the wrong folder too. Do not open cmd from the rehearsal folder's address bar for this first try: the README does not say to.",
          "The rehearsal folder is the other person's folder. Do not look anything up in your project or in these lessons: follow only the README. Using the VS Code terminal and queries.sql as tools is fine.",
        ),
        mission(
          "Do what the README says, step by step, as written. If a step fails, do not fix it with what you know from the lessons. Write down: the step, what you did, what happened. When step 3 of the README asks for your MySQL password, type it into the file; if you paste it, copy any harmless word afterwards, so the password is not the newest thing on the clipboard. For the setup.sql step of the README, use SQLTools as in Lesson 8: the README's mysql command is for a reader without SQLTools. When you reach the java -jar line, write what the terminal says.",
          "Step 2 of the README means SQLTools: open setup.sql from the rehearsal folder, select all of it first and run it. Then look at the tables: in queries.sql run this on its own:\n\n" + SQL_HANDOFF_TABLES + "\n\nAfter setup.sql your ledger connection may show either schema, so before your everyday queries disconnect and connect it again in the SQLTools side bar, and check that this shows Kutsinta:\n\nSELECT snack_id, name FROM snacks WHERE snack_id = 90;\n\nStep 3 of the README means your own MySQL user and password in the copy's application.properties, only in the rehearsal folder.",
          mc(
            "What does the terminal say at the java -jar line, and why?",
            "It cannot access the jar file: the terminal was not in the folder with the jar, and the README never said where to open one",
            ["Java 17 is missing", "MySQL refused the password"],
            "That is a real mistake of the first draft. A person who has never used a terminal does not know to open it in the folder.",
          ),
        ),
        mission(
          "Fix the README. Open README.txt in canteen-handoff (the clean folder) and replace step 1 of the README with this text (copy it with its Copy button and paste it), so that the step says where the terminal must be:\n\n" +
            codeBlock(README_TERMINAL_STEP) +
            "\n\nThen copy the fixed README.txt into the rehearsal folder, replacing the old one. If your jar has another name than the one in this text, write your jar's name there, as you did in step 4 of the README.",
          "Only step 1 of the README changes. Keep the numbers of the other steps as they are.",
          mc(
            "Where should the fix go first?",
            "Into README.txt of canteen-handoff, the file you hand over: a fix only in the rehearsal copy is lost",
            ["Only into the rehearsal copy", "Into your notes"],
            "Fix the source, then copy it. The README is the thing you are handing over.",
          ),
        ),
        mission(
          "Run it again, from the step of the fixed README that failed. Do not start the README from its top: step 2 made the database, and running setup.sql again would only answer that a table already exists. Redo step 1 of the README (open a terminal in the rehearsal folder: in File Explorer open it, click the address bar, type cmd and press Enter) and then step 4 of the README, and type this (use your own jar's name):\n\n" +
            JAR_RUN_HERE_COMMAND +
            "\n\nWait for  Started CanteenWebApplication.",
          "If the terminal ends with  Failed to configure a DataSource,  it is not in the rehearsal folder.",
          mc(
            "Why does java -jar find the settings file now?",
            "The terminal was opened in the folder that holds the file: Spring Boot reads application.properties from the folder the command starts in",
            ["Java searches the whole disk", "The jar carries the file"],
            "That is a fact from Lesson 7, and it is the step the README was missing.",
          ),
        ),
        mission(
          "Sign in and change the word. Open localhost:8081/login.html, sign in as owner with the setup word the README names (typed into the page), and change the word right away as step 6 of the README says. Choose your own word and never write it anywhere (if you forget it, the step called  Only if you forgot the word you chose for the handoff copy  in Lesson 8 sets it again; in Lesson 9 the copy that step tells you to stop and start again is the rehearsal copy). If the port is in use, the README tells you what to change. From here on these lessons write 8081: if your README moved the copy to another port, use that number wherever 8081 appears.",
          "If the pages open but every request they make answers 500 (the page shows  Sorry:  and a sentence), read the terminal for a line with  java.sql…  in it: it names what is wrong with the settings.",
        ),
        mission(
          "Ask the rehearsal copy what it serves. Press F12 → Console on localhost:8081/login.html and run this line. It only reads, signed out, and writes nothing. Write what it says:\n\n" +
            STARTER_DATA,
          "Everything should be true: this database was made by setup.sql alone.",
          mc(
            "What does this prove that a working menu does not?",
            "Every table the app reads exists in a database that was made only by setup.sql",
            ["That the password is right", "That the jar is small"],
            "The rehearsal copy has never seen your class ledger.",
          ),
        ),
        mission(
          "Two copies, two cookies. Make sure you are signed in on BOTH: localhost:8080 (your class copy, with your own account; forgot your word? see the step called  Only if you ever forget this word  in Lesson 6) and localhost:8081 (the rehearsal copy, as owner with the word you chose). Reload both tabs: both should still know you. On one of them press F12 → Application → Cookies, click the entry that starts with http://localhost (it may end with a port number), and write the names of the cookies you see. Then, on localhost:8080/staff.html, run this line and write what it says. It only reads:\n\n" +
            WHO_AM_I_HERE,
          "If the class copy lost your sign-in, sign in again on it. Cookies with different names are separate sessions. If you do not see the Application tab in the tools bar, click the arrows >> at its end.",
          mc(
            "Why do the two copies each keep you signed in?",
            "Each uses its own cookie name, so one cannot overwrite the other's: that is the line the template carries for it",
            ["They share one account", "Browsers keep one session per port"],
            "Cookies ignore the port. Only the name keeps two copies on one computer apart.",
          ),
        ),
        paste(
          "Write Part 1 into notes.md: every place where the README did not work (the step, what you did, what happened), what you changed in the file, and how the two copies stay apart. Do not write any password or any part of application.properties.",
          "Write it in your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-rehearsal",
      title: "🧪 Part 1 · Checkpoint: the README that survived the rehearsal",
      intro:
        "Two tasks are about files and cookies you read yourself. Two run in a console: one on the rehearsal copy on localhost:8081, one on your class copy on localhost:8080. They only read and write nothing.",
      tasks: [
        {
          goal:
            "Open a command window (cmd) in canteen-handoff: in File Explorer open the folder, click the address bar, type  cmd  and press Enter. In cmd the line you type on starts with the folder's path and has no PS in front; VS Code's terminal starts PowerShell, where these commands do not work.\n\nRun the three commands below. Then paste ONE line of JSON with four numbers, in this form: {\"readme_steps\":\"N\",\"terminal_lines\":\"N\",\"java_jar_lines\":\"N\",\"port\":\"N\"}. Replace each \"N\", quotes and all, with a number: readme_steps is how many lines the numbered-steps search printed, terminal_lines how many the terminal-step search printed, java_jar_lines how many the java -jar search printed, and port is the number after localhost: in the address bar of the rehearsal copy's sign-in page (open it while the copy runs: localhost:PORT/login.html). The commands:\n\n" +
            FINDSTR_README_STEPS +
            "\n\n" +
            FINDSTR_README_TERMINAL +
            "\n\n" +
            FINDSTR_README_JAR,
          checks: [
            { is: "object", message: "This should be one JSON object with four numbers, like the form above." },
            { types: { readme_steps: "number", terminal_lines: "number", java_jar_lines: "number", port: "number" }, message: "Every N must be replaced with a number, written without quotes." },
            { path: "readme_steps", equals: 7, message: "The numbered-steps search prints a line for each numbered step of README.txt. Run it in canteen-handoff and count what it printed, then read README.txt: is every step still there, each on its own line that starts with its number and a dot?" },
            { path: "terminal_lines", equals: 1, message: "The first step of the README should be the step that tells the reader to open a terminal in the folder with the jar in it: the rehearsal failed without it. Put it back as the first step of README.txt in canteen-handoff." },
            { path: "port", atLeast: 1024, message: "port is the number after localhost: in the address bar of the rehearsal copy's sign-in page: write it as a number, without quotes. A server port below 1024 is not one a canteen copy should use." },
            { path: "port", notEquals: 8080, message: "The copy you hand over must not use the port of your class copy: two programs cannot listen on one port, so the rehearsal could not start beside it. Read the address bar of the rehearsal copy's page, not your class copy's: if the rehearsal really runs on 8080, stop it, give it another port as step 4 of the README says, start it again, and read the address bar again." },
            { path: "java_jar_lines", atLeast: 1, message: "The java -jar search prints the lines of README.txt in which the reader is told to run the jar. Read README.txt: the step that starts the app must contain that command, and the number you write is how many lines your command printed." },
          ],
          hint: "The command that searches for the terminal step looks for a line of the README that begins with its first numbered step's own number and those words.",
          solution: README_SOLUTION,
          example: EXH2.r9Readme,
          previousStage: PREVH2.r9Readme,
          explain: "The README now says what the first draft forgot: where the terminal must be.",
        },
        {
          goal: "The rehearsal copy should still be running (its cmd window is open and shows no prompt). Open localhost:8081/login.html, press F12 → Console and run the line in the box below. Paste what it copies.\n\nOnly if you closed the copy: start it again in a cmd window opened in the rehearsal folder, with this command (use your own jar's name):\n\n" + JAR_RUN_HERE_COMMAND,
          command: STARTER_DATA,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reached_the_app", equals: true, message: "The rehearsal copy did not answer. Is it running (look for Started CanteenWebApplication), was it started from a terminal opened in the rehearsal folder, and are you on a page of localhost:8081?" },
            { path: "menu_status", equals: 200, message: "The menu should answer 200. " + REHEARSAL_500 + " The step called  Ask the copy what it serves  in Lesson 8 says it too." },
            { path: "menu_is_the_starter_snacks", equals: true, message: "The menu should be the starter snacks. If it shows your own snacks, this copy reads the class database: check the end of the address in its application.properties." },
            { path: "class_snack_not_here", equals: true, message: "A snack of your class ledger answered: this copy reads the class database." },
            { path: "info_status", equals: 200, message: "The canteen's info should answer 200." },
            { path: "special_table_answers", equals: true, message: "The specials answer should be 200, or a 404 that says there is no special. Anything else means a table is missing from the database." },
            { path: "orders_status", equals: 200, message: "The orders should answer 200. A 401 means a wall rule of your own guards this read (the course's rule table leaves it open). Do these in this order: stop your class copy; take that rule out of AuthWall.java in your project; build the jar again as in Lesson 7; stop the rehearsal copy (click its window's title bar, press Ctrl+C); copy the new jar over the old one in the rehearsal folder (and in canteen-handoff, the folder you hand over); start the rehearsal copy again with its java -jar command; start your class copy again; run the line again, or the check cannot read the table. A 500 means the sales table is missing: the orders are rows of the sales table, so the orders address reads it. Read the terminal for  Table '…' doesn't exist." },
            { path: "sales_status", equals: 200, message: "The sales should answer 200. A 401 means a wall rule of your own guards this read (the course's rule table leaves it open). Do these in this order: stop your class copy; take that rule out of AuthWall.java in your project; build the jar again as in Lesson 7; stop the rehearsal copy (click its window's title bar, press Ctrl+C); copy the new jar over the old one in the rehearsal folder (and in canteen-handoff, the folder you hand over); start the rehearsal copy again with its java -jar command; start your class copy again; run the line again, or the check cannot read the table. A 500 means the sales table is missing: read the terminal for  Table '…' doesn't exist." },
            { path: "staff_table_answers", equals: true, message: "A sign-in with a made-up name should answer 401 with your app's wrong-sign-in sentence." },
            { path: "no_database_error", equals: true, message: "A request ended in a 500: a table is missing or the copy cannot reach its database. Read the terminal for  Table '…' doesn't exist,  or see the step called  Ask the copy what it serves  in Lesson 8 for the other failures. " + REHEARSAL_500 },
          ],
          hint: "If reached_the_app is false, read the last lines of the terminal. A DataSource failure means the terminal was not opened in the rehearsal folder.",
          solution: REHEARSAL_SOLUTION,
          example: EXH2.r8Data,
          explain: "A copy made only from the folder, on a database made only by setup.sql.",
        },
        {
          goal: "With both copies signed in, press F12 → Application → Cookies on either tab, click the entry that starts with http://localhost (it may end with a port number), and search the list for the names. Then paste ONE line of JSON in this form: {\"cookie_names\":\"WRITE_THE_NAMES\",\"jsessionid_size\":\"N\"}. Replace WRITE_THE_NAMES with the names of the cookies you see for localhost, separated by commas, inside the quotes. Replace \"N\", quotes and all, with the number in the Size column of the JSESSIONID row. Never write a cookie's value.",
          checks: [
            { is: "object", message: "This should be one JSON object with a text and a number, like the form above." },
            { path: "cookie_names", contains: "JSESSIONID", message: "Your class copy's cookie should be there. Are you signed in on localhost:8080? Open Application → Cookies and click the entry that starts with http://localhost." },
            { types: { jsessionid_size: "number" }, message: "jsessionid_size must be the number from the Size column, written without quotes." },
            { path: "jsessionid_size", atLeast: 30, message: "Read the Size column of the JSESSIONID row: it is the size of that one cookie, name and value together. A very small number, or none, means no session cookie of your class copy: sign in on localhost:8080 first, then look again." },
            { path: "cookie_names", contains: "CANTEEN_HANDOFF", message: "The rehearsal copy's own cookie is missing: sign in on localhost:8081 (forgot the word? see the step called  Only if you forgot the word you chose for the handoff copy  in Lesson 8), and check that application.properties has the cookie-name line." },
          ],
          hint: "Click the entry that starts with http://localhost in the list on the left of the Cookies view: each row is one cookie. The first column is its name.",
          solution: COOKIE_SOLUTION,
          example: EXH2.r9Cookies,
          previousStage: PREVH2.r9Cookies,
          explain: "Each copy keeps its session under its own name: signing in on one copy cannot sign you out of the other.",
        },
        {
          goal: "Switch to your class copy, open localhost:8080/staff.html, press F12 → Console and run this line. It only reads. Paste what it copies.",
          command: WHO_AM_I_HERE,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reached_the_app", equals: true, message: "The line did not get an answer. Is your class copy running, and are you on a page of localhost:8080?" },
            { path: "this_is_the_class_copy", equals: true, message: "Run this on your class copy, localhost:8080, not on the rehearsal copy." },
            { path: "signed_in", equals: true, message: "The class copy does not know you any more. Sign in on it again. If it happens whenever you sign in on the rehearsal copy, look at the cookie-name line of the rehearsal's application.properties. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
          ],
          hint: "Sign in on the class copy at localhost:8080/login.html, then sign in on the rehearsal copy, then come back here.",
          solution: COOKIE_SOLUTION,
          example: EXH2.r9Class,
          previousStage: PREVH2.r9Class,
          explain: "Both copies know you at the same time.",
        },
      ],
    },
    ...lesson9Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four more handoffs",
      intro: "Each patient is a real failure of a handoff, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A person runs java -jar on a computer with an older Java. The terminal says  Error: LinkageError occurred while loading main class org.springframework.boot.loader.launch.JarLauncher  and then  UnsupportedClassVersionError … class file version 61.0 … this version of the Java Runtime only recognizes class file versions up to 55.0.",
          "Version 61 is Java 17. Version 55 is Java 11.",
          mc(
            "What should the README have told them, and what do they do?",
            "That Java 17 or newer is needed and how to check it with  java -version;  they install Java 17",
            ["To reinstall MySQL", "To delete the jar"],
            "Step 1 of your README checks the Java version for that reason.",
          ),
        ),
        mission(
          "Patient 2. The terminal says  Web server failed to start. Port 8081 was already in use.",
          "What else on the computer might be listening on 8081?",
          mc(
            "What does the README tell the person to do?",
            "Stop the other program, or change server.port in application.properties to another number such as 8082 and run again",
            ["Reinstall Java", "Rename the jar"],
            "The message itself says: identify and stop the process on the port, or configure the app to listen on another one.",
          ),
        ),
        mission(
          "Patient 3. The jar starts and says Started, and the pages open, but every request they make to the app answers 500 (the page shows  Sorry:  and a sentence), and a line of the terminal after a request has  java.sql.SQLException: Access denied for user …  in it.",
          "The app is running. What does it fail to reach?",
          mc(
            "What is wrong?",
            "The user or the password in application.properties is not the person's own MySQL login: the placeholders were not replaced, or a value is wrong",
            ["The port is taken", "The README has a typo in step 2"],
            "The app starts without the database. Only the first request that needs it fails.",
          ),
        ),
        mission(
          "Patient 4. A person has two copies of the canteen. Every time they sign in on the second one, the first one throws them back to its login page.",
          "Which setting did the second copy forget?",
          mc(
            "What is wrong?",
            "Both copies use the same session cookie name, so the second copy's cookie replaces the first one's; the second needs its own server.servlet.session.cookie.name",
            ["The two copies share a database", "One of the ports is wrong"],
            "Cookies ignore the port. Only a different name keeps two sessions apart.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When someone else cannot run my canteen, I first ask them to …'.",
          "Patients 1, 2 and 3 all show a message in the terminal. The first useful line is usually the first one that is not about starting up.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own rehearsal",
      intro: "Make it your own. Do at least one idea; if you have time, do more. Keep every checkpoint of this lesson passing: do not start any other README line with a number and a dot, and keep other files out of canteen-handoff.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) add a section called Troubleshooting under the last step of canteen-handoff's README (none of its lines starts with a number) with the messages you met in Part 2 and what to do about each; (2) read README.txt slowly, line by line, and in notes.md write every word a person who never took this course might not know (for example schema or port), each with a one-sentence plain explanation; do not change any file for this idea; (3) write in notes.md the one step you would never have found without the rehearsal, and why; (4) add a line to the README, below the steps, that says how to check that the app is working, for example which address to open.",
          hint: "Idea 2: a word you stop on while reading is a place where the README is not clear enough yet, even if it worked.",
        },
        paste("Paste what you tried: what you did, what you saw, and what it taught you.", "A few sentences is enough.", "Paste what you tried and what it taught you"),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-rehearsal",
    title: "⚔️ Boss battle: The Missing Step",
    intro: "The Missing Step hides in every set of instructions. Find it before someone else does.",
    boss: { name: "the Missing Step", emoji: "🪜" },
    questions: [
      bq("Why do you follow your own README in a fresh folder?", "To act as the other person and find what it forgets to say", ["To test the jar's size", "To copy it"], "You cannot see your own gaps."),
      bq("The README says to run java -jar. Where must the terminal be?", "In the folder that holds the jar and the settings file", ["Anywhere", "In your project folder"], "Spring Boot reads application.properties from the folder the command starts in."),
      bq("Why drop the handoff schema before the rehearsal?", "So that the database is made only by setup.sql", ["To save space", "To delete the jar"], "A rehearsal on an old database proves nothing."),
      bq("You find a mistake. Where do you fix it first?", "In the README of the folder you hand over", ["In the rehearsal copy only", "In your head"], "The next person reads the file, not your memory."),
      bq("What does the terminal say when java -jar is run in a folder without the jar?", "Unable to access jarfile", ["BUILD SUCCESS", "Started CanteenWebApplication"], "The first useful line is the first one that is not startup noise."),
      bq("What does a DataSource failure at start-up mean here?", "The folder the command started in has no application.properties", ["The port is taken", "Java is too old"], "The jar no longer carries the database settings."),
      bq("Two copies on one computer sign each other out. What is the fix?", "Give the second copy its own session cookie name", ["Use another browser tab", "Change the jar's name"], "Cookies ignore the port."),
      bq("What must differ between the class copy and the rehearsal copy?", "The port, the schema and the cookie name", ["Only the port", "Nothing"], "The port and the cookie name clash if they are the same; the schema must differ so the rehearsal proves the database comes from setup.sql alone."),
      bq("A copy starts and its pages open, but every request to the app answers 500 with Access denied in the terminal. Where is the mistake?", "In the user or password of application.properties", ["In setup.sql", "In the port"], "The app starts without the database and fails at the first request."),
      bq("Why is the rehearsal copy not run from canteen-handoff itself?", "Following the README puts a real password in the file, and that folder must stay clean", ["It is read-only", "Windows forbids it"], "Work in a copy; hand over the original."),
    ],
  },
  practice: {
    intro: "Exit ticket: write your answers to these in notes.md. You will paste them into the turn-in box at the end of this Day, together with the exit ticket of the next lesson.",
    steps: [
      "In your own words: what is a rehearsal of a README, and why can you not do it from your own head?",
      "Which step was missing from your first README, what did the terminal say without it, and what does the README say now?",
      "What had to be different between your class copy and the rehearsal copy, and what goes wrong if the port or the cookie name is the same?",
      "What did Part 2 teach you about reading the first useful line of an error?",
      "Which of the messages could the other person most easily meet, and what would you want to tell them?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Never write a sign-in word or your MySQL password in notes.md. The next lesson audits the whole unit and hands in the copy you have just built.",
  },
};
