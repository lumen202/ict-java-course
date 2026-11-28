// unit3-week11 · Lesson 2 — The sign-in: StaffRepository, LoginController (login, me, logout) in three versions (two wrong, one right), and the session
//
// Stages (login-snippets.ts): L2A = first version (an unknown username and a wrong password get DIFFERENT sentences), L2B = one sentence but the whole
// StaffAccount, hash included, goes out, L2 = the final controller (StaffInfo goes out; login, /api/me, logout). The scratch controller is removed.
// Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (rig):
//  - L2A: unknown name -> 401 "No staff member with that username"; wrong word -> 401 "Wrong password" (a stranger learns which usernames exist);
//  - L2B: login and /api/me answer {"username":…,"password_hash":"$2a$10$…","role":…}: the keys are username,password_hash,role;
//  - L2: POST /api/login -> 200 {"username":"owner","role":"manager"}; unknown name and wrong word -> 401 "Wrong username or password" (identical bodies apart from the
//    timestamp); blank fields -> 400 "password must not be blank; username must not be blank" (both sentences, sorted); GET /api/me signed out -> 401 "Not signed in";
//    POST /api/logout -> 204 (also with nobody signed in; no Set-Cookie);
//  - the sign-in does `http.changeSessionId()`: a second sign-in with a cookie gets a NEW id (without that line the id stays: session fixation);
//  - "OWNER" signs in as "owner" (MySQL's collation does not tell capitals apart); the session keeps the name as stored;
//  - the scratch controller deleted: GET /api/scratch/hash and /api/scratch/check are 404 (Spring's own, in every stage L2 to L5P2); left in (mutant scratch-controller-left-in) they are 200 from its code;
//  - no staff table: POST /api/login -> 500 "PreparedStatementCallback; bad SQL grammar [SELECT username, password_hash, role FROM staff WHERE username = ?]";
//  - no PasswordConfig: APPLICATION FAILED TO START … "Parameter 1 of constructor in com.example.canteen.LoginController required a bean of type
//    'org.springframework.security.crypto.password.PasswordEncoder' that could not be found.".

import type { DayPlan } from "../../types";
import { lesson2Part2 } from "./lesson2-part2";
import { EXL, PREVL } from "./captured-login";
import { LOGIN_ANSWER_SHAPE, LOGIN_BOTH_SENTENCES, LOGIN_SENTENCES, ME_AND_LOGOUT_SIGNED_OUT, RESTART_NOTE, SIGN_IN_REFUSED_NOTE, SQL_OWNER_ROLE_REPAIR, SQL_OWNER_ROW_LENGTH } from "./login-commands";
import { codeBlock } from "@/lib/task-text";
import { bq, mc, mission, paste } from "./helpers";
import {
  LOGIN_CONTROLLER_V2,
  LOGIN_CONTROLLER_V2A,
  LOGIN_CONTROLLER_V2B,
  SIGNED_IN_FILE,
  SQL_INSERT_OWNER_PRACTICE,
  SQL_RESET_OWNER_PRACTICE,
  STAFF_ACCOUNT_FILE,
  STAFF_INFO_FILE,
  STAFF_REPOSITORY_V2,
} from "./login-snippets";

/** Every file the sign-in checkpoints depend on, labelled by file name (the "Stuck" solutions show it, so a student who lost one of them can see it). */
const SIGN_IN_FILES =
  "// ---- StaffAccount.java ----\n\n" + STAFF_ACCOUNT_FILE +
  "\n\n// ---- StaffInfo.java ----\n\n" + STAFF_INFO_FILE +
  "\n\n// ---- StaffRepository.java ----\n\n" + STAFF_REPOSITORY_V2 +
  "\n\n// ---- SignedIn.java ----\n\n" + SIGNED_IN_FILE +
  "\n\n// ---- LoginController.java ----\n\n" + LOGIN_CONTROLLER_V2;

/** The same files, for the task whose check needs the scratch controller of Lesson 1 gone. */
const SIGN_IN_FILES_SCRATCH_GONE =
  "// ---- HashScratchController.java (Lesson 1): delete this file and restart; the check asks its two addresses and wants them gone, so it must not exist any more ----\n\n" + SIGN_IN_FILES;

export const lesson2: DayPlan = {
  day: "Day 1",
  focus: "The sign-in: a repository for the staff table, a LoginController in three versions (two with a mistake, then the right one), and the session that remembers who you are",
  warmupGame: {
    kind: "quest",
    id: "warmup-what-is-a-session",
    title: "🔎 Warm-up: how does a website remember you?",
    intro: "Every request your browser sends to your app is on its own. The app forgets you the moment it has answered. So how does a site know you are the same person on the next click?",
    missions: [
      mission(
        "Think of a cinema. You show your ticket at the door once, and the staff give you a wristband. Inside, you only show the wristband.",
        "The ticket is your username and password. The wristband is something short that the site gives you after you proved who you are.",
        mc(
          "In a website, what plays the part of the wristband?",
          "A session: the app keeps a note about you and gives the browser a short random code that points to it",
          ["Your password, sent again with every click", "Your username in the web address"],
          "The password is shown once, at the sign-in. After that only the code travels.",
        ),
      ),
      mission(
        "The browser has to send the code back with every request, without you typing it. Which part of the browser's toolbox does that?",
        "Look in the browser's own toolbox: which part of it keeps small notes for a site and attaches them to later requests?",
        mc(
          "What carries the code from the app to the browser and back?",
          "A cookie: the app sets it in an answer, and the browser sends it with every later request to that site",
          ["An image", "The page's title"],
          "In the lab you will find your own cookie in the browser's tools.",
        ),
      ),
      mission(
        "Last question: what should the app say when someone types a wrong password, and when someone types a name that does not exist?",
        "Think about what you would be telling a thief if the two answers were different.",
        mc(
          "Should the app answer differently for an unknown username and for a wrong password?",
          "No: one sentence for both, so a stranger cannot find out which usernames exist",
          ["Yes: tell them exactly what is wrong", "Yes: but only in the terminal"],
          "You will build the other way first, and see what it gives away.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Sessions and cookies explained: why you only sign in once (Learn Auth)",
      youtubeId: "L5prQSPLunc",
      length: "2:08",
      practice: {
        intro:
          "Watch 0:00 to 1:24: the server forgets you after every request, a session is a long random secret tied to your account, the cookie carries it, and the cookie has rules (HttpOnly, Secure, an expiry). Stop at 1:24. Skip the rest: it is a question for the comments and then an advertisement for a product you will not use. His server keeps its sessions in a store; yours keeps them in its own memory, and you will see what that means when you restart the app.",
        steps: [
          "Write in notes.md: he says a cookie can be HttpOnly. What can a script on the page NOT do with it? You will find the flag in your own browser in Part 2.",
          "Write: what does he say happens to a session when you sign out?",
        ],
        note: "He calls the code the wristband. In your app it is a cookie named JSESSIONID, made by the server you already run. You write no code to make it.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab-2",
      inline: true,
      title: "🛠️ Part 1 · Real lab: the sign-in, two wrong versions and the right one",
      intro:
        "You will remove the scratch controller, give the staff table a repository, and build the sign-in. The first version has a mistake and the second has another: you will find both with a console line, and the third version is the right one. Restart after every change to a .java file. The only password in this lab is the practice word of your owner row, practice-only-1. A real password never goes into a note, a message or a web address.",
      missions: [
        mission(
          "Remove the scratch controller. In VS Code delete the file HashScratchController.java (right-click it, Delete). It did its job. Left in, anybody could ask your app, again and again, whether a guess fits a row of the staff table.",
          "Delete only HashScratchController.java. PasswordConfig.java stays: the sign-in needs it. If the checkpoint of Lesson 1 about your owner row did not pass, do the step called \"Only if the sign-in refuses the practice word although you typed it right\" in this lesson: it repairs the row without the scratch address, which this step deletes.",
          mc(
            "Why must the scratch check address go before the real sign-in is built?",
            "It would let anyone test unlimited password guesses, with no sign-in and no record",
            ["It makes the app slower", "Spring allows only one controller"],
            "Scratch code is for learning. A real app removes it before it ships.",
          ),
        ),
        mission(
          "Two small records. Make StaffAccount.java and StaffInfo.java in the same folder as SnackController.java (keep your package line as line 1). StaffAccount is a whole row, hash included, and stays inside the app. StaffInfo is what may leave it.\n\nIn StaffAccount.java:\n\n" +
            codeBlock(STAFF_ACCOUNT_FILE) +
            "\n\nIn StaffInfo.java:\n\n" +
            codeBlock(STAFF_INFO_FILE),
          "Each file holds one record. The file name must match the record name.",
          mc(
            "Why are there two records for one table row?",
            "One holds the hash and never leaves the app; the other has only what a page may see",
            ["MySQL needs two", "One is for managers and one for cashiers"],
            "The same idea as Week 10's StaffSnack: a second record changes only what you decide to send.",
          ),
        ),
        mission(
          "The repository. Make StaffRepository.java (keep your package line) and read it: the same JdbcClient style as your other repositories:\n\n" +
            codeBlock(STAFF_REPOSITORY_V2) +
            "\n\nfind() reads the whole row, hash included, and in this lesson it is used only to check a word. info() and list() read only username and role.",
          "A red JdbcClient or Optional means an import is missing: hover and let VS Code add it.",
          mc(
            "Which methods may a page ever see the answer of?",
            "info() and list(): they read only the username and the role",
            ["find(): it reads the whole row", "add(): it writes the hash"],
            "find() is for the controller to compare a word. Its answer never goes into a response.",
          ),
        ),
        mission(
          "Who is signed in? Make SignedIn.java. It looks at the request's session, reads the username the session remembers, and asks the table for that person's username and role:\n\n" +
            codeBlock(SIGNED_IN_FILE) +
            "\n\nThe session remembers only the username. The role is read from the table on every request, so a role changed in the table counts at once.",
          "getSession(false) means: do not make a session if there is none.",
          mc(
            "Why does the session remember only the username and not the role?",
            "The role is read from the table each time, so it can never be out of date",
            ["A session cannot hold more than one value", "The role is secret"],
            "If a manager is turned into a cashier in the table, the very next request sees it.",
          ),
        ),
        mission(
          "The first sign-in. Make LoginController.java with this FIRST version. It has three methods: login, me and logout. Restart the app:\n\n" +
            codeBlock(LOGIN_CONTROLLER_V2A) +
            "\n\nRead login(): it looks the username up, checks the word with encoder.matches, and if all is well puts the username in the session.",
          "If the app does not start, read the first lines of the terminal. A missing PasswordConfig says it required a bean of type PasswordEncoder.",
          mc(
            "What does http.getSession() do that getSession(false) did not?",
            "It makes a session if there is none: after a good sign-in the person needs one",
            ["It deletes the session", "It reads the cookie"],
            "A visitor who is only looking gets no session. A person who signs in gets one.",
          ),
        ),
        mission(
          "Find the first mistake. Open a page of your app, press F12 → Console and run this line. It sends two bad sign-ins without a cookie: one for a name nobody has and one for a wrong word. Write the two sentences:\n\n" +
            LOGIN_BOTH_SENTENCES,
          "The two sentences are not the same. Read them as a thief would: what do they tell you? If both sentences are the same and mention a table or SQL, the table is missing: see the step called \"The table\" in Lesson 1, then the step called \"Only if the owner row is missing\" in this lesson (the manager row comes from that step: the step of Lesson 1 that copies a hash needs the scratch address, which is gone). If both say there is no such staff member, the owner row is missing: see the step called \"Only if the owner row is missing\" in this lesson.",
          mc(
            "What does a stranger learn from the two different sentences?",
            "Which usernames exist: 'Wrong password' means the name is real",
            ["Nothing at all", "The password's length"],
            "A thief can now try thousands of names and keep the ones that answer 'Wrong password'. The fix is one sentence for both.",
          ),
        ),
        mission(
          "The second version. In LoginController.java replace the whole file with this one. One sentence for both mistakes now, and a login that returns the account it found. Restart, and run the line after it. It signs you in as owner (with the practice word of your row) and tells you only the SHAPE of the answer, never the answer:\n\n" +
            codeBlock(LOGIN_CONTROLLER_V2B) +
            "\n\n" +
            LOGIN_ANSWER_SHAPE,
          "keys lists the names in the answer. Read them slowly: is there any key you would not hand to a stranger? If login_status is 401 here, the sign-in itself was refused: see the step called \"Only if the sign-in refuses the practice word although you typed it right\", then run this line again. If it is 500, the app failed while answering: the usual cause is a missing staff table, made by the step called \"The table\" in Lesson 1; after it, do the step called \"Only if the owner row is missing\" in this lesson.",
          mc(
            "What is wrong with the second version?",
            "The answer holds password_hash: the sign-in hands the hash to whoever signs in, and so does /api/me",
            ["Nothing: it is fine", "It forgot the role"],
            "A hash is not the password, but it is what a thief would try to crack. It must never leave the app.",
          ),
        ),
        mission(
          "The final version. Replace LoginController.java with this one. login() and me() now answer a StaffInfo: a username and a role. Restart, and run the same line again (it signs you in each time). Write the keys it shows now:\n\n" +
            codeBlock(LOGIN_CONTROLLER_V2),
          "If a key is there that you would not hand to a stranger, check that both login() and me() answer StaffInfo.",
          mc(
            "Which three things does the final LoginController do?",
            "Sign in (and start the session), answer who is signed in, and sign out (end the session)",
            ["Hash a word, save it, and delete it", "Read the menu, order, and cancel"],
            "Notice that no answer holds a hash, and that wrong names and wrong words get the same sentence.",
          ),
        ),
        mission(
          "Compare. After Part 1, put your LoginController.java beside this one (line 1 is your own package line; blank lines and the order of the imports do not matter). HashScratchController.java is gone, and the other files you made sit next to SnackController.java. The final controller:\n\n" +
            codeBlock(LOGIN_CONTROLLER_V2),
          "Common differences: login() answers StaffAccount instead of StaffInfo, two different sentences, or a missing http.changeSessionId().",
        ),
        paste(
          "Write Part 1 into notes.md: what the first version gave away, what the second gave away, what the final one answers, and what the session remembers. Never copy a hash or a password.",
          "Write one line per version: the first version's mistake, then the second's. What each answer gave away is in the lines you ran in the lab.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-the-sign-in",
      title: "🧪 Part 1 · Checkpoint: the sign-in answers right",
      intro:
        "Each task runs one line in the console of a page of YOUR app. The first two send their requests without your cookie, so they work whether you are signed in or not. The third signs you in as owner with the practice word of your row and reports only the shape of the answer. None of them prints a hash or a password.",
      tasks: [
        {
          goal: "Open localhost:8080/staff.html, press F12 → Console, and run this line. It sends a bad sign-in for a name nobody has and a bad one for a wrong word, and compares the answers. Paste what it copies.",
          command: LOGIN_SENTENCES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "unknown_status", equals: 401, message: "Read unknown_status: a sign-in for a name nobody has should answer 401. If it answered 404, check that LoginController.java is in place. If it answered 500, the app failed while answering: do the step called \"The table\" in Lesson 1, then the step called \"Only if the owner row is missing\" in this lesson." + RESTART_NOTE },
            { path: "wrong_status", equals: 401, message: "A wrong word for a real name should answer 401 Unauthorized." + RESTART_NOTE },
            { path: "same_sentence", equals: true, message: "A name nobody has and a wrong word got different sentences. Use one sentence for both, so a stranger cannot learn which usernames exist." + RESTART_NOTE },
            { path: "keys", equals: "timestamp,status,error,message,path", message: "A refusal should have the keys timestamp, status, error, message and path, as every error of your app does." + RESTART_NOTE },
            { path: "blank_status", equals: 400, message: "A sign-in with no username and no password should be a 400 from the rules on LoginRequest (@NotBlank), with @Valid in front of @RequestBody." + RESTART_NOTE },
            { path: "blank_sentence_mentions_blank", equals: true, message: "The 400 for a blank field should say 'must not be blank': @NotBlank with a message on each field of LoginRequest." + RESTART_NOTE },
          ],
          hint: "If unknown_status is 404, the address does not exist yet. If same_sentence is false, look at the two throw new ResponseStatusException lines in login().",
          solution: SIGN_IN_FILES,
          example: EXL.r2Sentences,
          previousStage: PREVL.r2Sentences,
          explain: "Both mistakes end in the same sentence, so a stranger learns nothing about which names exist.",
        },
        {
          goal: "Run this line on a page of your app. It asks, with no session, who is signed in, signs out when nobody is, and asks the two scratch addresses of Lesson 1, with a made-up word, whether the scratch controller is really gone. Paste what it copies.",
          command: ME_AND_LOGOUT_SIGNED_OUT,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "me_status", equals: 401, message: "GET /api/me with nobody signed in should answer 401. If it answered 404 the address does not exist: is me() in LoginController?" + RESTART_NOTE },
            { path: "me_sentence", equals: "Not signed in", message: "The sentence for nobody signed in should be exactly: Not signed in." + RESTART_NOTE },
            { path: "me_keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the five keys of every error of your app." + RESTART_NOTE },
            { path: "logout_status", equals: 204, message: "POST /api/logout should answer 204 with no body, even when nobody is signed in: getSession(false) and a check for null." + RESTART_NOTE },
            { path: "me_after_logout_status", equals: 401, message: "After logging out, /api/me should still say 401." + RESTART_NOTE },
            { path: "scratch_addresses_gone", equals: true, message: "A scratch address of Lesson 1 (/api/scratch/hash or /api/scratch/check) is still answered by your app's own code. Delete HashScratchController.java, the file you made in Lesson 1, and restart: left in, it lets anybody test guesses against your staff table." },
          ],
          hint: "Look at logout() in LoginController: what does it do when nobody is signed in, and what does the session call you use hand back then? For the last check, read the two status numbers the line printed for the scratch addresses: what would an address that nobody built answer?",
          solution: SIGN_IN_FILES_SCRATCH_GONE,
          example: EXL.r2MeOut,
          previousStage: PREVL.r2MeOut,
          explain: "Nobody signed in is a 401 with a sentence, signing out when you are not signed in is not an error, and the scratch addresses of Lesson 1 are gone: an address nobody built is a 404.",
        },
        {
          goal: "Run this line. It SIGNS YOU IN as owner (with the practice word of your row) and tells you the shape of the answer: its keys, and whether it holds a hash. It never prints the answer. Paste what it copies.",
          command: LOGIN_ANSWER_SHAPE,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "address_found", equals: true, message: "The app answered 404: nobody built POST /api/login. Is LoginController.java in place, with login() on that address, and the app restarted?" + RESTART_NOTE },
            { path: "app_failed_while_answering", equals: false, message: "The app has the address but failed while answering it. Most often the staff table is missing: look at the red text in the terminal, then run the CREATE statement of the step called \"The table\" in Lesson 1, then do the step called \"Only if the owner row is missing\" in this lesson (it makes the manager row without the scratch address, which is gone), and run this line again." },
            { path: "login_status", equals: 200, message: "Read login_status: a 401 means the sign-in was refused, so check that your owner row holds the stored form of practice-only-1, all 60 characters (Lesson 1)." + SIGN_IN_REFUSED_NOTE },
            { path: "keys", equals: "username,role", message: "The answer to a good sign-in should have exactly the keys username and role. A key called password_hash means login() answers the whole StaffAccount: answer a StaffInfo." + RESTART_NOTE },
            { path: "answer_holds_no_hash", equals: true, message: "The answer holds a hash or the word password. It must never leave the app." + RESTART_NOTE },
            { path: "username_is_owner", equals: true, message: "The answer should name the account that signed in: owner." },
            { path: "role_is_manager", equals: true, message: "Your owner row should be a manager." },
          ],
          hint: "keys shows the names in the answer. It should be exactly two: username and role. If login_status is 500, the app failed while answering: the red text in the terminal says what, and a missing staff table is the usual cause.",
          solution: SIGN_IN_FILES,
          example: EXL.r2Answer,
          previousStage: PREVL.r2Answer,
          explain: "A good sign-in answers who you are and what you may do, and nothing a thief could use.",
        },
      ],
    },
    {
      kind: "quest",
      id: "only-if-sign-in-refuses",
      inline: true,
      title: "🩹 Only if the sign-in refuses the practice word although you typed it right",
      intro: "Skip this step if you can sign in as the manager (owner) with the practice word.",
      missions: [
        mission(
          "Only if the sign-in page says the word is wrong although you typed the practice word exactly, or a line of these lessons says you are not signed in as the manager, or a message or hint of these lessons sent you here, and you have not chosen your own word in Lesson 6: your owner row may hold a bad value. (If you did choose one, skip this step: sign in with your own word, or use the step called \"Only if you ever forget this word\" in Lesson 6.) In SQLTools, run this. It names the school database, so it works on whichever connection is active, and it sets the owner row to the stored form of practice-only-1:\n\n" +
            SQL_RESET_OWNER_PRACTICE +
            "\n\nThen do the step called \"Check the owner row\".",
          "The UPDATE has a WHERE, so it changes only the row called owner. Copy all of it, from UPDATE to the semicolon. If SQLTools answers that the table does not exist, the table was never made: run the CREATE statement of the step called \"The table\" in Lesson 1, then do the step called \"Only if the owner row is missing\" in this lesson.",
        ),
        mission(
          "Check the owner row. Run this. It shows the owner row's username, role and the length of its stored value:\n\n" +
            SQL_OWNER_ROW_LENGTH +
            "\n\nOne row that reads role manager and hash_length 60 means the row is right: go back to what you were doing and try it again. If the practice word is still refused, the row is fine: compare your sign-in method with the one in the step called \"The final version\". If the role reads something else, set it back (it changes only the owner row):\n\n" +
            SQL_OWNER_ROLE_REPAIR +
            "\n\nNo rows means there is no owner row: do the step called \"Only if the owner row is missing\".",
          "A stored value is 60 characters long, as in Lesson 1, and the role must read manager. If SQLTools answers that the table does not exist, run the CREATE statement of the step called \"The table\" in Lesson 1, then do the step called \"Only if the owner row is missing\" in this lesson.",
        ),
      ],
    },
    {
      kind: "quest",
      id: "only-if-zero-rows",
      inline: true,
      title: "🩹 Only if the owner row is missing",
      intro: "Skip this step unless the SELECT of the step called \"Check the owner row\" showed no rows, or a message of these lessons sent you here.",
      missions: [
        mission(
          "Only if that SELECT showed no rows, or a message of these lessons sent you here: there is no owner row yet, because the INSERT of Lesson 1 was skipped or failed, or the table is new. In SQLTools, run this statement. It names the school database, so it works on whichever connection is active, and it makes the manager row from the stored form of practice-only-1:\n\n" +
            SQL_INSERT_OWNER_PRACTICE +
            "\n\nThen run that SELECT again: one row means it worked. Go back to what you were doing and try it again.",
          "Copy all of it, from INSERT to the semicolon. If SQLTools answers that the table does not exist, go to the step called \"The table\" in Lesson 1 first. If MySQL says  Duplicate entry 'owner'  the row is already there: look at it with the SELECT, and look for the cause elsewhere: is the app running, and did you type the practice word exactly?",
        ),
      ],
    },
    ...lesson2Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student has LoginController.java but deleted PasswordConfig.java with the scratch file. The app does not start: APPLICATION FAILED TO START … Parameter 1 of constructor in LoginController required a bean of type 'org.springframework.security.crypto.password.PasswordEncoder' that could not be found.",
          "Which file made the PasswordEncoder?",
          mc(
            "What went wrong?",
            "PasswordConfig.java is needed by LoginController: only HashScratchController.java should have gone",
            ["LoginController has a typo", "MySQL is stopped"],
            "Put PasswordConfig.java back and restart.",
          ),
        ),
        mission(
          "Patient 2. A student starts the app and signs in. The answer is a 500 with  PreparedStatementCallback; bad SQL grammar [SELECT username, password_hash, role FROM staff WHERE username = ?].  The terminal says  Table 'school.staff' doesn't exist.",
          "What does the statement inside the brackets ask for?",
          mc(
            "What is wrong?",
            "The staff table is not in this schema: run the CREATE TABLE of Lesson 1 in SQLTools, which names school.staff and so works on whichever connection is active",
            ["The password is wrong", "The cookie is missing"],
            "The app starts without the table. The first request that needs it finds out.",
          ),
        ),
        mission(
          "Patient 3. A student signs in on login.html, which says Signed in as her name and takes her on to the staff page. She restarts the app to try a change, then asks /api/me again from the console and is signed out: 401 Not signed in. She thinks the sign-in is broken.",
          "Where does the app keep its sessions?",
          mc(
            "What is happening?",
            "Sessions live in the app's memory: a restart forgets all of them, so everyone signs in again. Nothing is broken",
            ["The cookie expired in a second", "The password changed"],
            "You saw it yourself in Part 2. In a real shop, restarts are rare and a sign-in is quick.",
          ),
        ),
        mission(
          "Patient 4. A student's console line answers keys  username,password_hash,role.  She says: it is only a hash, not the password, so it is fine.",
          "What can a thief do with a hash?",
          mc(
            "Why is it not fine?",
            "A hash is what a thief tries to crack, one guess after another, on their own computer: it must never leave the app",
            ["It is fine: a hash cannot be used for anything", "It is too long for a page"],
            "The answer should be a StaffInfo. Only the controller's comparison ever touches the hash.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a sign-in answers something strange, I first check …'.",
          "Patients 2 and 4 give you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own sign-in",
      intro: "Make the sign-in your own. Do at least one idea; if you have time, do more. Use made-up words only.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) on login.html sign in with the name OWNER in capitals and your owner's word (the page jumps to staff.html by itself: that is expected), then open localhost:8080/api/me in a new tab and write which name it shows, OWNER or owner, and why; (2) change the sentence 'Wrong username or password' to your own words (the sentence is on one line of login()) and check that your checkpoint still passes; (3) write in notes.md what a person could do if the sign-in told them 'Wrong password' for a real name: how would they use it?; (4) open the reading about HTTP cookies and write what a cookie's expiry does.",
          hint: "Idea 1 needs the login page of Part 2 and a new tab. For idea 2 the sentence is inside the one throw line of login(); the checks care that both mistakes get the same sentence, not what it says.",
        },
        paste(
          "Paste what you tried: what you did, and what you saw.",
          "Start with the idea you picked and what you changed, then what you saw when you tried it: the page, the console answer or the terminal is where you saw it. Never paste a password or a hash.",
          "Paste what you tried and what you saw",
        ),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-the-sign-in",
    title: "⚔️ Boss battle: The Chatty Login",
    intro: "The Chatty Login tells strangers too much. Make it say only what it must.",
    boss: { name: "the Chatty Login", emoji: "🗣️" },
    questions: [
      bq("What does the first version of login() give away?", "Which usernames exist: the two sentences are different", ["The password", "The session code"], "'Wrong password' means the name is real."),
      bq("What does the second version give away?", "The whole account, hash included, in the answer", ["Nothing", "The username only"], "The keys were username, password_hash and role."),
      bq("What does the final login() answer?", "A StaffInfo: the username and the role", ["A StaffAccount", "The password"], "Only what a page may see."),
      bq("What does the session remember about you?", "Only the username: the role is read from the table each time", ["The password", "The role and the hash"], "So a role changed in the table counts at once."),
      bq("What is a session cookie?", "A short random code the app gives the browser, which the browser sends back with every request", ["Your password in a file", "A copy of the staff table"], "The code points to a note the app keeps."),
      bq("What is the flag HttpOnly for?", "A script on the page cannot read the cookie", ["It encrypts the cookie", "It hides the cookie from the app"], "It is a protection against stolen sessions."),
      bq("What status does a sign-in with a wrong word get?", "401, with the same sentence as an unknown name", ["404", "200"], "401 means: prove who you are."),
      bq("What status does a blank username get?", "400, from the rules on the request record", ["401", "500"], "The Week 10 way: @NotBlank and @Valid."),
      bq("What does a restart do to every signed-in person?", "Signs them out: sessions are kept in the app's memory", ["Nothing", "Signs them in twice"], "Observed: the old cookie then gets 401 Not signed in."),
      bq("POST /api/logout with nobody signed in answers:", "204: signing out when you are not signed in is not an error", ["401", "500"], "getSession(false) returns null, and the method checks for it."),
      bq("Why is HashScratchController.java removed?", "Anyone could test password guesses against any account through it", ["Spring dislikes two controllers", "It is slow"], "Scratch code does not ship."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of this Day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what does the sign-in do, from the person typing a name and a word to the next page opening?",
      "What did the first version of login() give away, what did the second, and how did you find each?",
      "What is in a session, what is in the cookie, and what happens to both when the app restarts?",
      "What flags did your cookie have in the browser's tools, and what does each one do?",
      "Which patient's mistake would hide best in your own code, and what would give it away?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Your app can now tell who is signed in, but nothing asks yet: every address still answers anybody. The next lesson puts a wall in front of the staff addresses. One more thing real sites handle that yours does not: a wrong password takes a little longer to refuse than an unknown name, because only a real account has a hash to check. Careful sites make both take the same time. You do not need to fix it here; it is worth knowing it exists.",
  },
};
