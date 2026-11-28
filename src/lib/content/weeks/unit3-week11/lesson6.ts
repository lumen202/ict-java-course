// unit3-week11 · Lesson 6 — change your own sign-in word: PUT /api/me/password with Bean Validation, the session timeout, an audit by search
//
// Starts from stage L5P2 (roles, accounts, pages that hide what a cashier cannot do); ends at L6 (Part 2 ends at L6P2). Stages and traps are in
// login-snippets.ts: L6A (first version, no @Valid on the body), L6B (the new word is hashed and never saved: the old word keeps working),
// L6C (a debugging line prints both words), L6D (a broader rule for /api/me sits above the password rule in the wall), L6E (the final app with the old-word
// comparison deleted from the change method: the console lines that send a wrong old word must say so when it is accepted). Observed on a real Spring Boot 4.1.1 + MySQL 8.0
// build (headless Chrome, 2026-11-21); the captures are in captured-handoff.ts, made by script from these stages.
//  - L6A: a wrong old word with a 3-letter new word answers 403 "Old password is wrong" (nothing asks about the new word), and so does a body with
//    no fields at all; with the RIGHT old word, a 3-letter new word is accepted (204): the rules on the record do nothing without @Valid.
//  - L6: the same two requests answer 400 "new_password must be 8 to 72 keyboard characters (no accents)" and, for no fields,
//    "new_password must be 8 to 72 keyboard characters (no accents); old_password must not be blank". Validation runs before the old-word check.
//    A wrong old word with a good new word is 403 "Old password is wrong" (403 and not 401: api.js sends every 401 to the sign-in page). A change
//    answers 204, the old word then answers 401 on POST /api/login and the new one 200; the session that changed it stays signed in; a signed-out
//    request answers 401 "Sign in first".
//  - The rules on PasswordChange, on the real app: a new word of eight spaces answers 400 "new_password must not be only spaces" (three spaces: that sentence after the
//    length sentence, joined with "; "); an old word of "" or of spaces answers 400 "old_password must not be blank" before the old-word check; the search counts in
//    LoginController.java are @Valid 2, @Pattern 2, @NotNull 1.
//  - L6E: a wrong old word answers 204 (the new word is saved); the round-trip line's wrong_old_status says 204, and the change-page line, which runs only as the test
//    account, stops after the first try and says in plain words that the account's word is now the practice word.
//  - L6B: the change answers 204 and nothing changes: the old word still signs in and the new one is refused.
//  - L6C: the terminal prints one line per request, with both words in it ("changing checkchange: wrong-word-1 to check-practice-2").
//  - L6D (a rule that answers "anyone" for everything under /api/me, above the password rule): a signed-out change request is answered by the method itself: 401 "Not signed in" (not "Sign in first"). With no password rule at all the last line of whoMay (a write nobody named needs a sign-in) already refuses it with "Sign in first".
//  - Session timeout: the default is 30 minutes of idleness; with 1m a session still answered at 45 s of idleness and was gone at 70 s.
//    A restart signs everybody out.
// No video: the transcripts that could be read are about Spring Security's filter chain or an IDE other than VS Code (see the log).

import type { DayPlan } from "../../types";
import { lesson6Part2 } from "./lesson6-part2";
import { EXH, PREVH } from "./captured-handoff";
import { CHANGE_FIRST_TRY, CHANGE_ROUND_TRIP, STILL_SIGNED_IN } from "./handoff-commands";
import { mc, mission, paste, bq } from "../unit3-week10/helpers";
import { codeBlock } from "@/lib/task-text";
import {
  AUTH_WALL_PASSWORD_BLOCK,
  CHANGE_PASSWORD_IMPORT_LINES,
  CHANGE_PASSWORD_METHOD_V6A,
  CHANGE_SIGNATURE_NEW,
  LOGIN_CONTROLLER_V6,
  PASSWORD_CHANGE_RECORD,
  SESSION_TIMEOUT_LINE,
  SESSION_TIMEOUT_SHORT,
  STAFF_ACCOUNT_FILE,
  STAFF_INFO_FILE,
  STAFF_REPOSITORY_V6,
  STAFF_REPOSITORY_METHOD_PASSWORD,
} from "./login-snippets";

/** What a student sees when the lab goes wrong: the Java for every check of the round-trip line (the repository method, the finished controller, the wall). */
const ROUND_TRIP_SOLUTION = [
  "// ---- StaffRepository.java (add inside the class) ----",
  STAFF_REPOSITORY_METHOD_PASSWORD,
  "// ---- LoginController.java: the finished file ----",
  LOGIN_CONTROLLER_V6,
  "// ---- AuthWall.java: in whoMay, after the orders rule ----",
  AUTH_WALL_PASSWORD_BLOCK,
].join("\n\n");

export const lesson6: DayPlan = {
  day: "Day 3",
  focus: "Change your own sign-in word: one address, rules that are really checked, a session that ends, and a search that proves no word leaks",
  warmupGame: {
    kind: "quest",
    id: "warmup-own-word",
    title: "🔎 Warm-up: who may change a sign-in word?",
    intro: "Every staff member will want a new word one day. Before you write the address, decide what it must ask for.",
    missions: [
      mission(
        "Open localhost:8080/staff.html while you are signed in and read the bar at the top. Write what it lets you do about your own sign-in word.",
        "Look at the links and buttons in the bar. Is there one about a word?",
        mc(
          "What can a signed-in person do about their own word right now?",
          "Nothing: the bar has no way to change it, and the app has no address for it",
          ["Change it on accounts.html", "Press Sign out twice"],
          "A manager can add and remove accounts. Nobody can change a word yet: this lesson adds that.",
        ),
      ),
      mission(
        "Think of someone who walks up to a signed-in computer in the canteen office and changes the word. What should the app ask for before it accepts a new one?",
        "The person at the keyboard is signed in already. What would only the real owner of the account know?",
        mc(
          "What must the app ask for besides the new word?",
          "The old word: being signed in is not enough, because anyone can sit down at a signed-in screen",
          ["The username again", "A longer new word"],
          "If a stranger at an open screen could change the word, the real owner would be locked out.",
        ),
      ),
      mission(
        "A new word of one letter is a bad word. Where should the app refuse it: in the page, or in the app?",
        "Remember Week 10: a page can be skipped by anyone who sends the request from the console.",
        mc(
          "Which refusal can you rely on?",
          "The app's: the page is only a convenience, and a request from the console never meets it",
          ["The page's", "Neither, a short word is fine"],
          "Rules belong in the app, as in Week 10. The page may repeat them to be kind, never to be safe.",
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
      title: "🛠️ Part 1 · Real lab: PUT /api/me/password",
      intro:
        "You will add the address that changes your own word. You build it twice: a first version that looks right and is not, then the finished one. Restart the app after every change to a .java file or to application.properties. A restart signs everybody out, so sign in again afterwards. Use only the made-up practice words from the lesson in the console lines.",
      missions: [
        mission(
          "The table method first. Open StaffRepository.java. Inside the class, after the remove method, add this method. It saves a hash for one username:\n\n" +
            STAFF_REPOSITORY_METHOD_PASSWORD,
          "A red error under JdbcClient or a name means the method went outside the class (after the last closing brace). It goes inside, before the final }.",
          mc(
            "Why does setPasswordHash take a hash, and not the new word?",
            "The controller hashes the word first, so the table only ever sees a hash",
            ["Hashes are shorter to save", "MySQL cannot store words"],
            "The word never reaches the repository, so nothing in the SQL can print or save it.",
          ),
        ),
        mission(
          "The first version of the address. Open LoginController.java. Add these three imports at the top:\n\n" +
            CHANGE_PASSWORD_IMPORT_LINES +
            "\n\nThen, inside the class, under the LoginRequest record, add this record. It carries the two words and the rules for them:\n\n" +
            PASSWORD_CHANGE_RECORD +
            "\n\nAnd above the logout method add this method:\n\n" +
            CHANGE_PASSWORD_METHOD_V6A +
            "\n\nRead it slowly. It asks the session who you are, finds your row, refuses a wrong old word with a 403, and saves a hash of the new word.",
          "Red annotations mean a missing import. The method must sit inside the class, between two other methods. Read the sentence of the 403: it is the sentence you will see in the console.",
          mc(
            "Why does the method look for your row with signedIn.who and not take a username from the body?",
            "A person may only change their own word, so the name must come from the session and never from the request",
            ["The body is too big", "Usernames are secret"],
            "If the body named the account, anyone signed in could change anyone's word.",
          ),
        ),
        mission(
          "Write the new address into the wall's rule table. Open AuthWall.java. In whoMay, after the rule for /api/orders/, add these lines. They say what the app does with this address: it needs a sign-in, for a cashier too:\n\n" +
            AUTH_WALL_PASSWORD_BLOCK +
            "\n\nThese lines change nothing for a signed-out visitor: the last line of whoMay already asks for a sign-in for any write that no rule names, so the request would be refused without them. They are there so the table says what the app does, and so no later rule can decide it by accident. Save and restart the app. Then sign in as the manager at localhost:8080/login.html. If the browser offers to save the word, choose not to.",
          "The lines go inside whoMay, before its last line,  return read ? \"anyone\" : \"signed in\";,  and below any rule that is meant to stop earlier. A rule that answers first wins: a line above these that says anyone for everything under /api/me would let the change request through.",
          mc(
            "Why is this address not manager only?",
            "Every staff member, a cashier too, may change their own word",
            ["A cashier has no word", "Managers never change theirs"],
            "The word belongs to the person, not to the role.",
          ),
        ),
        mission(
          "Make a test account. The next lines send requests that could change a word if your method is wrong, so they run only as an account made for the test. Sign in as the manager, open localhost:8080/accounts.html and add an account named  checkchange  with the role cashier and the made-up word  check-practice-1  (this word is only for this test account: never use it for a real one). Then press Sign out and sign in as checkchange at login.html with that word. Stay signed in as checkchange for the console lines of this lesson.",
          "The accounts page is the one from Lesson 5. If the add is refused, read the sentence: a username is 3 to 30 lowercase letters or digits, a word is 8 to 72 keyboard characters.",
          mc(
            "Why test the change with a cashier's account and not your manager's?",
            "The line changes the word and puts it back: only an account made for the test can be changed that way without touching a real word",
            ["A cashier has simpler rules", "A manager cannot change a word"],
            "The lines of this lesson only ever change that one test account, and they never need your real word.",
          ),
        ),
        mission(
          "Try the first version. Open localhost:8080/staff.html signed in as checkchange, press F12 → Console and run this line. It sends two requests as checkchange with a made-up WRONG old word: a too-short new word (five letters), and a body with nothing in it. It never touches any other account. Write both statuses and both sentences:\n\n" +
            CHANGE_FIRST_TRY,
          "Both answer 403 with  Old password is wrong.  The method asked about the old word and never asked whether the new word is any good. If the line says instead that the app accepted a wrong old word, your first version has no old-word check: read its answer, then fix the method (the if that compares the old word with the stored hash and throws FORBIDDEN) before you go on.",
          mc(
            "The rules on PasswordChange are there. Why did nothing check the new word?",
            "Nothing asked Spring to check them: without @Valid on the body the rules are labels, as in Week 10",
            ["A new word has no rules", "The wall refused the request first"],
            "The line you just ran showed it: the method asked about the old word and never looked at the new one, so a short new word with the RIGHT old word would be saved by this first version. The checkpoint line shows the finished method refusing it.",
          ),
        ),
        mission(
          "Ask for the check. Change the line that starts the method to this one (@Valid is added, and its import is already there from Lesson 2 of this week):\n\n" +
            CHANGE_SIGNATURE_NEW +
            "\n\nRestart, sign in again as checkchange, and run the same console line. Write both statuses and both sentences.",
          "Now both answer 400. The sentence for the short word is  new_password must be 8 to 72 keyboard characters (no accents).  The empty body names both words. The wrong old word never even got asked.",
          mc(
            "A wrong old word and a too-short new word together: which refusal comes?",
            "The 400 about the new word: validation runs before the method, so the old word is never checked",
            ["The 403 about the old word", "Both at once"],
            "Same order as Week 10: the wall, then validation, then the method's own checks.",
          ),
        ),
        mission(
          "The session's clock. Open application.properties in src/main/resources and add this line at the end. It says how long a signed-in browser may sit idle before the session ends:\n\n" +
            SESSION_TIMEOUT_SHORT +
            "\n\nThis is one minute, only so you can watch it work. Restart, sign in as checkchange, open staff.html and run this line. It asks only who you are:\n\n" +
            STILL_SIGNED_IN +
            "\n\nWrite the answer. Then leave the app alone for two full minutes (write your notes), and run the line again in the same console. Write the second answer.",
          "The first answer says you are signed in. The second says  still_signed_in:false  with  Not signed in.  Each request restarts the clock, so while you keep using the pages the session stays alive.",
          mc(
            "What does the timeout count?",
            "Time without any request: every request from the browser starts the minute again",
            ["Time since you signed in, however busy you are", "Time since the app started"],
            "That is why a busy cashier stays signed in all day and a forgotten screen signs itself out.",
          ),
        ),
        mission(
          "Put the real value back. Change that line to this one, save, and restart. A restart ends every session, so you are signed out afterwards: sign in again as checkchange (word check-practice-1) on localhost:8080/login.html before the checkpoint that follows. Thirty minutes is also what Spring uses if the line is missing, but writing it down means anyone who reads the file knows:\n\n" +
            SESSION_TIMEOUT_LINE,
          "Only one such line should be in the file. If there are two, delete the one that says 1m.",
          mc(
            "Why is a short timeout good for a canteen office computer?",
            "Someone who walks away from a signed-in screen is signed out soon, so a stranger finds the sign-in page",
            ["It makes the app faster", "It saves the database"],
            "It is the same idea as asking for the old word: an open screen should not stay open for long.",
          ),
        ),
        mission(
          "The audit. You have added a place where two words arrive. Now prove that no word, and no stored hash, leaves the app by any road. Use VS Code's search (Ctrl+Shift+F). Search for each of these and write the result (open the results to see which files they are in):\n\n" +
            "1. password_hash, only in the folder src/main/resources/static (the pages).\n" +
            "2. System.out, only in the file LoginController.java.\n" +
            "3. public StaffAccount, only in the file LoginController.java.\n" +
            "4. password_hash, only in the folder src/main/java: which files?\n\n" +
            "Then open StaffInfo.java and write which fields the answers that leave the app have.",
          "A word could leave by a page, a log line, or an answer. 1 is pages, 2 is the terminal, 3 is the JSON answers of login and who-am-I, 4 is where the stored form lives at all. StaffInfo has only a username and a role.",
          mc(
            "Why is it safe that the stored hash is in a few Java files?",
            "None of them is an answer: the JSON the app sends is StaffInfo, which has no hash, and nothing prints it",
            ["Hashes cannot be read at all", "Java files are never sent anywhere"],
            "A hash in a file is not a leak. A hash in an answer, a page or a log line is: that is what the searches look for.",
          ),
        ),
        mission(
          "Compare. After Part 1 your LoginController.java should look like this (line 1 is your own package line; blank lines and the order of the imports do not matter):\n\n" +
            codeBlock(LOGIN_CONTROLLER_V6),
          "Common differences: @Valid missing from changePassword; the three imports forgotten; the method outside the class; setPasswordHash never called (the old word would keep working).",
        ),
        paste(
          "Write Part 1 into notes.md: the order of the refusals (wall, validation, old word), why the name comes from the session, what the timeout counts, and the three roads a word could leave by.",
          "Write it in your own words. Never write a sign-in word in notes.md.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-change-word",
      title: "🧪 Part 1 · Checkpoint: a word changes, and nothing leaks",
      intro:
        "The first task runs a line in the console while you are signed in as the test account checkchange. The restart that put the timeout back ended your session, so sign in as checkchange again first. It tries the refusals, changes that account's word, checks that the old word stopped working and the new one works, and then puts the word back. It never prints a word. If it says it does not know the word, sign out, sign in as the manager, remove checkchange on accounts.html and make it again. The other three tasks are searches in VS Code: you write the numbers your search shows. Keep checkchange for now: Part 2 uses it in several steps and removes it at the end.",
      tasks: [
        {
          goal: "Open localhost:8080/staff.html signed in as checkchange, press F12 → Console, and run this line. Paste what it copies.",
          command: CHANGE_ROUND_TRIP,
          checks: [
            { is: "object", message: "This should be one small object starting with {." },
            { path: "signed_in_as_checkchange", equals: true, message: "Sign in as checkchange (word check-practice-1) on login.html first, then come back to this page and run the line again. A restart ends every session, so sign in again after one. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
            { path: "word_is_known", equals: true, message: "checkchange has a word this line does not know. Sign out, sign in as the manager, remove the account on accounts.html, make it again with the word check-practice-1, and sign in as it." },
            { path: "wrong_old_status", equals: 403, message: "A wrong old word should answer 403. Does the method compare the old word with the stored hash, and throw FORBIDDEN?" },
            { path: "wrong_old_sentence", equals: "Old password is wrong", message: "The sentence for a wrong old word should be  Old password is wrong." },
            { path: "refusal_keys", equals: "timestamp,status,error,message,path", message: "A refusal should have the keys timestamp, status, error, message and path, like every error of your app." },
            { path: "short_new_word_status", equals: 400, message: "A too-short new word (with a wrong old word) should answer 400: validation runs before the old-word check. Is @Valid in front of @RequestBody in changePassword?" },
            { path: "empty_body_status", equals: 400, message: "A request with no fields should answer 400. Is @Valid on the body?" },
            { path: "short_new_word_with_right_old_status", equals: 400, message: "A too-short new word was accepted although the old word was right. The rules on PasswordChange do nothing without @Valid." },
            { path: "change_status", equals: 204, message: "A good change (right old word, new word of 8 or more keyboard characters) should answer 204 with no body." },
            { path: "old_word_stops_working", equals: true, message: "The old word still signs in after the change. Does the method call staff.setPasswordHash with the HASH of the new word?" },
            { path: "new_word_works", equals: true, message: "The new word does not sign in. Is the method saving encoder.encode(change.new_password())?" },
            { path: "session_stays_signed_in", equals: true, message: "The person who changed the word should stay signed in. If the answer has a say line, read it: it names the word checkchange has now." },
            { path: "signed_out_status", equals: 401, message: "A change request with no session should answer 401." },
            { path: "signed_out_sentence", equals: "Sign in first", message: "Signed out, the wall should answer  Sign in first.  Is a broader rule above the /api/me/password rule in whoMay, for example one that answers anyone for everything under /api/me, letting the request through?" },
            { path: "word_put_back", equals: true, message: "The line could not put checkchange's word back. Sign out, sign in as the manager, remove the account on accounts.html and make it again." },
            { path: "check_practice_1_works_again", equals: true, message: "checkchange's word was not put back. Sign out, sign in as the manager, remove the account on accounts.html and make it again with the word check-practice-1." },
          ],
          hint: "Read the answers in order. The first three answers belong to three requests: a wrong old word with a good new word, a too-short new word with a wrong old word, and a request with nothing in it. Ask of each: which check refused it, the rules of the record or the old-word check? The two true/false lines after the change say whether the new word is really what the table holds.",
          solution: ROUND_TRIP_SOLUTION,
          example: EXH.r6RoundTrip,
          previousStage: PREVH.r6RoundTrip,
          explain: "A real change: refused when it should be, saved when it should be, and the old word dead. The line left the account as it found it.",
        },
        {
          goal: "Prove the rules are on the record and asked for. Search only the file LoginController.java (Ctrl+Shift+F, put its name in 'files to include') for each of these and count the results: @Valid , @Pattern and @NotNull . A line that starts with // is a comment: a search counts it too, so open the results and leave comments out. Then paste ONE line of JSON with your three counts, in this form: {\"valid\":\"N\",\"pattern\":\"N\",\"not_null\":\"N\"}. Replace each \"N\", quotes and all, with the number your search shows: for example  \"x\":\"N\"  becomes  \"x\":7  (a number has no quotes).",
          checks: [
            { is: "object", message: "This should be one JSON object with three numbers, like the form above." },
            { types: { valid: "number", pattern: "number", not_null: "number" }, message: "Every N must be replaced with the number of results your search shows, written as a number without quotes." },
            { path: "valid", equals: 2, message: "The @Valid count of LoginController.java does not match your file. Open the results and see which method each one belongs to. A commented-out line does not count." },
            { path: "pattern", equals: 2, message: "The @Pattern count of LoginController.java does not match your file. Open the results: which fields of PasswordChange carry it?" },
            { path: "not_null", equals: 1, message: "The @NotNull count of LoginController.java does not match your file. Open the results: which field of PasswordChange carries it?" },
          ],
          hint: "Search the file, one term at a time, and read the number VS Code shows for it. Look at where each annotation is written.",
          solution: "// LoginController.java, the whole file as it is after this lesson. Search your own file for each of the three terms and count; a line that starts with // is a comment, leave it out.\n\n" + LOGIN_CONTROLLER_V6,
          example: EXH.r6Valid,
          previousStage: PREVH.r6Valid,
          explain: "From outside, a refusal looks the same whoever makes it. In the file, the rules sit on the record and @Valid asks for them: a search proves it.",
        },
        {
          goal: "Prove the clock is set. Search only that one file: in Ctrl+Shift+F type  src/main/resources/application.properties  in 'files to include' (the whole path, not just the name: the folder target holds built copies of the files, and a search by name alone would count them too). Search it for  server.servlet.session.timeout  and count the results, then search the same file for  session.timeout=1m  and count those. Paste ONE line of JSON with your two counts, in this form: {\"timeout_lines\":\"N\",\"one_minute_lines\":\"N\"}. Replace each \"N\", quotes and all, with the number your search shows.",
          checks: [
            { is: "object", message: "This should be one JSON object with two numbers, like the form above." },
            { types: { timeout_lines: "number", one_minute_lines: "number" }, message: "Every N must be replaced with the number of results your search shows, written as a number without quotes." },
            { path: "timeout_lines", equals: 1, message: "Open the results: which file is each one in, and is the line written the way the lab wrote it?" },
            { path: "one_minute_lines", equals: 0, message: "The one-minute line is still in the file. Change it back to the thirty-minute line and restart." },
          ],
          hint: "The search for server.servlet.session.timeout finds the line whatever its value. The search for session.timeout=1m finds only the short test value.",
          solution:
            "# src/main/resources/application.properties: the one line that sets the clock (the search for server.servlet.session.timeout finds it)\n\n" +
            SESSION_TIMEOUT_LINE +
            "\n\n# the search for session.timeout=1m looks for the short test value of the lab. After the lab nothing may match it: a line like this one must not be in the file\n\nserver.servlet.session.timeout=1m",
          example: EXH.r6Timeout,
          previousStage: PREVH.r6Timeout,
          explain: "The line is set to the real value. A short test value that is left behind would sign every cashier out every minute.",
        },
        {
          goal: "The audit. Run four searches in VS Code and count the results. (a) print_lines: search  System.out  only in the file LoginController.java. (b) whole_account_answers: search  public StaffAccount  only in the file LoginController.java. (c) hash_in_pages: search  password_hash  only in the folder src/main/resources/static. (d) hash_files: search  password_hash  only in the folder src/main/java, and write how many FILES the results are in (VS Code says 'N results in M files': you want M). Paste ONE line of JSON with your four numbers, in this form: {\"print_lines\":\"N\",\"whole_account_answers\":\"N\",\"hash_in_pages\":\"N\",\"hash_files\":\"N\"}. Replace each \"N\", quotes and all, with the number you found.",
          checks: [
            { is: "object", message: "This should be one JSON object with four numbers, like the form above." },
            { types: { print_lines: "number", whole_account_answers: "number", hash_in_pages: "number", hash_files: "number" }, message: "Every N must be replaced with a number, written without quotes." },
            { path: "print_lines", equals: 0, message: "LoginController.java prints something. A line that prints a word, or anything built from one, is a leak into the terminal. Remove it, restart and search again." },
            { path: "whole_account_answers", equals: 0, message: "A method of LoginController.java answers a whole StaffAccount, hash included. Answer a StaffInfo (username and role) instead, and search again." },
            { path: "hash_in_pages", equals: 0, message: "A page file mentions password_hash. No page should know that name: remove it." },
            { path: "hash_files", equals: 3, message: "Open the results of search (d): which Java files hold the stored form, and does each of them need it? Count FILES, not results." },
          ],
          hint: "A word can leave by a page, a log line or an answer. A search tells you whether each of those roads is still open. The number for search (d) counts the files where the stored form lives at all.",
          solution:
            "// The four searches (Ctrl+Shift+F): System.out in LoginController.java; public StaffAccount in LoginController.java; password_hash in src/main/resources/static; password_hash in src/main/java (count the FILES)\n\n// These are the Java files that mention password_hash: StaffAccount.java, StaffRepository.java and LoginController.java. Count the files, not the results. StaffInfo.java, below, does not mention it.\n\n// StaffAccount.java\n\n" +
            STAFF_ACCOUNT_FILE +
            "\n\n// StaffRepository.java\n\n" +
            STAFF_REPOSITORY_V6 +
            "\n\n// StaffInfo.java\n\n" +
            STAFF_INFO_FILE +
            "\n\n// LoginController.java\n\n" +
            LOGIN_CONTROLLER_V6,
          example: EXH.r6Audit,
          explain: "Nothing prints a word, nothing answers a hash, no page knows the name. The stored form lives in a few files and goes nowhere.",
        },
      ],
    },
    ...lesson6Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student wrote the rules on PasswordChange, and her checkpoint line says that a too-short new word (five letters) was accepted with the right old word and the status 204. She restarted twice.",
          "What does the record say, and what does the method's first line say?",
          mc(
            "What is missing?",
            "@Valid in front of @RequestBody in changePassword: the rules are only labels until the method asks for the check",
            ["A third restart", "@Size on the old word"],
            "You saw the same in Week 10: 201 for a blank name, until @Valid.",
          ),
        ),
        mission(
          "Patient 2. A student's line says  change_status  is 204, but  old_word_stops_working  is false and  new_word_works  is false. Signing in with the new word is refused.",
          "The method answered 204. What did it do, and what did it not do?",
          mc(
            "What is wrong?",
            "The method hashes the new word and never saves it: staff.setPasswordHash is not called, so the table still holds the old hash",
            ["The new word is too short", "The session ended"],
            "A 204 only says the method finished without a refusal. Only the table says whether the word changed.",
          ),
        ),
        mission(
          "Patient 3. A student's signed-out request to the change address answers 401 with  Not signed in  and not  Sign in first.  Everything else passes.",
          "Which of the two sentences does the wall write, and which does the method write?",
          mc(
            "What in the wall's rule table gives exactly this answer?",
            "A broader rule above the /api/me/password rule in AuthWall.whoMay, for example one that answers anyone for everything under /api/me: the wall lets the request through and the method refuses it with its own sentence",
            ["@Valid", "A restart of MySQL"],
            "The wall should be the first to refuse, with its own sentence, before any method runs.",
          ),
        ),
        mission(
          "Patient 4. A student added a line to the method to see whether it runs. It prints the username, the old word and the new word. It works. Her search for System.out in LoginController.java finds one result.",
          "On a real build the terminal shows one line per request, such as  changing checkchange: wrong-word-1 to check-practice-2.  Who can read the terminal?",
          mc(
            "What should she do?",
            "Delete the line: a word in a terminal or a log is a leak, and logs get copied, pasted into chats and kept for months",
            ["Keep it: only she sees the terminal", "Print the hash instead of the words"],
            "Print nothing about a word, ever, and keep every print out of LoginController.java: the audit searches that file for System.out. If you want to know the method ran, look at the answer it sends (its status in the console), not at the terminal.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a change seems to work and does not, I first check …'.",
          "Patient 2 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own change",
      intro: "Make the change your own. Do at least one idea; if you have time, do more. Keep every checkpoint of this lesson passing.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) refuse a new word that is the same as the old one, with your own sentence in the same shape (a 400 from the method), and test it with a console line of your own, run as a test account of your own: make one named checkown (role cashier, a made-up word) on accounts.html, sign in as it for the test, and remove it again on accounts.html (signed in as the manager) when you have finished; (2) make the timeout 15 minutes and find out how you would know the value was read (hint: the 1m lab); (3) search the whole project for every place the words 'old_password' and 'new_password' appear and write which are in Java, which are in a page, and which are in neither; (4) write what a person must do if they forget their own word, and which part of this app could help (nothing in this app can do that yet).",
          hint: "Idea 1 is one if in the method, before the matches check. Idea 4 is writing, not code.",
        },
        paste("Paste what you tried: what you changed, how you tested it, and what it did.", "How you tested it can be one sentence.", "Paste what you tried and what it did"),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-open-screen",
    title: "⚔️ Boss battle: The Open Screen",
    intro: "The Open Screen is a signed-in computer left alone. Make it hard for a stranger to change a word, and impossible for any word to leak.",
    boss: { name: "the Open Screen", emoji: "🖥️" },
    questions: [
      bq("What must the change address ask for besides the new word?", "The old word", ["The username", "Nothing: being signed in is enough"], "A stranger at an open screen is signed in too."),
      bq("Where does changePassword get the username from?", "From the session, never from the request body", ["From the body", "From the URL"], "A body that names the account lets anyone change anyone's word."),
      bq("A wrong old word with a too-short new word, with @Valid in place. Which status?", "400: validation runs first", ["403", "401"], "The wall, then validation, then the method's own checks."),
      bq("Why does a wrong old word answer 403 and not 401?", "The person is signed in, so 401 (not signed in) would be false, and api.js sends every 401 to the sign-in page", ["403 is the only status for passwords", "401 is not allowed for a PUT"], "A typo in a field should not throw a signed-in person out of the page."),
      bq("What does @Valid on the body do?", "It asks Spring to check the record's rules before the method runs", ["It hashes the word", "It signs the person in"], "Without it the rules are labels."),
      bq("The method answers 204 and the old word still signs in. What is missing?", "The call that saves the new hash", ["A longer timeout", "A page"], "204 says the method finished, not that the table changed."),
      bq("What does the session timeout count?", "Time without any request", ["Time since sign-in", "Time since the app started"], "Every request restarts the clock."),
      bq("What does a restart do to everybody's session?", "Signs them all out", ["Nothing", "Keeps them for 30 minutes"], "You signed in again after every restart in this lab."),
      bq("Which of these may leave the app in a JSON answer?", "A username and a role", ["A stored hash", "The old word"], "StaffInfo has two fields, on purpose."),
      bq("A debugging line prints the new word to the terminal. What is it?", "A leak: logs are copied and kept", ["A safe habit", "Required by Spring"], "Print nothing about a word."),
      bq("Why can a page not be the place that refuses a short new word?", "A request from the console never meets the page", ["Pages cannot show errors", "Pages are slower"], "The page may repeat the rule to be kind; the app is the wall."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of this Day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what does the change address ask for, and why that and not just a sign-in?",
      "What are the three refusals, in the order they come, and which part of the app makes each one?",
      "What did the first version of the method do with a too-short new word (five letters), and what did the finished one do?",
      "What does the session timeout count, and what would go wrong if it were a week?",
      "Which three roads could a word leave the app by, and which search showed each was closed?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Never write a sign-in word in notes.md. In the next lesson you pack the whole site into one jar and find out where your database password is kept.",
  },
};
