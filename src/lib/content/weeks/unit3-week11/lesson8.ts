// unit3-week11 · Lesson 8 — a database someone else can make: setup.sql builds every table in an empty schema, the app is pointed at it from outside,
// and the starter account's word is changed right away.
// NOT run: Windows console behaviour (the classic console's text selection pausing a window's output so that the first Ctrl+C only copies the selection; the
// title-bar click, Esc and Ctrl+C advice, and the order stop / replace the locked jar / start again, follow from documented Windows behaviour, not from a run).
//
// Starts from stage L7P2 (the jar reads its database settings from a file in the folder it is started from); Part 1 ends at L8 (setup.sql exists and was
// run; a copy of the jar runs against canteen_handoff), Part 2 at L8P2 (the handoff folder: jar, settings template, setup.sql, README.txt as first written).
// Nothing in the Java changes. Observed on a real build (Spring Boot 4.1.1, Java 17.0.18, MySQL 8.0 in Docker, headless Chrome, macOS; the Windows
// steps, the Windows 10 and 11 menu wording, SQLTools running setup.sql and the findstr/dir commands were NOT run on Windows), 2026-11-21:
//  - setup.sql run with the mysql client in an empty server: no error; SHOW TABLES FROM canteen_handoff lists canteen_info, sales, snacks, specials, staff;
//    staff holds owner / manager; snacks holds Banana cue 15, Turon 12, Gulaman 10; run a second time: "ERROR 1050 (42S01) at line 4: Table 'snacks'
//    already exists" (CREATE DATABASE IF NOT EXISTS does not fail; the first CREATE TABLE does);
//  - a copy of the jar in a folder with the template's two placeholders replaced, started from that folder: "Started CanteenWebApplication", the menu is the
//    three starter snacks, GET /api/snacks/90 is 404 (the class snack is not there), GET /api/special 404 "No special today", a made-up sign-in 401
//    "Wrong username or password", no 500 anywhere (STARTER_DATA);
//  - the same line on the class copy (the class ledger): the menu is not the starter snacks and snack 90 answers 200;
//  - setup.sql without the specials table: the app starts, the menu, info and sign-in answer, GET /api/special answers 500 (special_table_answers false);
//    the terminal says Table 'canteen_handoff.specials' doesn't exist;
//  - sign in as owner with the published setup word: 200; after PUT /api/me/password the setup word answers 401 and the new one 200 (STARTER_WORD);
//  - the template's server.port=8081 lets the copy run beside the class copy; its own cookie name (CANTEEN_HANDOFF) keeps the two sessions apart
//    (Lesson 9 shows what happens without it: signing in on one signs the other out).
// Known from reading SQLTools' source (its MySQL driver): a selection of several statements goes to the server in ONE call on ONE pooled connection, so the USE at
// the top of setup.sql applies to the rest of that run; the tool keeps a POOL of connections and nothing pins one between runs, so a LATER separate run may land on
// a connection that ran the USE or on one that did not (that one sees the schema named in the connection's settings, school). That is why every checking query after
// setup.sql names canteen_handoff itself, and why the way back to the class database is to disconnect and connect the ledger connection again, not a bare USE.
// NOT run: the tool itself on Windows (running setup.sql, the reconnect in the side bar, the Kutsinta query). The schema's name school comes from the class connection
// (the /school in the JDBC address of Week 8) and snack 90 is the class ledger's Kutsinta; neither was run in SQLTools.
// No video: nothing short and true for this build (see the log).

import type { DayPlan } from "../../types";
import { lesson8Part2 } from "./lesson8-part2";
import { EXH2, PREVH2 } from "./captured-handoff";
import { STARTER_DATA, STARTER_WORD } from "./handoff-commands";
import { mc, mission, paste, bq } from "../unit3-week10/helpers";
import { codeBlock } from "@/lib/task-text";
import {
  HANDOFF_PROPERTIES,
  JAR_RUN_HERE_COMMAND,
  SETUP_SQL,
  SQL_DROP_HANDOFF,
  SQL_HANDOFF_SNACKS,
  SQL_HANDOFF_STAFF,
  SQL_HANDOFF_TABLES,
} from "./login-snippets";

/** setup.sql in the seven parts the lab hands out one at a time (the parts joined with a blank line are the file). */
export const SETUP_PARTS = SETUP_SQL.split("\n\n");

/** What a student sees when the checkpoint fails: the whole file, the queries, the settings and the command. */
const SETUP_SOLUTION = [
  "-- ---- setup.sql (the whole file; every table the app reads, and the starter rows) ----",
  SETUP_SQL,
  "-- ---- run these three after it, one at a time ----",
  SQL_HANDOFF_TABLES,
  SQL_HANDOFF_STAFF,
  SQL_HANDOFF_SNACKS,
].join("\n\n");

const RUN_SOLUTION = [
  "# ---- application.properties in the folder you start from: the shape; your lines have your own user and password ----",
  HANDOFF_PROPERTIES,
  "# ---- run from that folder ----",
  JAR_RUN_HERE_COMMAND,
].join("\n\n");

/** The lab step that runs the starter-data line: it is where a 500 from the copy is explained, and every message about a database it cannot reach points to it by this name. */
const ASK_STEP = "Ask the copy what it serves";
/** What a 500 from the handoff copy means and what to do about it (the same three failures Lesson 9 teaches). */
const COPY_500 =
  "A 500 here means the copy cannot reach its database. Read the red text in the copy's window: Access denied means the user or password in this folder's settings file is wrong; Unknown database means setup.sql was not run; Connection refused or Communications link failure means MySQL is not running or the port in the address is wrong. Stop the copy (click its window's title bar, press Ctrl+C, and press Esc then Ctrl+C again if the prompt does not come back), fix the settings file, and start it again.";

/** The one step that holds the whole repair of the handoff database; every message and patient below points to it by name. */
const REPAIR_STEP = "Only if you forgot the word you chose for the handoff copy";
const REPAIR_HANDOFF = `Repair it as the step called  ${REPAIR_STEP}  says. Its statements rebuild the schema from setup.sql, and you have not forgotten anything: that step has this name only because it is also the one that restores the published word. Stop the copy, drop the handoff schema, run the whole of setup.sql again, disconnect and connect the ledger connection again, and start the copy again (the starter account's word is then the published one again).`;

export const lesson8: DayPlan = {
  day: "Day 4",
  focus: "A database someone else can make: one setup file, the app pointed at it from outside, and the starter account's word changed right away",
  warmupGame: {
    kind: "quest",
    id: "warmup-empty-schema",
    title: "🔎 Warm-up: a computer with MySQL and nothing else",
    intro: "Your canteen has a ledger full of your own work. The person you hand it to has an empty MySQL. Think about what they need.",
    missions: [
      mission(
        "Your app reads several tables. On the other computer MySQL is running and has nothing in it. What must exist before the app answers a request?",
        "Think about what happens when a request needs a table that is not there.",
        mc(
          "What must exist?",
          "Every table the app reads, each with the right columns: a missing one only shows up when a request needs it",
          ["Only the snacks table", "Nothing: the app makes its own tables"],
          "The app does not create anything by itself. It starts fine and then answers 500 the first time a request needs a table that is missing.",
        ),
      ),
      mission(
        "Your own ledger has your sales, your special and the hashes of your own sign-in words. Should the other person get a copy of it?",
        "A hash is made from a word. Whose word?",
        mc(
          "What should the other person start with?",
          "A small starter set that belongs to nobody: a few snacks and one account made from a published practice word",
          ["A copy of your whole ledger", "Your accounts, but with the hashes cut shorter"],
          "Your real sales are not theirs, and a hash of your real word is still a copy of it. Start from nothing and a few made-up rows.",
        ),
      ),
      mission(
        "The starter account needs some word to sign in with the first time. Where may that word come from?",
        "Whatever you pick, everyone who reads the README will know it.",
        mc(
          "What kind of word is safe to publish for the first sign-in?",
          "A made-up practice word that is not anybody's real word, with a step in the README that changes it right away",
          ["Your own real word, only for a short time", "No word: the account has no password"],
          "A published word protects nothing, so the README must say: change it first. Never put a real word in a file you hand to someone.",
        ),
      ),
    ],
  },
  videos: [],
  activities: [
    {
      kind: "quest",
      id: "real-lab-2",
      inline: true,
      title: "🛠️ Part 1 · Real lab: setup.sql and the first sign-in",
      intro:
        "You will write one file that builds the whole database from nothing, run it in an empty schema named canteen_handoff, point a copy of your jar at it from a settings file, and change the starter account's word right away. The class database is never touched: every name in this lesson is canteen_handoff.",
      missions: [
        mission(
          "Make the folder you will hand over. Open canteen-work, the work folder you made in Lesson 7 (File Explorer address bar: type  %USERPROFILE%\\canteen-work  and press Enter), and make a new folder named canteen-handoff in it (right-click → New → Folder). It must NOT be inside your project. First turn on file name extensions in File Explorer (Windows 11: View → Show → File name extensions; Windows 10: the View tab → tick File name extensions), so a name does not end in a hidden .txt.",
          "canteen-handoff goes inside canteen-work, never inside your project.",
        ),
        mission(
          "Make setup.sql. In the new folder make a file named setup.sql: right-click → New → Text Document, then rename it. Open setup.sql with VS Code: in VS Code choose File → Open File…, go to canteen-handoff in canteen-work and pick setup.sql. (The right-click entry Open with Code works too if your menu has it: on Windows 11 it is under Show more options, and it is not always installed.)",
          "If the file is called setup.sql.txt, the extension is hidden. Turn on file name extensions (Windows 11: View → Show → File name extensions; Windows 10: the View tab → File name extensions) and rename it.",
          mc(
            "Why is the database made by a file instead of by clicking in SQLTools?",
            "A file can be run again by anyone and always makes the same database; clicks cannot be handed over",
            ["A file is faster than clicking", "SQLTools cannot create tables"],
            "That is the whole idea: the other person runs your file and gets your tables.",
          ),
        ),
        mission(
          "The first part makes the schema and says which one to work in. Copy it with the Copy button of its box and paste it into setup.sql (never retype the file: a mistyped letter is hard to see):\n\n" +
            codeBlock(SETUP_PARTS[0]) +
            "\n\nThen copy and paste the table the whole app starts from, after a blank line:\n\n" +
            codeBlock(SETUP_PARTS[1]) +
            "\n\nThe two lines at the top make the schema only if it is missing and then work inside it.",
          "These are the same columns your Week 8 snacks table has, with the on-the-menu column made in the same statement.",
          mc(
            "What does IF NOT EXISTS do on the CREATE DATABASE line?",
            "It makes the schema only when it is missing, so that line never fails; the CREATE TABLE lines after it do not have that protection",
            ["It makes every table only when it is missing", "It copies the class database"],
            "Run the whole file twice and the second run stops at the first CREATE TABLE. You will meet that in the clinic.",
          ),
        ),
        mission(
          "Two tables that point at snacks. Copy and paste them, with a blank line before each:\n\n" +
            codeBlock(SETUP_PARTS[2]) +
            "\n\n" +
            codeBlock(SETUP_PARTS[3]) +
            "\n\nLook at the line that starts with FOREIGN KEY in each one.",
          "FOREIGN KEY means: this column may only hold a number that a snack really has.",
          mc(
            "What would go wrong if the sales table came BEFORE the snacks table in the file?",
            "MySQL could not make a link to a table that does not exist yet, so the order of the tables in the file matters",
            ["Nothing: the order never matters", "The sales would be deleted"],
            "A file runs from the top to the bottom. A table must exist before another one can point at it.",
          ),
        ),
        mission(
          "The last two tables. Copy and paste them the same way:\n\n" +
            codeBlock(SETUP_PARTS[4]) +
            "\n\n" +
            codeBlock(SETUP_PARTS[5]) +
            "\n\nRead the staff table. It has a column for a hash and no column for a word.",
          "It is the same staff table you made in Lesson 1.",
          mc(
            "Which column of staff holds what you need to check a sign-in?",
            "password_hash: the app hashes the word that was typed and compares it with this column",
            ["role: it holds the word", "username: it is the secret"],
            "The table never holds a word. That is why a copy of it does not leak anyone's word.",
          ),
        ),
        mission(
          "Now the starter rows. Copy this with its Copy button and paste it at the end of the file:\n\n" +
            codeBlock(SETUP_PARTS[6]) +
            "\n\nThe starter snacks, the canteen's opening hours and the starter account named owner. Its password_hash is the hash of a practice word that is printed in the README of the handoff: change-me-first. It was made by an app like yours.",
          "Paste it; never retype the long hash. One wrong character still leaves a hash of the right length, and then the word change-me-first will not sign in later.",
          mc(
            "Why is it all right for the hash of change-me-first to be written in a file you hand to someone?",
            "Because change-me-first is a made-up word that is not anybody's real word, and the README says to change it right away",
            ["Because a hash cannot be used by anyone", "Because the file is hidden"],
            "The real danger is not the file: it is leaving the account with a word everyone knows. That is why changing it comes first.",
          ),
        ),
        mission(
          "Your own additions. If you added a column or a table of your own in an earlier lesson (a make-your-own idea), add it to setup.sql too, in the same place: a column goes inside the CREATE TABLE of its table as one more line before the closing bracket (with a comma after the line above it), and a table goes after the tables it points to. If you added nothing of your own, skip this step and the one about a NOT NULL column. When you run setup.sql, the list of tables names your table, and  DESCRIBE canteen_handoff.snacks;  (with your own table's name) lists your column.",
          "Without it, your own feature works on your computer and fails on the copy you hand over, and nothing else would tell you. The column or table of the course stay as they are: you only add.",
          mc(
            "Why must a column or table you added yourself be in setup.sql too?",
            "setup.sql builds the other person's database from nothing, so anything that exists only in your own ledger is missing there and your feature fails on their copy",
            ["MySQL copies your own tables by itself", "The jar adds them when it starts"],
            "A hand-over is only as complete as the file that builds the database.",
          ),
        ),
        mission(
          "Only if your own column is NOT NULL and has no DEFAULT: also give it a value in the starter INSERT of the same table, or give the column a DEFAULT. Otherwise MySQL stops at that INSERT with  ERROR 1364 … Field 'your_column' doesn't have a default value,  and the starter rows are missing. If your column has a DEFAULT or allows NULL, skip this step.",
          "The error names your column: read it to see which one MySQL stopped at.",
        ),
        mission(
          "Run setup.sql. In VS Code open the SQLTools panel and connect to your ledger, the connection you always use (the file makes its own schema and switches to it, so that connection works). Click inside setup.sql, press Ctrl+A to select all of it, then press Ctrl+E then Ctrl+E (Run on active connection); if it asks which connection, pick your ledger one. Selecting everything first makes SQLTools run every statement of the file, not only the one under the cursor. Then look at the results for a red error line: there should be none.",
          "If you see  Table 'snacks' already exists  on a second run, the first run worked and the second changed nothing: carry on. Rebuild only if the queries of the step called  Check what it made  show something missing, as the error clinic of this lesson shows.",
        ),
        mission(
          "Check what it made. Do NOT put the checks into setup.sql: that file goes to another person and must hold only the database. Open queries.sql (at the top of your project, next to pom.xml, where you run your own queries), paste this on its own line, put the cursor on it and press Ctrl+E, then Ctrl+E again. Write the names it lists:\n\n" +
            SQL_HANDOFF_TABLES +
            "\n\nIf it says the schema is unknown, the file did not run.",
          "Run only the one line under the cursor: the file itself is already run.",
          mc(
            "How do you know the file ran from top to bottom?",
            "The last thing in it, a table or a row, is there: the list of tables names every table of the file",
            ["The SQLTools window closes", "The app restarts"],
            "A file that stops halfway leaves a half-built database. Always look at the result, not at the button.",
          ),
        ),
        mission(
          "Only if you added a column or a table of your own: also run this in queries.sql, on its own line the same way (with your own table's name in place of snacks, if you added a table). It lists the columns of that table, and yours must be one of them:\n\nDESCRIBE canteen_handoff.snacks;",
          "If your column is not listed, it is missing from the CREATE TABLE of its table in setup.sql: add it, then drop the schema and run the whole file again (see the clinic).",
        ),
        mission(
          "Look at the starter rows. In queries.sql (not in setup.sql) run these two, one at a time, the same way you ran the tables query, and write how many rows each shows (never the hash itself: the first one only shows its length):\n\n" +
            SQL_HANDOFF_STAFF +
            "\n\n" +
            SQL_HANDOFF_SNACKS,
          "One shows who may sign in, the other what is on the starter menu.",
          mc(
            "Which of your real data is in canteen_handoff?",
            "None: it holds only what setup.sql put there",
            ["Your snacks", "Your sales"],
            "That is the point of a database someone else can make. Your ledger stays in your own schema.",
          ),
        ),
        mission(
          "Go back to your own schema. setup.sql begins by switching to canteen_handoff, so after running it your ledger connection may show either schema: SQLTools keeps several connections open and does not promise which one your next run uses. To be sure, disconnect and connect your ledger connection again in the SQLTools side bar: that starts it fresh on your class database. Then run this one in queries.sql. It must show Kutsinta, a snack that is only in your class ledger. If it says the table or the snack is not there, disconnect and connect again and repeat the run. Write what you see:\n\nSELECT snack_id, name, price FROM snacks WHERE snack_id = 90;",
          "A plain  snacks  means whichever schema the connection that runs it is in, and you cannot see which one that is. The qualified names of this lesson (canteen_handoff.snacks) work from anywhere.",
          mc(
            "Why disconnect and connect the ledger connection after setup.sql?",
            "A connection may still be inside the handoff schema, and a fresh one starts on the class database, so a plain query then reads the right tables",
            ["To undo setup.sql", "To make MySQL forget the handoff tables"],
            "Always check which schema a query reads before you trust its answer: a row only the class ledger has is a good check.",
          ),
        ),
        mission(
          "Make the folder for the copy. In canteen-work make a folder named canteen-try and copy ONLY the jar from target into it (the file ending in .jar, not .original).",
          "The jar's name is your project's name with a version. Use the name you see in target. If you copied the file ending .jar.original by mistake, starting it says no main manifest attribute: delete it from canteen-try and copy the file that ends in just .jar.",
        ),
        mission(
          "Make an empty settings file. In File Explorer turn on file name extensions (Windows 11: View → Show → File name extensions; Windows 10: the View tab → tick File name extensions). In canteen-try right-click an empty place, choose New → Text Document, and rename it to  application.properties.  Answer Yes if Windows asks about changing the extension. Open it in VS Code with File → Open File… (a double-click asks which program to use).",
          "Check the name: it must be application.properties, not application.properties.txt.",
        ),
        mission(
          "Point the copy at the new database. In the file application.properties of canteen-try, copy this text with its Copy button, paste it into the file, then replace YOUR_MYSQL_USERNAME and YOUR_MYSQL_PASSWORD with your own MySQL user and password (the ones in the file next to your pom.xml). If your MySQL is not on port 3306, use the port that file has. Type your password rather than pasting it; if you do paste it, copy any harmless word afterwards (select a word and press Ctrl+C), so the password is not the newest thing on the clipboard:\n\n" +
            codeBlock(HANDOFF_PROPERTIES) +
            "\n\nThis folder holds your real MySQL password, so it stays only until you delete it at the start of the next lesson. Never copy that password anywhere else.",
          "The database address ends in /canteen_handoff, the name of the schema setup.sql made. The server.port line says 8081, so this copy can run next to your class copy on 8080.",
          mc(
            "The file says server.port=8081. Why not 8080?",
            "Your class copy may be running on 8080, and two programs cannot listen on one port",
            ["8081 is faster", "Java only allows 8081 for a jar"],
            "A copy on its own port runs beside the class copy.",
          ),
        ),
        mission(
          "Start it from that folder. In File Explorer open canteen-try, click the address bar, type cmd and press Enter. In the black window type this and press Enter (use your own jar's name):\n\n" +
            JAR_RUN_HERE_COMMAND +
            "\n\nWait for  Started CanteenWebApplication.  Then open localhost:8081/login.html. If the terminal says the port is already in use, something else is on 8081: stop it first.\n\nTo stop a copy that runs in a black window like this one, do as in Lesson 7, in the step called  Stop the jar in jar-trial:  click the window's title bar, press Ctrl+C, and press Esc and then Ctrl+C again if the prompt does not come back.",
          "This copy runs the same program as your class copy: the jar was built from your project. The only difference is the file next to it, and so the schema it talks to.",
          mc(
            "Why does this copy show different snacks from your class copy?",
            "It runs the same program but reads the settings file in its own folder, which names canteen_handoff",
            ["It is a newer jar", "MySQL mixes the two databases"],
            "One jar, two settings files, two databases.",
          ),
        ),
        mission(
          ASK_STEP + ". Press F12 → Console on localhost:8081/login.html and run this line. It only reads, signed out, and writes nothing. Write what it says:\n\n" +
            STARTER_DATA,
          "menu_is_the_starter_snacks and class_snack_not_here should both be true: the copy knows nothing of your class ledger. special_table_answers false means the specials table is missing. " + COPY_500,
          mc(
            "What does  class_snack_not_here: true  tell you?",
            "A snack of your class ledger is not in this database: it was made from setup.sql alone",
            ["That the menu is empty", "That the jar is broken"],
            "Everything it serves came out of the file.",
          ),
        ),
        mission(
          "The first sign-in. On localhost:8081/login.html type the username owner and the word change-me-first into the page's boxes (never into the console). Then open localhost:8081/staff.html, press F12 → Console and run this line. Write what it says:\n\n" +
            STARTER_WORD,
          "The page signs you in as owner (manager). The line asks whether the published word still works: it sends the sign-in without your cookie, so you stay signed in.",
          mc(
            "The line says the setup word still signs in. Who can sign in as owner right now?",
            "Anyone who has the folder or has read the README: the word is published",
            ["Only you", "Nobody"],
            "That is why the word is changed right away, before anything else.",
          ),
        ),
        mission(
          "Only if the sign-in page refuses the published word before you have changed it, with the app's wrong-sign-in sentence: the stored value in your setup.sql is not the published one. Copy that part of setup.sql again with its Copy button and paste it over the old text. Then do the step called  " + REPAIR_STEP + "  (it already signs in and changes the word, so skip  Change it right away). If the published word signed in, skip this step. If the page says something about a connection or the database instead, it is not this step: see the step called  " + ASK_STEP + ".",
          "Dropping a schema is safe here: canteen_handoff holds only what setup.sql put there. Never write another name in that statement: your class schema holds your real ledger.",
        ),
        mission(
          "Change it right away. In the bar press Change password, type change-me-first as the old password and choose a word of your own that only you know as the new one. Never write it anywhere. Then run the same line again on staff.html and write what it says now.",
          "It should say that the setup word is refused (status 401). If it still says it signs in, the change did not go through: read the sentence the page wrote under the form.",
          mc(
            "After the change, who can sign in as owner with change-me-first?",
            "Nobody: the table now holds the hash of your own word, and the published word fits no hash in it",
            ["Everybody: the README still says it", "Only you"],
            "The README's word works only until the first person changes it. Everything in the folder is the same; the database is what changed.",
          ),
        ),
        mission(
          "" + REPAIR_STEP + ": stop the copy on 8081 (click its window's title bar, press Ctrl+C, then Esc and Ctrl+C again if needed). Drop its schema with this statement only, run in queries.sql and never put in setup.sql:\n\n" +
            SQL_DROP_HANDOFF +
            "\n\nRun the whole of setup.sql again, disconnect and connect your ledger connection again in the SQLTools side bar, and start the copy again with its java -jar command. The starter word is the published one again: sign in as owner with change-me-first and change it at once. Then carry on; if you came from the step  Only if the sign-in page refuses the published word,  skip  Change it right away.  If you remembered your word, skip this step.",
          "Two places can refuse a word. On the sign-in page right after the rebuild, if the published word is refused, the stored value in your setup.sql is still not the published one: copy that part again with its Copy button and repeat this repair. If instead the page says something about a connection or the database, repeating it cannot help: see the step called  " + ASK_STEP + ". On the Change password page, if the old-word box is refused, you already changed the word in this repair: carry on. Dropping a schema is safe here: canteen_handoff holds only what setup.sql put there. Never write another name in that statement: your class schema holds your real ledger. A copy that kept running after its schema was dropped has no database selected, which is why it must be started again.",
        ),
        paste(
          "Write Part 1 into notes.md: what the seven parts of setup.sql make, why the order matters, why the hash of change-me-first may be written down, how you know your copy reads the right database, and what changing the starter word does. Never write your own word or your MySQL password.",
          "Write it in your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-setup-sql",
      title: "🧪 Part 1 · Checkpoint: the database someone else can make",
      intro:
        "The first task is four numbers you read in SQLTools. The second and the third run in the console of the copy on localhost:8081. They never ask for a word and never write anything: the third sends the setup word without your cookie, and it must be refused.",
      tasks: [
        {
          goal: "Run the three queries of the lab again in SQLTools (in queries.sql, not in setup.sql) and search each result for what you need. Then paste ONE line of JSON with four numbers, in this form: {\"tables\":\"N\",\"staff_rows\":\"N\",\"snack_rows\":\"N\",\"starter_hash_length\":\"N\"}. Replace each \"N\", quotes and all, with a number: tables is how many names the list-of-tables query shows (your own table counts too), staff_rows is how many rows the staff query shows, snack_rows is how many rows the snacks query shows, starter_hash_length is the number the staff query shows in its hash_length column for the starter account. Never write a hash or a word.",
          checks: [
            { is: "object", message: "This should be one JSON object with four numbers, like the form above." },
            { types: { tables: "number", staff_rows: "number", snack_rows: "number", starter_hash_length: "number" }, message: "Every N must be replaced with a number, written without quotes." },
            { path: "tables", atLeast: 5, message: "Run SHOW TABLES FROM canteen_handoff; and count the names it lists, your own table too if you added one. A table of the course is missing: does setup.sql make every table the app reads? " + REPAIR_HANDOFF },
            { path: "staff_rows", equals: 1, message: "The staff query should show the starter account and nothing else. Did the last part of the file run? " + REPAIR_HANDOFF },
            { path: "starter_hash_length", equals: 60, message: "Read the number in the hash_length column of the staff query, in the row of the starter account. A hash that was not stored whole means the row was not made by the whole of setup.sql: " + REPAIR_HANDOFF },
            { path: "snack_rows", equals: 3, message: "Count the rows of the snacks query. They are the snacks of setup.sql only: none of your own." },
          ],
          hint: "Run each query on its own and look at the result grid. If a result is empty or an error, the file stopped before that part.",
          solution: SETUP_SOLUTION,
          example: EXH2.r8Counts,
          previousStage: PREVH2.r8Counts,
          explain: "A schema that did not exist, made by running your file: every table and every starter row came out of it.",
        },
        {
          goal: "The copy in canteen-try should still be running (its cmd window is open and shows no prompt). Open localhost:8081/login.html, press F12 → Console and run the line in the box below. Paste what it copies.\n\nOnly if you closed the copy: start it again in a cmd window opened in canteen-try, with this command (use your own jar's name):\n\n" + JAR_RUN_HERE_COMMAND,
          command: STARTER_DATA,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reached_the_app", equals: true, message: "The copy did not answer. Is it running (look for Started CanteenWebApplication), and are you on a page of localhost:8081?" },
            { path: "menu_status", equals: 200, message: "The menu should answer 200. " + COPY_500 + " The step called  " + ASK_STEP + "  says it too." },
            { path: "menu_is_the_starter_snacks", equals: true, message: "The menu should be the starter snacks of setup.sql. If it shows your own snacks, the settings file in this folder points at the class database: its address must end in /canteen_handoff." },
            { path: "class_snack_not_here", equals: true, message: "A snack of your class ledger answered. The copy is reading the class database." },
            { path: "info_status", equals: 200, message: "The canteen's info should answer 200." },
            { path: "special_table_answers", equals: true, message: "The specials answer should be 200, or a 404 that says there is no special. Anything else means the specials table is missing from setup.sql." },
            { path: "orders_status", equals: 200, message: "The orders should answer 200. A 401 means a wall rule of your own guards this read (the course's rule table leaves it open). Do these in this order: stop your class copy if it is running; take that rule out of AuthWall.java in your project; build the jar again as in Lesson 7; stop the copy in canteen-try (click its window's title bar, press Ctrl+C); copy the new jar into canteen-try over the old one; start that copy again with its java -jar command; run the line again, or the check cannot read the table. A 500 means the sales table is missing: the orders are rows of the sales table, so the orders address reads it. Read the terminal for  Table '…' doesn't exist." },
            { path: "sales_status", equals: 200, message: "The sales should answer 200. A 401 means a wall rule of your own guards this read (the course's rule table leaves it open). Do these in this order: stop your class copy if it is running; take that rule out of AuthWall.java in your project; build the jar again as in Lesson 7; stop the copy in canteen-try (click its window's title bar, press Ctrl+C); copy the new jar into canteen-try over the old one; start that copy again with its java -jar command; run the line again, or the check cannot read the table. A 500 means the sales table is missing: read the terminal for  Table '…' doesn't exist." },
            { path: "staff_table_answers", equals: true, message: "A sign-in with a made-up name should answer 401 with your app's wrong-sign-in sentence. Anything else means the staff table was not reached." },
            { path: "no_database_error", equals: true, message: "A request ended in a 500: a table is missing or the copy cannot reach its database. Read the terminal for  Table '…' doesn't exist,  or see the step called  " + ASK_STEP + "  for the other failures." },
          ],
          hint: "If special_table_answers or sales_status fails, look at which table the terminal names in its error line.",
          solution: [SETUP_SOLUTION, RUN_SOLUTION].join("\n\n"),
          example: EXH2.r8Data,
          previousStage: PREVH2.r8Data,
          explain: "The copy serves only what the file made, and every table it reads is there.",
        },
        {
          goal: "You changed the owner's word on the copy in the lab. Open localhost:8081/staff.html while signed in as owner with the word you chose, press F12 → Console and run this line. Paste what it copies. Only if you skipped that step of the lab, change the word on the Change password page first. Only if you forgot the word, do the step called  " + REPAIR_STEP + "  first.",
          command: STARTER_WORD,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "signed_in_as_owner", equals: true, message: "Sign in as owner on localhost:8081/login.html first, then run the line again. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
            { path: "this_is_the_handoff_copy", equals: true, message: "Run this on the copy on localhost:8081, not on your class copy." },
            { path: "starter_word_refused", equals: true, message: "The published setup word still signs in as owner. Change the word on the Change password page, then run the line again." },
          ],
          hint: "If the line says you are not signed in, sign in on localhost:8081/login.html with your own word (the published one is refused now). If it says the published word still signs in, the change did not happen: use the Change password link in the bar on staff.html. If you forgot your word, or the published word was refused before you changed anything, " + REPAIR_HANDOFF + " If the published word was refused, first copy the stored-value part of setup.sql again. If the page speaks of a connection or the database instead, see the step called  " + ASK_STEP + ".",
          solution: "// Change password page (change-password.html): old password = the published setup word, new password = a word only you know (8 to 72 keyboard characters).\n\n" + SETUP_PARTS[5] + "\n\n" + SETUP_PARTS[6],
          example: EXH2.r8Word,
          previousStage: PREVH2.r8Word,
          explain: "The starter account stays; its word does not. The table now holds the hash of a word only you know.",
        },
      ],
    },
    ...lesson8Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lesson, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student runs setup.sql a second time in SQLTools. The result says  ERROR 1050 … Table 'snacks' already exists.",
          "CREATE DATABASE has IF NOT EXISTS. Does CREATE TABLE?",
          mc(
            "What should she do to build it again from nothing?",
            "Stop the copy that uses the handoff schema, drop the schema (" + SQL_DROP_HANDOFF + " only this name, never the class database), run the whole file again, disconnect and connect the ledger connection before everyday queries, and start the copy again",
            ["Delete every row of snacks", "Rename the file"],
            "The file builds from nothing. A schema that already has the tables is not nothing.",
          ),
        ),
        mission(
          "Patient 2. A student's setup.sql left out the specials table. Her menu, her info and her sign-in answer. The special answers 500, and the terminal says  Table 'canteen_handoff.specials' doesn't exist.",
          "Which lines of the check say a table is missing?",
          mc(
            "What is wrong, and how did the check show it?",
            "setup.sql does not make every table the app reads; special_table_answers is false while the menu still answers",
            ["The jar is damaged", "MySQL is switched off"],
            "The app starts without the table. Only the request that needs it fails, which is why you check every table, not only the menu.",
          ),
        ),
        mission(
          "Patient 3. A student's copy starts and its pages open, but every request the pages make to the app answers 500 (the page shows  Sorry:  and a sentence), and the terminal says  Access denied for user 'YOUR_MYSQL_USERNAME'.",
          "Where did the words YOUR_MYSQL_USERNAME come from?",
          mc(
            "What is wrong?",
            "The placeholders in application.properties were never replaced with her own MySQL user and password",
            ["The port is wrong", "setup.sql has a typo"],
            "The app started because the file was found. It only fails when the first request needs the database.",
          ),
        ),
        mission(
          "Patient 4. A student signs in as owner with change-me-first and gets  Wrong username or password.  She is sure she typed it right.",
          "What did she do in the lab that changes the answer? And what if she never changed the word at all?",
          mc(
            "What are the two likely causes, and what can she do?",
            "She already changed the starter word, so the published one is refused; or the stored value in her setup.sql was retyped wrongly and is not the published one. She signs in with her own word; or, if she forgot it or the value is wrong, she copies that part of setup.sql again if needed, stops the copy, drops the schema, runs the file again, disconnects and connects the ledger connection, and starts the copy again (the starter word is then the published one again)",
            ["The jar forgot the account", "MySQL is too old"],
            "Rebuilding the handoff schema is safe: it only holds what setup.sql put there.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a copy of my canteen does not behave, I first look at …'.",
          "Patients 2 and 3 both answer 500 for a reason you read in the terminal.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own look at setup.sql",
      intro: "Make it your own. Do at least one idea; if you have time, do more. Keep every checkpoint of this lesson passing: do not remove or rename anything the file you hand over already makes, and keep other files out of canteen-handoff.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) copy setup.sql to canteen-work under another name and add a comment line (it starts with two dashes) above each CREATE TABLE saying what the table is for; in the copy change the name canteen_handoff in its first two lines (CREATE DATABASE and USE) to another name, run the copy and check that  SHOW TABLES FROM your_new_name;  lists the tables, then run  DROP DATABASE your_new_name;  (only that name, never your class schema), disconnect and connect your ledger connection again in the SQLTools side bar, and delete the copy; (2) run SHOW CREATE TABLE school.snacks (your class schema) and compare it with the snacks part of setup.sql: write down what is the same and what is not, and why the file makes the column in one statement; (3) write in notes.md what you would tell a person who has no MySQL at all: what would they have to install first?",
          hint: "Idea 2: your class table got its on-the-menu column later, in a separate step. A new database can have it from the start.",
        },
        paste("Paste what you tried: what you did, what you saw, and what it taught you.", "A few sentences is enough.", "Paste what you tried and what it taught you"),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-empty-schema",
    title: "⚔️ Boss battle: The Empty Schema",
    intro: "The Empty Schema is a database with nothing in it. Fill it with one file.",
    boss: { name: "the Empty Schema", emoji: "🕳️" },
    questions: [
      bq("What does setup.sql do?", "It builds every table the app reads and puts in starter rows, in an empty schema", ["It copies your ledger", "It starts the app"], "It is a file anyone can run."),
      bq("Why do the tables come in a certain order in the file?", "A table must exist before another one points at it", ["MySQL likes it alphabetical", "It is faster"], "sales and specials point at snacks."),
      bq("The file is run twice. What happens?", "The second run stops at the first CREATE TABLE: the table already exists", ["Nothing", "The tables double"], "Only CREATE DATABASE had IF NOT EXISTS."),
      bq("Which schema may you drop to start again?", "canteen_handoff, the one the file builds", ["school, your class one", "Both"], "Never drop the schema that holds your real ledger."),
      bq("Why is the hash of change-me-first allowed in a file you hand over?", "The word is a published made-up word that the README says to change", ["A hash cannot be read", "Nobody opens the file"], "The danger is the unchanged account, not the file."),
      bq("How do you make sure the starter word cannot be used by a stranger?", "Change it at the first sign-in", ["Delete the README", "Hide the jar"], "After the change the published word fits no hash."),
      bq("A copy starts and one request answers 500 with a missing-table message. What does that say?", "setup.sql did not make that table", ["The jar is old", "The port is wrong"], "The app only needs a table when a request does."),
      bq("Why does the template say server.port=8081?", "So the copy can run beside the class copy on 8080", ["8081 is the standard", "Java forbids 8080"], "Two programs cannot share a port."),
      bq("What is the same in the class copy and the handoff copy?", "The program: the same code", ["The database", "The settings file"], "The class copy runs from your project, the handoff copy from the jar built from it; the settings file beside each one decides its database."),
      bq("Which of your data goes into canteen_handoff?", "None: only what setup.sql puts there", ["Your snacks", "Your accounts"], "A starter set that belongs to nobody."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of this Day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what is setup.sql, and what makes it different from clicking in SQLTools?",
      "Which parts does your setup.sql have, in order, and why does the order matter?",
      "What happens when the file is run twice, and what do you do about it?",
      "What did the check show you about your copy that the menu alone did not?",
      "What does the first sign-in do to the starter account, and why must it be the first thing?",
      "Which patient of the clinic would you be most likely to become, and what is the first thing you would look at?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Never write a sign-in word or your MySQL password in notes.md. In the next lesson you follow your own README in a fresh folder, and find out what it left out.",
  },
};
