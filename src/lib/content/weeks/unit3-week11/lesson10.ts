// unit3-week11 · Lesson 10 (no video) — the audit of the whole unit by search and by request, the long self-audit, and the hand-in
// NOT run: Windows console behaviour (the classic console's text selection pausing a window's output so that the first Ctrl+C only copies the selection; the
// title-bar click, Esc and Ctrl+C advice, and the order stop / replace the locked jar / start again, follow from documented Windows behaviour, not from a run).
//
// Nothing new is added to the app. Part 1 audits the project by search (no print of a word, the wall reads the decoded address, no hash in a page, no database
// setting inside src) and by request (a stranger's request list, a manager's). Part 2 is the hand-in: the handed-over copy, running from the jar in the rehearsal
// folder, signed in under the student's own cashier account, with a 403 from the role rule and a 401 for a stranger. Observed on a real build (Spring Boot 4.1.1,
// Java 17.0.18, MySQL 8.0, headless Chrome, macOS; Windows, VS Code's search panel and the screenshot tool NOT run; the wording for both Windows 10 and 11, where Windows+Shift+S saves a picture, and the work folder %USERPROFILE%\canteen-work are NOT verified on Windows), 2026-11-21:
//  - searches in the final stage (L9, the last stage; its source files are the same as L8's): "System.out" 0 results in LoginController.java (and in all Java files of the rig); AuthWall.java has getServletPath once and getRequestURI never (ApiErrors.java has
//    getRequestURI once, for the path key); "password_hash" 0 in static, in 3 Java files; "spring.datasource" 0 in src (3 lines in the file beside pom.xml);
//  - AUDIT_STRANGER on the final app: all 16 requests answer as expected; the refusals have the five keys, the wall's sentence is "Sign in first" and GET /api/me
//    answers "Not signed in". On L3B (one path guarded) GET /api/summary answers 200; on L3C (raw address) GET /api/staff;x=1/snacks answers 200; on L4A POST /api/orders
//    answers 401; on L2B GET /api/staff/snacks answers 200 (no wall yet); with the wall not registered GET /api/staff/snacks answers 200;
//  - AUDIT_MANAGER as owner on the final app: /api/me keys username,role; every account has only username and role; no hash anywhere; a bad role 400; no request to /api/me/password (a wrong old word is judged in Lesson 6, on the test account);
//    no account made. On L2B /api/me answers username,password_hash,role. Signed out the line answers its plain sentence;
//  - HANDIN_COPY_PROOF on the handed-over copy (the jar from the rehearsal folder): as a cashier account the staff list is 200, GET /api/staff/accounts is 403
//    "Only a manager can do this" with the five keys, a stranger's GET /api/staff/snacks is 401 "Sign in first"; as the owner account the same address is 200;
//    on the class copy this_is_the_handed_over_copy is false (snack 90 answers 200 there and 404 on the handed-over copy);
//  - the folder audit of canteen-handoff: its names, the two placeholder lines, no other password line; canteen-try (real values) has one other password line.
// No video: nothing new to watch; this lesson is the audit and the hand-in.

import type { DayPlan } from "../../types";
import { lesson10Part2 } from "./lesson10-part2";
import { EXH2 } from "./captured-handoff";
import { AUDIT_MANAGER, AUDIT_STRANGER } from "./handoff-commands";
import { mc, mission, paste, bq } from "../unit3-week10/helpers";
import { ACCOUNT_CONTROLLER_V5, AUTH_WALL_V6, LOGIN_CONTROLLER_V6, MVNW_PACKAGE_COMMAND, MVNW_RUN_COMMAND, PROPERTIES_JAR, SQL_DROP_HANDOFF, STAFF_INFO_FILE } from "./login-snippets";
import { ORDER_REQUEST_FILE_V8, SNACK_FILE_V6 } from "../unit3-week10/validation-snippets";

/** The two steps, at the end of Part 1, that put a fixed jar into the handoff folder and the rehearsal folder; every message that sends the student to change a file points to them by these names. */
const JAR_BUILD_STEP = "Only if you changed any file under src in this lesson";
const JAR_REPLACE_STEP = "Only if you built the jar again in this lesson";
const AFTER_FIX = `  When the whole checkpoint passes, do the steps called  ${JAR_BUILD_STEP}  and  ${JAR_REPLACE_STEP}:  the jar you hand in was built before this lesson and still has the fault you fixed.`;

/** What a student sees when the search task fails: the lines the searches look for, and the finished files. */
const SEARCH_SOLUTION = [
  "// ---- AuthWall.java: the wall reads the decoded address (one getServletPath, no getRequestURI) ----",
  AUTH_WALL_V6,
  "// ---- LoginController.java: no System.out in this file ----",
  LOGIN_CONTROLLER_V6,
  "// ---- StaffInfo.java: the record that goes out has no hash; no page names password_hash ----",
  STAFF_INFO_FILE,
  "# ---- src/main/resources/application.properties: no spring.datasource line (those are in the file beside pom.xml) ----",
  PROPERTIES_JAR,
].join("\n\n");

const REQUEST_SOLUTION = [
  "// ---- AuthWall.java: the rule table (who may call which method and path) ----",
  AUTH_WALL_V6,
  "// ---- the wall must read the decoded address, as in the file above. The old line that read the raw address must be deleted, not left as a comment: a search counts a comment line too ----",
  "// ---- OrderRequest.java: the quantity rule of Week 10. Without it an order with quantity 0 (the order address is open to visitors) is written, and the line has to cancel it ----",
  ORDER_REQUEST_FILE_V8,
].join("\n\n");

/** The manager line's checks: the record that goes out, the sign-in controller (/api/me answers only username and role), the account rules (bad role, 400) and the snack rules (empty snack, 400). */
const MANAGER_SOLUTION = [
  "// ---- StaffInfo.java: what goes out has only username and role ----",
  STAFF_INFO_FILE,
  "// ---- LoginController.java: /api/me answers only username and role ----",
  LOGIN_CONTROLLER_V6,
  "// ---- AccountController.java: the account rules (the role must be manager or cashier; a bad one answers 400 and makes no account) ----",
  ACCOUNT_CONTROLLER_V5,
  "// ---- Snack.java: the snack rules a manager's empty snack must reach (a refusal with 400) ----",
  SNACK_FILE_V6,
].join("\n\n");

export const lesson10: DayPlan = {
  day: "Day 5",
  focus: "The audit of the whole unit by search and by request, the long self-audit, and the hand-in of the copy that runs from the jar",
  warmupGame: {
    kind: "quest",
    id: "warmup-audit-unit",
    title: "🔎 Warm-up: how do you prove something is not there?",
    intro: "Ten lessons ago the canteen answered anybody. Now it holds sign-ins, a wall, roles and a folder to hand over. How do you know nothing was left behind?",
    missions: [
      mission(
        "You want to be sure no line of your Java prints a sign-in word. A friend says: the tests pass, so it is fine. What proves it better?",
        "A test shows something works when you try it. What shows that something is not there at all?",
        mc(
          "What is the better proof?",
          "A search of all the files for the thing, which finds nothing",
          ["A test that passes", "The app starting"],
          "A search looks at every file, including the ones nobody ran. Passing tests only look at what they try.",
        ),
      ),
      mission(
        "You want to know that a stranger is refused where they should be, and not refused where they should not be. What do you send?",
        "Think of a list of requests with the answer you expect to every one, decided before you send it.",
        mc(
          "What is a good audit by request?",
          "A list of requests as a stranger, each with the answer you predicted, and a check that every answer matches",
          ["One request, once", "Only the pages that you can click"],
          "A wall is judged by what it answers, not by what the pages show.",
        ),
      ),
      mission(
        "At the end of the lesson you hand in a screenshot of the copy you handed over. What would make a screenshot a poor proof?",
        "What could it show that is not the copy you handed over, or that must never be shown?",
        mc(
          "What must NOT be in the screenshot?",
          "Your settings file with your MySQL password, and any sign-in word",
          ["The address bar", "The terminal that says Started"],
          "Close the settings file before the screenshot. The proof is the answers, not the secrets.",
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
      title: "🛠️ Part 1 · Real lab: audit the whole unit",
      intro:
        "You will audit your class copy two ways: by searching the files, and by sending requests. Write each number or answer in your notes. Do the searches in VS Code with your class project open: press Ctrl+Shift+F and, under the search box, open the files-to-include box (click the three dots) and type the folder or file the step names. Where a step names a folder, type its whole path starting with src: the folder target holds built copies of your files, and a search that is not limited to src would count them too.",
      missions: [
        mission(
          "No word is printed by the sign-in code. Search for the text  System.out  with the files-to-include box set to  LoginController.java  (the file that checks and changes words). Write what the search panel says: the number of results.",
          "A line that prints a word, or anything built from one, puts it in the terminal, and logs get copied and kept. A search finds it even in a method you never ran. Print lines you added elsewhere for your own tests are not part of this search.",
          mc(
            "Why is a search a better audit here than running the app?",
            "It looks at every file, including methods you never called, so it can prove that something is not there at all",
            ["It is faster to type", "It runs the tests"],
            "If a print exists anywhere, the search shows it.",
          ),
        ),
        mission(
          "The wall reads the right address. Open the search again with the files-to-include box set to  AuthWall.java.  Search for  getServletPath  and write the number of results; then search for  getRequestURI  and write that number too. A search counts a comment line too, so an old line left as a comment must be deleted. (ApiErrors.java also uses getRequestURI, for the path in every refusal: that is a different file and not the wall.)",
          "Lesson 3's trap: the raw address still holds ;x=1 and %73, which slip past the wall. getServletPath is already decoded.",
          mc(
            "Which of the two should the wall use, and why?",
            "getServletPath, because it is the address Spring matched, with the tricks already removed",
            ["getRequestURI, because it is longer", "Either: they are the same"],
            "The wall must look at the same address the router looks at.",
          ),
        ),
        mission(
          "No hash in a page. Search for  password_hash  with the files-to-include box set to  src/main/resources/static.  Write the number of results. Then search the Java files (box set to  src/main/java)  and write in how many FILES it appears.",
          "The hash column is read in the repository and the account records. No page and no answer should hold the name.",
          mc(
            "Which files may mention the stored form of a password?",
            "Only the few Java files that read and write the staff table, and none of the pages",
            ["Every page that shows a name", "The README"],
            "The fewer places know the stored form, the fewer places can leak it.",
          ),
        ),
        mission(
          "No database setting inside src. Search for  spring.datasource  with the files-to-include box set to  src.  Write the number of results. Then open the file next to pom.xml and see that the lines are there: that file is outside src and never goes into the jar.",
          "Lesson 7 moved the database lines out of the jar. A search of src finds out if one came back.",
          mc(
            "Where does the database password live now?",
            "In the file next to pom.xml in your project: outside src and outside the jar",
            ["Inside the jar", "In setup.sql"],
            "The jar and the handoff folder hold no real password.",
          ),
        ),
        mission(
          "Now by request, as a stranger. Open localhost:8080/login.html (your class copy), press F12 → Console and run this line. It sends a list of requests without your cookie and checks each answer against what it should be. It also reads the order list before and after, so that it can clean up. It writes nothing. (If a rule of your app is missing and one request does make an order, the line cancels that order again and says so.) Write what it says:\n\n" +
            AUDIT_STRANGER,
          "every_answer_as_expected should be true. If not, first_surprise names the first request that answered something else.",
          mc(
            "Why does the line send empty requests to the snack addresses and an order for snack 90 with quantity 0?",
            "So that a missing wall shows as a different status, and none of those requests is a real snack or order: the one request that could still be written is cancelled again by the line",
            ["To fill the table", "To sign in"],
            "An audit must not leave harm behind. An empty or invalid request proves the wall without writing, and the line cleans up the one request an app without its rules would accept.",
          ),
        ),
        mission(
          "As a manager. Sign in as your manager on localhost:8080/login.html (your own account from the lessons; forgot your word? see the step called  Only if you ever forget this word  in Lesson 6), open staff.html, press F12 → Console and run this line. It only reads and tries refusals: a made-up role and an empty snack. (If the role rule is missing and the account checkaudit gets made, the line removes it again and says so.) Write what it says:\n\n" +
            AUDIT_MANAGER,
          "If it says to sign in as a manager first, do that and run the line again. no_account_made should be true: the bad role was refused.",
          mc(
            "Why does it try a bad role and an empty snack?",
            "To show that the refusals still answer 400 for a signed-in manager, with nothing changed",
            ["To change the password", "To make an account"],
            "Refusals are part of the contract: they must keep refusing.",
          ),
        ),
        mission(
          "Catch a mistake. In AuthWall.java change the word  getServletPath  to  getRequestURI  (the wall now reads the raw address). Stop the app first (the red square in VS Code's bar, or Ctrl+C in its terminal, and Y and Enter if it asks  Terminate batch job (Y/N)?, until the prompt comes back), start your class app the way you have since Lesson 7 (the Run button, or the command below in a terminal opened in your project folder; never the jar, which does not see new edits):\n\n" + MVNW_RUN_COMMAND + "\n\nThen run the stranger line again. Write the first_surprise it names. Then change the line back by editing it (never by commenting the wrong one out), stop the app, and start it again the same way.",
          "The line sends  /api/staff;x=1/snacks  too. A wall that reads the raw address answers 200 to it.",
          mc(
            "Which request exposed the broken wall?",
            "The one with ;x=1 in the address: the broken wall did not recognise it as the staff address",
            ["The menu request", "The order request"],
            "An audit that cannot fail proves nothing. Now you have seen this one fail.",
          ),
        ),
        paste(
          "Write Part 1 into notes.md: the four searches and what each number says, what the two request lines checked, and what the broken wall showed. Do not write a sign-in word or any part of application.properties.",
          "Write it in your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-audit-unit",
      title: "🧪 Part 1 · Checkpoint: the whole unit, audited",
      intro:
        "The first task is the numbers of your searches. The other two run in the console of your class copy on localhost:8080. They send only made-up practice words, never yours. If a rule of your app is missing, they may make one order, one account or one empty snack for a moment: they remove only that one, and say what they did in their answer.",
      tasks: [
        {
          goal: "Run the searches of the lab again. Then paste ONE line of JSON with five numbers, in this form: {\"print_lines\":\"N\",\"wall_reads_servlet_path\":\"N\",\"wall_reads_raw_address\":\"N\",\"hash_in_pages\":\"N\",\"datasource_lines_in_src\":\"N\"}. Replace each \"N\", quotes and all, with a number: print_lines is the results of the System.out search in LoginController.java only, wall_reads_servlet_path and wall_reads_raw_address are the results of the two searches in AuthWall.java, hash_in_pages is the results of the password_hash search in the static folder, and datasource_lines_in_src is the results of the spring.datasource search in src.",
          checks: [
            { is: "object", message: "This should be one JSON object with five numbers, like the form above." },
            { types: { print_lines: "number", wall_reads_servlet_path: "number", wall_reads_raw_address: "number", hash_in_pages: "number", datasource_lines_in_src: "number" }, message: "Every N must be replaced with a number, written without quotes." },
            { path: "print_lines", equals: 0, message: "LoginController.java prints something. A line there that prints a word, or anything built from one, is a leak into the terminal: open the result in the search panel, delete that line, restart and search again." + AFTER_FIX },
            { path: "wall_reads_servlet_path", equals: 1, message: "AuthWall.java should read the address with getServletPath. Search that file for the word again and write the number of results your search shows." + AFTER_FIX },
            { path: "wall_reads_raw_address", equals: 0, message: "The wall reads the raw address with getRequestURI, or an old line is left as a comment: a search counts it too, so delete it. Change the wall to getServletPath, so ;x=1 and %73 do not slip past it." + AFTER_FIX },
            { path: "hash_in_pages", equals: 0, message: "A page names password_hash. No page should know the stored form of a password: remove it." + AFTER_FIX },
            { path: "datasource_lines_in_src", equals: 0, message: "A spring.datasource line is inside src, so it goes into the jar with your password. Move it to the file next to pom.xml." + AFTER_FIX },
          ],
          hint: "Search with the files-to-include box set to the folder or file named in the form, and read the number the panel shows.",
          solution: SEARCH_SOLUTION,
          example: EXH2.r10Counts,
          explain: "A search can prove that a line is there and, just as well, that it is not: the audit is the habit of asking.",
        },
        {
          goal: "On localhost:8080/login.html of your class copy, press F12 → Console and run this line. Paste what it copies.",
          command: AUDIT_STRANGER,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reached_the_app", equals: true, message: "The line did not get an answer. Is your class copy running, and are you on a page of localhost:8080?" },
            { path: "every_answer_as_expected", equals: true, message: "A request answered differently from what a stranger should get. first_surprise names it: is it a wall that is missing, a wall that guards one path only, or an address the wall reads wrongly?" + AFTER_FIX },
            { path: "refusals_have_the_five_keys", equals: true, message: "Every refusal should have the five keys timestamp, status, error, message and path, from your one advice class." + AFTER_FIX },
            { path: "wall_sentence_is_sign_in_first", equals: true, message: "The wall's sentence should be  Sign in first  for every refused request." + AFTER_FIX },
            { path: "me_sentence_is_not_signed_in", equals: true, message: "GET /api/me answers its own sentence,  Not signed in,  to a stranger." + AFTER_FIX },
            { path: "nothing_left_behind", equals: true, message: "The line made something because a rule that should refuse it is missing, and it could not take it back. Read say, cancel what it names, and put the rule back (the quantity rule of Week 10)." + AFTER_FIX },
          ],
          hint: "If first_surprise names a GET or a POST, open the rule table in AuthWall.java and look for that method and address. After a change, restart your class copy and run the line again.",
          solution: REQUEST_SOLUTION,
          example: EXH2.r10Stranger,
          explain: "Every stranger's request got the answer it should.",
        },
        {
          goal: "Sign in as your manager on localhost:8080 (forgot your word? see the step called  Only if you ever forget this word  in Lesson 6), open staff.html, press F12 → Console and run this line. Paste what it copies.",
          command: AUDIT_MANAGER,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "signed_in_as_a_manager", equals: true, message: "Sign in as a manager on localhost:8080/login.html first, then run the line again. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
            { path: "me_keys", equals: "username,role", message: "GET /api/me should answer exactly username and role: nothing about the stored password." + AFTER_FIX },
            { path: "every_account_has_only_name_and_role", equals: true, message: "The accounts list should show only username and role for every account." + AFTER_FIX },
            { path: "no_hash_in_any_answer", equals: true, message: "A hash or password_hash came back in an answer. Keep the record that goes out free of it." + AFTER_FIX },
            { path: "summary_status", equals: 200, message: "A signed-in manager should be able to read the summary. Look in the rule table of AuthWall.java: is its address walled for a manager, or does a rule above it refuse?" + AFTER_FIX },
            { path: "manager_reaches_the_snack_rules", equals: true, message: "A manager's empty snack should reach the rules of the snack record and be refused with a 400." + AFTER_FIX },
            { path: "bad_role_status", equals: 400, message: "A made-up role should answer 400 from the account rules." + AFTER_FIX },
            { path: "no_account_made", equals: true, message: "An account was made by a bad request. The refusal must write nothing: put the role rule back. If say says the line could not remove the account, remove checkaudit on accounts.html." + AFTER_FIX },
            { path: "nothing_left_behind", equals: true, message: "The line made something that is still there. Read say, remove what it names, and put the missing rule back." + AFTER_FIX },
          ],
          hint: "If this says to sign in first, sign in as owner or your own manager. The line only reads and tries refusals.",
          solution: MANAGER_SOLUTION,
          example: EXH2.r10Manager,
          explain: "A signed-in manager sees names and roles and nothing else, and every refusal still refuses.",
        },
      ],
    },
    {
      kind: "quest",
      id: "p1-replace-jar",
      inline: true,
      title: "🛠️ Part 1 · Only if you fixed your code: replace the jar",
      intro: "The jar in canteen-handoff and the one in the rehearsal folder were built before this lesson. A fix you made in this lesson is in your project, but not in those jars. Skip both steps if you changed nothing under src. Do them again, every time, whenever a file under src changes later in this lesson: a fix in the project reaches the running copy only through a new jar.",
      missions: [
        mission(
          JAR_BUILD_STEP + " (a change you made and took back in the step Catch a mistake does not count): build the jar again. Stop your class copy first (the red square in VS Code's bar, or Ctrl+C in its terminal, and Y and Enter if it asks  Terminate batch job (Y/N)?, until the prompt comes back). Then, in a terminal opened in your project folder, run this and wait for BUILD SUCCESS:\n\n" +
            MVNW_PACKAGE_COMMAND +
            "\n\nIf you changed nothing under src, skip this step and the step called  " + JAR_REPLACE_STEP + "  and carry on with Part 2. Repeat this step whenever a file under src changes later in this lesson.",
          "A build cannot replace a jar that is still running, and the class copy must be stopped before the build. If it ends in BUILD FAILURE, read the first red line: it names the file and the line of your Java.",
        ),
        mission(
          JAR_REPLACE_STEP + ": put the new jar into both folders. If a cmd window of the rehearsal copy is open, stop it first: click its title bar, press Ctrl+C, and press Esc then Ctrl+C again if the prompt does not come back (Windows keeps a running jar open). Copy the new jar from your project's target folder (the file ending in just .jar) over the old one in canteen-handoff and in the rehearsal folder (Replace the file in the destination). If you stopped the rehearsal copy, start it again with its java -jar command from the rehearsal folder. Start your class copy again. Then carry on. Repeat this step whenever a file under src changes later in this lesson.",
          "canteen-handoff and the rehearsal folder must hold the same jar. If the rehearsal copy was not running, the step called  Start the copy  in Part 2 starts it from the new jar.",
        ),
      ],
    },
    ...lesson10Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four hand-ins that would not pass",
      intro: "Each patient is a real failure of the hand-in. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student's answer from the hand-in line says  signed_in_as: owner  and  manager_only_status: 200.",
          "Which account did she sign in with, and what role does it have?",
          mc(
            "What is wrong?",
            "She is signed in as the starter manager: the hand-in needs her own cashier account, which gets the 403",
            ["The wall is broken", "The jar is old"],
            "A manager may do the manager-only thing, so no 403 comes out. Sign out and sign in as your own cashier.",
          ),
        ),
        mission(
          "Patient 2. A student's answer says  this_is_the_handed_over_copy: false.",
          "Which port is the page on?",
          mc(
            "What happened?",
            "She ran the line on her class copy (port 8080), not on the copy that runs from the jar in the rehearsal folder (port 8081)",
            ["The line is wrong", "MySQL is off"],
            "The line asks for snack 90, which only the class ledger has. The handed-over copy answers 404 to it.",
          ),
        ),
        mission(
          "Patient 3. A student's screenshot shows the VS Code tab of application.properties next to the console.",
          "What is in that file?",
          mc(
            "What should she do?",
            "Close that tab and take the screenshot again: the file holds her MySQL password",
            ["Nothing: nobody reads screenshots", "Cover it with a sticker on the screen"],
            "A screenshot is copied and kept. A password never goes into one.",
          ),
        ),
        mission(
          "Patient 4. The answer of the hand-in line is  {\"reached_the_app\":false,…}.",
          "What does reached_the_app say about the page?",
          mc(
            "What is the first thing to check?",
            "That the copy is running (the terminal shows Started CanteenWebApplication) and that the page is on localhost:8081",
            ["The roles", "The README"],
            "When the line cannot reach the app, nothing else it says means anything.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'Before I hand in a screenshot I check …'.",
          "Patients 1 and 2 are both about which account and which copy the page is signed in to.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own finish",
      intro: "Make it your own. These are optional. Keep every checkpoint of this lesson passing and keep other files out of canteen-handoff.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) reach your copy from a phone on the same Wi-Fi: in cmd run ipconfig, read the IPv4 line, allow Java through the firewall if Windows asks, and open  http://YOUR_ADDRESS:8081  on the phone (a school network may block it, and nothing needs it). Then undo it: Windows Security → Firewall & network protection → Allow an app through firewall → Change settings → remove Java. Until then the class app can be reached from the network; (2) invent three more requests for the stranger's list, write the answer you predict for each, and run them in the console; (3) write in notes.md the five things you would tell a person who takes over your canteen, in the order they will need them.",
          hint: "Idea 1: if the phone cannot open the address, the network or the firewall is blocking it. The copy on your computer is still fine.",
        },
        paste("Paste what you tried: what you did, what you saw, and what it taught you.", "A few sentences is enough.", "Paste what you tried and what it taught you"),
      ],
    },
    {
      id: "self-audit-2",
      title: "🔍 Audit your own work",
      steps: [
        "Open your class copy and the copy that runs from the jar, and mark each line ✅ or ❌ honestly, by doing it, not from memory. Things that change data use accounts you made, and you remove them afterwards. The lines are in order of Lessons 1 to 10.",
        "Before the lines that read your ledger: the setup.sql runs of the last lessons may have left a SQLTools connection inside the handoff schema, and SQLTools does not promise which connection runs your next query. In the SQLTools side bar disconnect your ledger connection and connect it again: that starts it fresh on your class database. Then run this and check that it shows Kutsinta, a snack that only your class ledger has:\n\nSELECT snack_id, name FROM snacks WHERE snack_id = 90;\n\nIf it does not, disconnect and connect again.",
        "Lesson 1. pom.xml has spring-security-crypto, PasswordConfig gives the app one BCrypt encoder, and the staff table holds only hashes (the first four characters of every hash are the same, and none of them is a word).",
        "Lesson 2. A wrong password and an unknown username get the same 401 sentence, nothing answers a hash, and the session is a cookie the browser sends back by itself.",
        "Lesson 3. One interceptor, registered in a WebMvcConfigurer, refuses with  Sign in first  in the five keys, and it reads getServletPath, so ;x=1 and %73 do not get past it.",
        "Lesson 4. A signed-out customer can read the menu and place an order; a signed-out request to write a snack or change an order is refused with 401. To prove the order by doing it, sign out, place one order on order.html, then sign in again and cancel that order on orders.html, so that the ledger line below stays true.",
        "Lesson 5. A cashier gets 403  Only a manager can do this  from the console even though the page hides the buttons, and a signed-in manager cannot remove the account they are signed in with.",
        "Lesson 6. A wrong old word answers 403, a short new word 400, the old word stops working after a change (prove it with the line of the Lesson 6 checkpoint: make the test account checkchange as that lesson says, run the line signed in as it, and remove the account on accounts.html afterwards, signed in as your manager: forgot the word? see the step called  Only if you ever forget this word  in Lesson 6; do not change your own word to test it), and a search finds no print of a word and no hash in any page.",
        "Lesson 7. The jar runs with java -jar, the pages are inside it, and no spring.datasource line is left in the file inside src. Do not start the project's jar now: the class copy holds its port and the rehearsal copy holds the other, so a third start says the port is already in use. The rehearsal copy that is running right now was started with java -jar from a folder: that proves this line.",
        "Lesson 8. setup.sql makes every table in an empty schema named canteen_handoff, the only account it makes is the starter account, owner, and the word of that account has been changed (the cashier account you made in Part 2 of Lesson 10 is yours: it is not in setup.sql).",
        "Lesson 9. The README starts with a step that tells the reader where to open the terminal, and I followed it alone in a fresh folder, on another port, with the class copy running.",
        "Lesson 10. The stranger's request list and the manager's request line both say everything is as expected, and the four searches of the lab find what they should.",
        "My work folder, canteen-work, has no leftover copy of a jar or of my settings: no inside-before.zip, no inside-after.zip, no folder named inside-before or inside-after, no look-inside.zip, no folder named look-inside, no folder named jar-trial, canteen-try, nojar or nosettings, and no folder you extracted a copy of the jar into when you looked inside it without tar. The folder rehearsal is still there: you need it for the hand-in below, and you delete it in the hand-in. Only canteen-handoff, which holds no password, stays at the end.",
        "My canteen-handoff folder holds the jar, the template with its placeholders, setup.sql and README.txt, and no real password and no real sign-in word is in any of them.",
        "Everything from Weeks 5 to 10 still works when I am signed in as a manager: menu.html, order.html, orders.html, add-snack.html, special.html, staff.html and every GET, POST, PUT and DELETE I built.",
        "My ledger has no leftovers: no account named check…, no test snacks, no order I placed only to test (the one of the Lesson 4 line is cancelled), and Kutsinta is on the menu at price 10.",
        "My notes.md has the story of Lesson 1 (a word hashed twice), Lesson 2 (two versions of the sign-in), Lesson 3 (two walls), Lesson 6 (the change method), Lesson 7 (the password inside the jar), Lesson 9 (the missing step) and this audit.",
        "For every ❌: fix it now. Everything you need is in Lessons 1 to 10, and the time is yours. If a fix changes any file under src, do the steps called  " + JAR_BUILD_STEP + "  and  " + JAR_REPLACE_STEP + "  in Part 1 of this lesson again, so the jar you hand in has the fix, and check that line again.",
      ],
      tip: "Not sure how to fix a ❌? Go back to where it came from: hashing and the staff table → Lessons 1 and 2. The wall and the rule table → Lessons 3 and 4. Roles and accounts → Lesson 5. Changing a word and searching for leaks → Lesson 6. The jar and the settings → Lesson 7. setup.sql and the folder → Lesson 8. The README → Lesson 9.",
      submit: "Paste the list with your ✅/❌ marks (never any part of application.properties, never a sign-in word), and for each ❌ you fixed, one line on what was wrong",
    },
    {
      kind: "upload",
      id: "screenshot-handoff",
      title: "📸 Hand in: the copy you handed over, running from the jar",
      intro: "Proof that the folder you made runs by itself from the jar, on a database made only by setup.sql, with an account of your own, and that its wall refuses a stranger and a cashier.",
      steps: [
        "The rehearsal copy from Part 2 should still be running: find its terminal and keep it visible. If you closed it, start the copy again as the README says: a terminal opened in the rehearsal folder, then the java -jar line. Wait for  Started CanteenWebApplication.",
        "Open localhost:8081/login.html and sign in with the account you made on this copy in Part 2: the name you chose for yourself, a cashier (if you forgot its word, the hint of the step Make your own account on this copy in Part 2 of this lesson says how to make it again). The bar must read  Signed in as  and that name, then  (cashier).",
        "Open localhost:8081/staff.html, press F12 → Console, paste the hand-in line of Part 2, and press Enter. Its answer should show  signed_in_as  with your name,  manager_only_status 403  and  signed_out_status 401.  If it does not, read the clinic patients first.",
        "Arrange the screen: the page with the bar that shows your name, the terminal with  Started CanteenWebApplication,  and the console with the line's answer next to them. Never include a sign-in word. Close the application.properties tab in VS Code and any other window that shows your MySQL password BEFORE the screenshot. The first lines of the terminal show your Windows account name and a folder path. They are not a secret, but they are your name: scroll the terminal or resize the window so those lines are not in the picture.",
        "Press Windows+Shift+S. The screen goes dim and a small bar appears at the top: choose its full-screen option (or drag a rectangle over the whole screen), so the whole screen is captured.",
        "The picture goes to the clipboard, and on many Windows 11 computers it is also saved in Pictures → Screenshots. If you cannot find it there, open Paint (press the Windows key, type Paint, press Enter), press Ctrl+V, then Ctrl+S, and save the picture in Pictures.",
        "Upload the picture below.",
        "When the picture is uploaded, stop the copy: click its window's title bar, press Ctrl+C and wait until the prompt comes back.",
        "Close every cmd window you opened in that folder, each with its X. Windows will not delete a folder while a window is still open in it, and says  Folder In Use.",
        "Delete the folder rehearsal for good: select it and press Shift+Delete, then confirm when Windows asks. Do not keep it: its application.properties holds your real MySQL password. canteen-handoff stays, because it holds none.",
        "Only if the folder rehearsal went to the Recycle Bin instead (you used right-click → Delete): open the bin, select only that item, press Delete and confirm. Leave everything else in the bin alone. Otherwise skip this step.",
        "Now look at canteen-work: only canteen-handoff should be left of everything this unit made, and the folder rehearsal should not be in the Recycle Bin either.",
        "One last thing, after the screenshot: remove the handoff database. It holds the stored forms of two words you chose, and the setup.sql in canteen-handoff can build it again whenever someone needs it. In SQLTools run this on its own, in queries.sql and never in setup.sql:\n\n" +
          SQL_DROP_HANDOFF +
          "\n\nThen disconnect and connect your ledger connection again in the SQLTools side bar: a connection may still be inside the schema you just dropped. Run this to check that it shows Kutsinta, a snack that only your class ledger has:\n\nSELECT snack_id, name FROM snacks WHERE snack_id = 90;\n\nThen run this, and check that canteen_handoff is not in the list:\n\nSHOW DATABASES;",
      ],
      proves: "that the copy of the canteen you handed over starts from a jar in a folder, answers from a database made only by setup.sql, shows an account that only you chose, answers a cashier's manager-only request with 403 and a stranger's request with 401, and shows no password: the whole of Unit 3 in one picture.",
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-whole-unit",
    title: "⚔️ Boss battle: The Last Leftover",
    intro: "The Last Leftover hides in a file, a folder or a screenshot. Search it out.",
    boss: { name: "the Last Leftover", emoji: "🧹" },
    questions: [
      bq("How do you prove the sign-in code prints no word?", "A search of LoginController.java for the print finds nothing", ["The tests pass", "The app starts"], "A search looks at every file; a test only at what it runs."),
      bq("Which address should the wall read, and why?", "getServletPath: it is the address Spring matched, with ;x=1 and %73 already resolved", ["getRequestURI: it is the raw one", "Either"], "The wall must read what the router reads."),
      bq("A stranger's request list answers 200 where it should answer 401. What do you look at?", "The rule table: is that method and path guarded, and does the wall read the right address", ["The pages", "The README"], "The wall is the code, not the page."),
      bq("Why do the audit lines send empty or invalid bodies?", "So that a missing wall shows as another status, and the line cancels the one request that could still be written", ["To save time", "To sign in"], "An audit must never do harm."),
      bq("A cashier presses nothing but sends a manager-only request from the console. What comes back?", "403 Only a manager can do this", ["200", "401 Sign in first"], "The page only hides buttons. The wall is in the app."),
      bq("Why does the hand-in need your own cashier account and not the starter manager?", "A manager may do manager-only things, so no 403 would come out", ["Cashiers are faster", "Managers cannot sign in"], "The 403 is the proof of the role rule."),
      bq("What must never appear in the hand-in screenshot?", "Your settings file, your MySQL password and any sign-in word", ["The address bar", "Started CanteenWebApplication"], "Close the settings file first."),
      bq("Why does the hand-in run the line on port 8081 and not 8080?", "8081 is the handed-over copy from the jar; 8080 is the class copy", ["8081 is faster", "8080 is blocked"], "The line asks for snack 90: only the class ledger has it."),
      bq("Where does the real database password live after the unit?", "In the file next to pom.xml in your project, and in no folder you hand over", ["In the jar", "In setup.sql"], "Real secrets stay on your machine."),
      bq("Reaching the app from another machine is part of the hand-in?", "No: it is an optional idea only", ["Yes, it is the first thing to do", "Yes, if you have a phone"], "A school network may block it, and nothing needs it."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of this Day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what is an audit by search and an audit by request, and what does each prove that the other does not?",
      "Which search or request line of this lesson caught the most important thing, and why?",
      "What does the folder you hand over hold, what does it NOT hold, and why?",
      "Which hand-in mistake of the clinic would be the easiest one for you to make, and what would tell you?",
      "Which lesson of the unit changed how you think about a password, and how?",
      "What surprised you or broke in this unit, and why it happened.",
      "One question you still have.",
    ],
    note: "Your canteen now has sign-ins, a wall, roles, a jar, a database someone else can make, and a README that survived a rehearsal. Never write a sign-in word or your MySQL password in notes.md.",
  },
};
