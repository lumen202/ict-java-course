// unit3-week11 · Lesson 5 — Roles: a cashier account, 401 vs 403, the staff accounts, an audit of the wall, and the first hand-in
//
// Stage L5: AuthWall V5 (three words: anyone, signed in, manager), AccountController (create, list, remove accounts), StaffRepository gains remove(). Part 2 is lesson5-part2.ts (stage L5P2).
// Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (rig). Rule table (who may): every GET a customer page uses and POST /api/orders: anyone; GET /api/staff/snacks, GET /api/summary,
// PUT and DELETE /api/orders/{id}: signed in; the last line of whoMay: a read nobody named is open, any other method nobody named (PUT /api/nothing-here) needs a sign-in, a cashier too; POST /api/snacks, PUT/DELETE /api/snacks/{id}, PUT /api/snacks/{id}/available, PUT and DELETE /api/special, GET and POST /api/staff/accounts,
// DELETE /api/staff/accounts/{username}: manager. Statuses (signed out | cashier | manager) for requests with an empty or bad body:
//   GET /api/staff/accounts            401 | 403 | 200          POST /api/snacks {}              401 | 403 | 400
//   GET /api/staff/snacks              401 | 200 | 200          PUT /api/snacks/99999 {}         401 | 403 | 400
//   POST /api/staff/accounts {}        401 | 403 | 400          DELETE /api/snacks/99999         401 | 403 | 404
//   PUT /api/orders/99999 {}           401 | 400 | 400          GET /api/summary                 401 | 200 | 200
//  - the wall comes first: a cashier's POST /api/staff/accounts with {} is 403 (not 400); only a manager reaches validation (400) and then the lookups (404, 409);
//  - 403 sentence "Only a manager can do this", five keys, from the same ApiErrors as every 401;
//  - POST /api/staff/accounts: 201 {"username","role"}; the same name again 409 "Username checkmaria is taken"; a bad role 400 "role must be manager or cashier"; a short password 400
//    "password must be 8 to 72 keyboard characters (no accents)"; a bad username 400 "username must be 3 to 30 lowercase letters or digits"; the stored hash is 60 characters starting $2a$10$;
//  - GET /api/staff/accounts: a list of {"username","role"}, never a hash; DELETE /api/staff/accounts/{name}: 204, an unknown name 404 "No account named X", the account you are signed in with 409
//    "You can't remove the account you are signed in with"; a removed account's old session gets 401 from /api/me;
//  - mutant "role not checked" (the `if` made `false`): a cashier's POST /api/snacks {} is 400, DELETE /api/snacks/99999 404, GET /api/staff/accounts 200.

import type { DayPlan } from "../../types";
import { lesson5Part2 } from "./lesson5-part2";
import { EXL, PREVL } from "./captured-login";
import { ACCOUNTS_MANAGER, CASHIER_WALL, MAKE_MY_CASHIER, RESTART_NOTE, SIGN_IN_REFUSED_NOTE } from "./login-commands";
import { bq, mc, mission, paste } from "./helpers";
import { codeBlock } from "@/lib/task-text";
import { ACCOUNT_CONTROLLER_V5, AUTH_WALL_V5, SQL_STAFF_DELETE_TWIN, SQL_STAFF_HASH_START, STAFF_REPOSITORY_METHOD_REMOVE } from "./login-snippets";

/** The audit of the lab: six requests with empty bodies, answered as whoever is signed in. Nothing here can write: every body is empty and DELETE names a snack nobody has. */
const AUDIT_LINE = `Promise.all([["GET", "/api/staff/accounts"], ["POST", "/api/staff/accounts"], ["DELETE", "/api/snacks/99999"], ["PUT", "/api/snacks/90/available"], ["PUT", "/api/orders/99999"], ["GET", "/api/staff/snacks"]].map(r => fetch(r[1], { method: r[0], headers: { "Content-Type": "application/json" }, body: r[0] === "GET" || r[0] === "DELETE" ? undefined : "{}" }).then(x => x.status))).then(s => console.log(s.join(" ")))`;

export const lesson5: DayPlan = {
  day: "Day 3",
  focus: "Roles: a manager and a cashier are not the same, a wall that says 401 or 403 and means it, the staff accounts, an audit and a hand-in",
  warmupGame: {
    kind: "quest",
    id: "warmup-401-or-403",
    title: "🔎 Warm-up: who are you, and what may you do?",
    intro: "A wall asks two different questions. Are you signed in? And, if you are, are you allowed to do THIS? They get different answers.",
    missions: [
      mission(
        "A stranger asks to add a snack. A cashier asks to add a snack. The owner asks to add a snack. Think about what each should get.",
        "Think about what the app knows about the stranger, and what it knows about the cashier.",
        mc(
          "What should the cashier get when they ask to add a snack?",
          "A refusal that says: I know who you are, and you may not do this",
          ["The same refusal as a stranger: Sign in first", "The snack is added"],
          "Telling a signed-in cashier to sign in first would be a lie: they are already signed in.",
        ),
      ),
      mission(
        "Two numbers do these two jobs. One says 'I do not know who you are'. The other says 'I know who you are, but not this'.",
        "You have already built the first one in Lesson 3.",
        mc(
          "Which number is 'I know who you are, but you may not do this'?",
          "403",
          ["401", "404"],
          "401 is for not signed in. 403 is for signed in but not allowed. The next video is about exactly this.",
        ),
      ),
      mission(
        "Where should that check live: in a page that hides a button from cashiers, or in the app?",
        "Think about what a person can send from the console, and what a page can do about it.",
        mc(
          "Can a page keep a cashier from adding a snack?",
          "No: a page can only hide the button; the app has to refuse the request",
          ["Yes, if the button is hidden", "Yes, if the page asks twice"],
          "Part 2 hides the buttons for politeness, and then proves from the console that the app is the real wall.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "401 Unauthorized vs 403 Forbidden, What's the difference? (VL Technology)",
      youtubeId: "hFHuXESj4nY",
      length: "1:48",
      practice: {
        intro:
          "Watch the whole video, 0:00 to 1:44. It says that 401 means you gave no credentials or wrong ones, and 403 means the server knows who you are and you still may not do this. Nothing to skip, but two things differ from your app: he talks about tokens and Basic credentials, while your app uses a session cookie, and he says 'unauthorized' is really 'unauthenticated'. That is true: the name 401 Unauthorized is old, and it means not signed in.",
        steps: [
          "Write in notes.md: in his words, when is it a 401 and when is it a 403?",
          "Write: what does he say a client should do after a 401, and after a 403?",
        ],
        note: "Your wall says 401 Sign in first and 403 Only a manager can do this. Both come out of the one advice class, in the same five keys.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: managers, cashiers and the accounts",
      intro:
        "You will teach the wall a third word, manager, add the staff accounts, make a practice cashier of your own, and ask the app what each kind of person gets. Restart after every change to a .java file. The practice cashier uses the made-up word cashier-practice-1, which is fine for an account that lives for this lesson and is removed at the end of it. A real account never uses a word that is printed in a lesson.",
      missions: [
        mission(
          "Predict first. Write in notes.md what you expect for each of these three callers (signed out, signed in as a cashier, signed in as a manager): GET /api/staff/snacks, GET /api/staff/accounts, POST /api/snacks with an empty body, PUT /api/orders/99999 with an empty body, GET /api/summary.",
          "Start from who each caller is: a stranger has no session, a cashier has one but is not a manager. For each address ask whether it belongs to managers only, to any signed-in person, or to everybody. For a request with an empty body, think about which question the app asks first: who you are, or whether the body is good.",
          mc(
            "A cashier sends POST /api/snacks with an empty body. What do you expect?",
            "403: the wall refuses before the rules about the body are asked",
            ["400, because the body is empty", "401, because they are a cashier"],
            "The wall always answers first. Only a manager reaches the rules of Week 10.",
          ),
        ),
        mission(
          "Roles in the wall. Replace AuthWall.java with this version. whoMay now has three answers, and preHandle gives two refusals: 401 when nobody is signed in, 403 when somebody is but the role is not enough:\n\n" +
            codeBlock(AUTH_WALL_V5) +
            "\n\nDo not restart after this file. Two more .java changes follow in the steps called The accounts, part one and The accounts, part two, and the second one ends with a single restart for all of them (every restart signs everybody out, so an extra one only costs you a sign-in).",
          "Keep your own package line at the top when you replace the whole file.",
          mc(
            "Why is there a 403 line AFTER the 401 line?",
            "Only a person who is signed in has a role to check: a stranger is refused first with 401",
            ["403 is more important", "A cashier is also a stranger"],
            "The order says: first who are you, then what may you do.",
          ),
        ),
        mission(
          "Read the new line  who.equals(\"manager\") && !me.get().role().equals(\"manager\").  It is the only place that compares a role.",
          "Find it in preHandle, after the line that answers 401.",
        ),
        mission(
          "Read the last line of whoMay. It is the same rule as in Lesson 4:  return read ? \"anyone\" : \"signed in\";.  A read that no line names is open, and any other method that no line names needs a sign-in from any role. So a write address of your own that you never named needs a sign-in but not a manager: if only a manager should use it, name it with the word manager above that line.",
          "Think of an address you added in an earlier make-your-own idea: which word does it get now?",
        ),
        mission(
          "DELETE /api/special is a manager's write for the same reason as PUT /api/special: the special line says every method but a read needs a manager. No line of this lesson sends it, because on a wrong app it would remove the real special; read the rule to see it.",
          "Find the special line in whoMay and read what it says about every method but a read.",
        ),
        mission(
          "The accounts, part one. In StaffRepository.java add this method just before the last closing brace, so an account can be removed:\n\n" +
            STAFF_REPOSITORY_METHOD_REMOVE,
          "The method goes inside the class: before its last closing brace, not after it.",
        ),
        mission(
          "The accounts, part two. Make AccountController.java (keep your package line):\n\n" +
            ACCOUNT_CONTROLLER_V5 +
            "\n\nRestart (every restart signs everybody out; the step called Your own cashier starts with a sign-in).",
          "A red PasswordEncoder means a missing import: it comes from org.springframework.security.crypto.password. A red StaffRepository needs no import (it is in your own package, like AccountController): it means StaffRepository.java from Lesson 2 is missing or its file is not named exactly StaffRepository.java. The app must still start: PasswordConfig from Lesson 1 provides the encoder.",
        ),
        mission(
          "Read the rules on AccountRequest: the username is 3 to 30 lowercase letters or digits, the password is 8 to 72 keyboard characters and not only spaces (a word of only spaces counts as blank, and the sign-in refuses a blank word, so nobody could ever sign in with it), the role is manager or cashier.",
          "The rules are the annotations on the fields of AccountRequest.",
        ),
        mission(
          "Read removeAccount: it asks the database for the row of the name in the address and refuses when that row's own username is the one you are signed in with. It compares the stored name because the database does not tell capitals or accents apart, so OWNER and ówner reach the same row as owner.",
          "Look at which name is compared: the one in the address, or the one the database returns.",
          mc(
            "Why does removeAccount refuse to remove the account you are signed in with?",
            "A manager who removes their own account would lock everybody out of the accounts address, with nobody left to repair it",
            ["Because a name cannot be removed twice", "Because passwords are private"],
            "It answers 409 You can't remove the account you are signed in with. You do not try it here: you read the code.",
          ),
        ),
        mission(
          "Your own cashier. Sign in on localhost:8080/login.html as owner (practice-only-1). Open the console on staff.html, replace YOURNAME in this line with your first name in lowercase letters and digits only (3 to 30 of them, for example maria), and run it. It makes your practice cashier:\n\n" +
            MAKE_MY_CASHIER +
            "\n\nWrite the status and the sentence it answers.",
          "201 means made. 409 on a second run means your first run already made it: carry on with that cashier. Only if someone else's account has that name, add a digit (and remove any extra practice cashier on the accounts page). 400 with a sentence means the name has a capital letter, a space or too few characters.",
          mc(
            "What does the answer to the account line NOT contain?",
            "A password or a hash: the app answers only the username and the role",
            ["The role", "The status"],
            "A list of accounts shows only who exists and what they may do.",
          ),
        ),
        mission(
          "Look at what is stored. In SQLTools run this statement and write what the starts_with column shows for each row:\n\n" +
            SQL_STAFF_HASH_START,
          "Read the starts_with and total_length columns row by row: is anything different between the owner and your cashier?",
          mc(
            "What does it tell you that every row starts with $2a$ and is 60 long?",
            "Both passwords were hashed on their way in: a plain word would not look like that",
            ["Both passwords are the same", "The table is broken"],
            "The account line you ran sends the word to the app, and the app hashes it before it writes the row. Nothing in the table is a password.",
          ),
        ),
        mission(
          "Audit by prediction. Here are six requests:\n\n1. GET /api/staff/accounts\n2. POST /api/staff/accounts with an empty body\n3. DELETE /api/snacks/99999\n4. PUT /api/snacks/90/available with an empty body\n5. PUT /api/orders/99999 with an empty body\n6. GET /api/staff/snacks\n\nBefore you run anything, write in notes.md which number you expect for each of three callers: a stranger, your cashier and owner (the manager).",
          "Sort the six into what belongs to managers only and what any signed-in person may use. Passing the wall is not the same as succeeding: a request can still fail afterwards, with a number that is not one of the wall's two.",
        ),
        mission(
          "Run the audit as a stranger. Open a private window (Ctrl+Shift+N) on localhost:8080/login.html, where nobody is signed in (a staff page would send a stranger away), press F12 → Console and run this line. It works on any page of your app, sends the six requests in the order of the list, every body is empty (\"{}\") so nothing is written, and prints six numbers. Write them down:\n\n" +
            AUDIT_LINE,
          "A stranger has no cookie, so the first answer of the wall is the only one that matters.",
        ),
        mission(
          "Run the audit as your cashier. In your normal window sign in on login.html as your cashier (signing in moves the browser to the staff page, and you can run the line there), run the same line in the console, and write the six numbers.",
          "Sign in on login.html each time you change person.",
        ),
        mission(
          "Run the audit as owner. Sign out, sign in on login.html as owner, run the same line on the staff page, and write the six numbers.",
          "Sign in on login.html each time you change person.",
        ),
        mission(
          "Check your predictions. Compare each of your three sets of six numbers with your notes. The cashier checkpoint line below shows part of it as true or false; this lab line gave you all six numbers for whoever was signed in.",
          "Use the reasoning of your prediction: a number that is not what you expected is a rule you read wrongly. Find the line of whoMay that decided it.",
          mc(
            "Which of the six does a cashier pass through the wall?",
            "5 and 6: changing an order and reading the staff list are for anybody signed in",
            ["1 and 2", "None of them"],
            "That is the line between a cashier and a manager in this shop: orders and the staff view, but not the menu, the special or the accounts.",
          ),
        ),
        mission(
          "Compare. After Part 1 your AuthWall.java should look like this (line 1 is your own package line; blank lines and the order of the imports do not matter):\n\n" +
            codeBlock(AUTH_WALL_V5),
          "Common differences: the account path checked after /api/staff/ (so the shorter rule wins and cashiers see the accounts), the accounts rule written so that it matches only the list address and not the address of one account, or the 403 line before the 401 one.",
        ),
        paste(
          "Write Part 1 into notes.md: the difference between 401 and 403 in your own words, the three words of whoMay, what the accounts address refuses, and what the stored hashes showed. Never write a password.",
          "Write one line for each thing in the list. The lines you ran in the lab and the table of stored hashes are where the answers are.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-roles",
      title: "🧪 Part 1 · Checkpoint: a manager and a cashier",
      intro:
        "Two lines, two people. The first runs signed in as owner (the manager). The second runs signed in as your own cashier: sign out with the bar and sign in on login.html as your cashier, typing the practice word in the page and never in the console. Nothing in them prints a password or a hash, and nothing can write: the test account of the first line is removed again.",
      tasks: [
        {
          goal: "Sign in as owner, open localhost:8080/staff.html, press F12 → Console, and run this line. It makes a test account (its name starts with check), tries the refusals (the same name twice, a role that does not exist, a short word, a username with a space and a capital letter, and a word of only spaces), reads the list, and removes every account it made. Paste what it copies.",
          command: ACCOUNTS_MANAGER,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "signed_in_as_manager", equals: true, message: "Sign in as owner on localhost:8080/login.html first, then run the line again." + SIGN_IN_REFUSED_NOTE },
            { path: "created_status", equals: 201, message: "Read created_status. A 404 means your app has no POST /api/staff/accounts: is AccountController.java in place? A 403 means the wall refused you although you signed in as owner: check the owner row's role with the step called \"Check the owner row\" in Lesson 2 (it must read manager), then the accounts line of whoMay." + RESTART_NOTE },
            { path: "created_keys", equals: "username,role", message: "The answer to a new account should have only the keys username and role." + RESTART_NOTE },
            { path: "duplicate_status", equals: 409, message: "The same username a second time should be a 409: catch DuplicateKeyException and throw a ResponseStatusException with CONFLICT." + RESTART_NOTE },
            { path: "duplicate_sentence_says_taken", equals: true, message: "The 409 sentence should say Username … is taken." + RESTART_NOTE },
            { path: "bad_role_status", equals: 400, message: "A role that is not manager or cashier should be a 400 from the @Pattern on AccountRequest." + RESTART_NOTE },
            { path: "bad_role_sentence", equals: "role must be manager or cashier", message: "The sentence for a bad role should be exactly: role must be manager or cashier." + RESTART_NOTE },
            { path: "short_password_status", equals: 400, message: "A password shorter than 8 characters should be a 400." + RESTART_NOTE },
            { path: "bad_username_status", equals: 400, message: "Check the rule for username in AccountRequest: a name with a space and a capital letter should be refused with a 400, so the rule must allow only the characters this lesson names for a username." + RESTART_NOTE },
            { path: "spaces_only_password_status", equals: 400, message: "Check the rules for password in AccountRequest: a word of only spaces should be refused with a 400 even though it is long enough, so the password needs the second rule that asks for at least one visible character." + RESTART_NOTE },
            { path: "list_status", equals: 200, message: "GET /api/staff/accounts as a manager should answer 200." + RESTART_NOTE },
            { path: "list_has_the_new_account", equals: true, message: "The list does not contain the account that was just made." + RESTART_NOTE },
            { path: "every_row_has_only_username_and_role", equals: true, message: "Every account in the list should have only the keys username and role: answer a StaffInfo, never a StaffAccount." + RESTART_NOTE },
            { path: "list_holds_no_hash", equals: true, message: "The list holds a hash. It must never leave the app." + RESTART_NOTE },
            { path: "remove_unknown_status", equals: 404, message: "Removing an account that does not exist should be a 404 with the sentence No account named …." + RESTART_NOTE },
            { path: "remove_status", equals: 204, message: "Removing the test account should answer 204." + RESTART_NOTE },
            { path: "cleaned_up", equals: true, message: "The test account was not removed. Remove names that start with check in SQLTools with DELETE FROM school.staff WHERE username LIKE 'check%'; (look at the rows first)." },
          ],
          hint: "created_status 404 means the address does not exist yet; 403 means the wall or the role check refused a manager (read the accounts line of whoMay and the role comparison, and the role of the owner row). A wrong sentence is in the @Pattern messages or the throw in addAccount. A username or a word of only spaces that is not refused with 400 means that rule of AccountRequest is missing: the line removes any account it made, so nothing is left behind.",
          solution: "// The refusals the line tries are the @Pattern rules of AccountRequest in the first block: the role, the length of the password, the characters of the username, and the password that is only spaces.\n\n" + ACCOUNT_CONTROLLER_V5 + "\n\n" + STAFF_REPOSITORY_METHOD_REMOVE + "\n\n// ---- AuthWall.java (a manager must get through to the accounts, and a cashier must not) ----\n\n" + AUTH_WALL_V5,
          example: EXL.r5Accounts,
          previousStage: PREVL.r5Accounts,
          explain: "A manager can make, list and remove accounts, every refusal has its own sentence, and a hash never leaves the app.",
        },
        {
          goal: "Sign out, sign in on login.html as YOUR cashier, open localhost:8080/staff.html and run this line in its console. It tries every write that belongs to a manager, the accounts address three ways (the list, making an account, and removing one account by a made-up name that no account has), the reads and the orders a cashier may use, and one request with no cookie for contrast. It writes nothing: every body is empty, and the name it removes does not exist. Paste what it copies.",
          command: CASHIER_WALL,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "signed_in_as_cashier", equals: true, message: "Sign in as your cashier (not as owner) on localhost:8080/login.html first, then run the line again." },
            { path: "snack_writes_refused_403", equals: true, message: "A cashier's snack and special writes should all be 403. The wall is not checking the role: only a manager may change the menu. Look at the line that compares the role." + RESTART_NOTE },
            { path: "refusal_sentence", equals: "Only a manager can do this", message: "The 403 sentence should be exactly: Only a manager can do this." + RESTART_NOTE },
            { path: "refusal_keys", equals: "timestamp,status,error,message,path", message: "The 403 should have the five keys of every error of your app: throw a ResponseStatusException from the wall." + RESTART_NOTE },
            { path: "accounts_refused_403", equals: true, message: "A cashier's request to the accounts address should be 403: /api/staff/accounts needs a manager, and the rule for it must come before the rule for the rest of /api/staff/." + RESTART_NOTE },
            { path: "one_account_removal_refused_403", equals: true, message: "A cashier asking to remove ONE account (/api/staff/accounts/ and a name) was not refused with 403. The accounts rule must cover every address under /api/staff/accounts, not only the list address: a cashier who can remove an account can remove a manager's. (A 404 means the request got past the wall.)" + RESTART_NOTE },
            { path: "staff_list_status", equals: 200, message: "A cashier should still see the staff snack list: GET /api/staff/snacks is for anybody signed in." + RESTART_NOTE },
            { path: "summary_status", equals: 200, message: "A cashier should still see the summary: GET /api/summary is for anybody signed in." + RESTART_NOTE },
            { path: "may_change_orders", equals: true, message: "A cashier must be able to change and cancel orders: the wall should let PUT /api/orders/… through for anybody signed in." + RESTART_NOTE },
            { path: "signed_out_gets_401", equals: true, message: "A request with no cookie should still be a 401, not a 403: stranger and cashier are different answers." + RESTART_NOTE },
          ],
          hint: "Look at the line of whoMay for the accounts address: it must cover the list and one account's own address alike. Then look in preHandle at the order of the questions: who you are first, which role after.",
          solution: "// ---- AuthWall.java ----\n\n" + AUTH_WALL_V5 + "\n\n// ---- the first check needs your practice cashier: signed in as owner, change YOURNAME and run this line on staff.html once, then sign in as that cashier ----\n\n" + MAKE_MY_CASHIER,
          example: EXL.r5Cashier,
          previousStage: PREVL.r5Cashier,
          explain: "A cashier is signed in and still not allowed: that is a 403. A stranger is not signed in: that is a 401. The wall tells them apart.",
        },
      ],
    },
    ...lesson5Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four roles",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student's cashier can add a snack from the console: the answer is 400 for an empty body, 201 for a good one. The student has the role comparison in the wall, written as  if (false) {  while she tested it and she forgot to put it back.",
          "What does the 403 line need to say for the cashier to be stopped?",
          mc(
            "What is wrong?",
            "The role check never runs: the cashier passes the wall, so the controller answers as it would for a manager",
            ["The cashier's password is wrong", "The snack already exists"],
            "Your checkpoint's first check, snack_writes_refused_403, catches it. A 400 where you expected 403 means the wall let the request through.",
          ),
        ),
        mission(
          "Patient 2. A student hides the Add button from cashiers on every page. She is sure no cashier can add a snack. A cashier opens the console and adds one.",
          "Where does a request go when it is sent from the console?",
          mc(
            "Why did it work?",
            "A hidden button hides a button: the request itself goes straight to the app, and only the app's wall can refuse it",
            ["The cashier hacked the page", "Hiding does not work in Chrome"],
            "Part 2 proved this from the console. The page is for comfort; the wall is for safety.",
          ),
        ),
        mission(
          "Patient 3. A student types a password with an accent on a letter into the accounts page and gets: password must be 8 to 72 keyboard characters (no accents).",
          "Which characters does the rule on password allow?",
          mc(
            "Why does the app refuse an accented letter?",
            "BCrypt can only hash up to 72 bytes, and an accented letter is more than one byte: the rule keeps characters and bytes the same by allowing only plain keyboard characters",
            ["Accents are dangerous", "The page is broken"],
            "Observed on a real build: a long password of accented letters passed a length rule, then BCrypt threw an error and the app answered 500. The rule now stops it at the door with a 400.",
          ),
        ),
        mission(
          "Patient 4. A student signed in as owner tries to remove the account owner from the accounts page. The page says Sorry: You can't remove the account you are signed in with.",
          "What would happen if a manager could remove their own account and nobody else was a manager?",
          mc(
            "Why is that sentence a good thing?",
            "It stops a manager from locking everybody out of the accounts address: somebody else has to remove them",
            ["It is a bug", "It hides the account"],
            "A refusal protects the shop from a mistake. It is a 409: the request conflicts with the state of things.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When someone can do what they should not, I first check …'.",
          "Patients 1 and 2 give you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own roles",
      intro: "Make the roles your own. Do at least one idea; if you have time, do more. Use made-up words only and remove any account you make.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) decide whether a cashier should be allowed to turn a snack on and off the menu (PUT /api/snacks/{id}/available), change the line in whoMay, restart, test it with your cashier, and put it back; (2) write on a page of notes.md a rule table with three columns, stranger, cashier and manager, for twelve addresses of your own; (3) find out what the wall says for a manager who sends a request to an address nobody built; (4) write what a third role, for example a trainee who can only read, would need: which two files change?",
          hint: "Idea 1: the line that decides is in whoMay. Idea 3: try an address under /api/staff/ that nobody built, signed in as a manager and signed out, and compare. Then, signed in as your cashier, send a PUT with an empty body to /api/nothing-here: the last line of whoMay only asks for a sign-in, so the wall lets a cashier through and the 404 you see is Spring's, not the wall's. Then try a wrong method on an address that does exist (for example DELETE on /api/staff/snacks): which answer comes, and does it come from the wall?",
        },
        paste(
          "Paste what you tried: what you did, and what you saw.",
          "Start with the idea you picked and what you changed, then what you saw when you tried it: the page, the console answer or the terminal is where you saw it. Never paste a password.",
          "Paste what you tried and what you saw",
        ),
      ],
    },
    {
      id: "self-audit",
      title: "🔍 Audit your own app",
      steps: [
        "Run your app, open each page and address at localhost:8080, and mark each line ✅ or ❌ honestly, by doing it, not from memory. Things that change data use a snack or an account of your own, and you remove them afterwards. The lines follow the order of the lessons. A lesson that has two lines gives Part 1 first and then Part 2; the others have one line.",
        "Lesson 1, Part 1. pom.xml has spring-security-crypto and PasswordConfig gives the app a BCrypt PasswordEncoder. The staff table has username, password_hash and role, and its owner row holds a stored value, never the word itself, made by your own app (Lesson 1) or by the repair step of Lesson 2. The same word hashed twice (two different 60-character hashes that both matched) cannot be run again, because Lesson 2 removed the scratch controller on purpose and it stays removed: mark that part from what your notes.md says you saw.",
        "Lesson 1, Part 2. A stored hash starts with $2a$10$; the table cannot tell anyone how long a password was or whether two people chose the same one.",
        "Lesson 2, Part 1. POST /api/login answers 200 with only a username and a role; an unknown name and a wrong word get the same 401 sentence; a blank field is a 400; GET /api/me says who is signed in or 401 Not signed in; POST /api/logout is a 204, also when nobody is signed in. No answer holds a hash. The scratch controller is gone: the two scratch addresses of Lesson 1 are answered by no code of yours.",
        "Lesson 2, Part 2. login.html signs a person in through api.js; the session cookie is HttpOnly and document.cookie does not show it; a restart signs everybody out.",
        "Lesson 3. One interceptor, registered in WebConfig, guards everything under /api/staff/ and /api/summary and reads the address with getServletPath(); a stranger gets 401 Sign in first in the five keys; the menu and the sign-in stay open. api.js sends a 401 to login.html?next=…, login.js brings the person back, and staff.html shows who is signed in and a Sign out button.",
        "Lesson 4. whoMay is the rule table: every write on snacks, the special and orders needs a sign-in, and so does any write nobody named, a customer can still read the menu and place an order, and a stranger's refusal comes before any rule about the body. The add, edit, special and orders pages have the bar.",
        "Lesson 5, Part 1. A cashier gets 403 Only a manager can do this for every write on snacks and the special and for the accounts address, and passes the wall for the staff reads and for changing orders. AccountController makes, lists and removes accounts, and the list shows only usernames and roles.",
        "Lesson 5, Part 2. A cashier does not see the manager's parts of the pages, and the console proves the app still refuses them; accounts.html lists, adds and removes accounts for a manager.",
        "Everything from Weeks 5 to 10 still works signed in as a manager, and a customer can still read the menu and order with nobody signed in.",
        "No password, no hash and no cookie value is written in my notes.md, my turn-ins or my screenshots, and I know why the practice words in the lessons are only for accounts that are removed afterwards.",
        "My ledger and my staff table have no leftovers: no snack named Check…, no account whose name starts with check (the practice row twin has its own line in this list), my practice cashier is still there only until I finish the hand-in below, and Kutsinta is on the menu at price 10.",
        "The twin row. In SQLTools, run this and look for the row named twin:\n\nSELECT username, role FROM school.staff;\n\nIt was made in Lesson 1, Part 2 from a hash of a printed practice word, and should be gone. If it is still there, run this statement. It has a WHERE, so it removes only that row and never your owner row:\n\n" +
          SQL_STAFF_DELETE_TWIN,
        "My notes.md has the story of the first login's two mistakes, the first wall's mistake, the first rule table's mistake and this lesson's 401 and 403.",
        "For every ❌: fix it now. Everything you need is in Lessons 1 to 5, and the time is yours.",
      ],
      tip: "Not sure how to fix a ❌? Go back to the lesson it came from: hashing and the staff table → Lesson 1. The login, the session and login.html → Lesson 2. The wall and the pages that send you to sign in → Lesson 3. The rule table → Lesson 4. Roles and accounts → this lesson. The checkpoints of Lessons 2 to 5 still work: run their lines again and paste the answer, and it tells you the first thing that is wrong. The lines of Lesson 1 do not: they needed the scratch controller that Lesson 2 removed, and it must stay removed, so for Lesson 1 use your notes.md and the staff table.",
      submit: "Paste the list with your ✅/❌ marks (never any part of application.properties, no password, no hash), and for each ❌ you fixed, one line on what was wrong",
    },
    {
      kind: "upload",
      id: "screenshot-whole-week",
      title: "📸 Hand in: your own cashier, refused by your own wall",
      intro: "Proof that the wall and the roles work together, on an account that has your name and exists only for this hand-in.",
      steps: [
        "Sign out with the bar. Sign in on localhost:8080/login.html as YOUR cashier (the account you made with your first name in this lesson). Type the practice word in the page's box, never in a note or a message.",
        "Open localhost:8080/staff.html. The bar says Signed in as, your name and (cashier). The table of snacks has no Actions column and no Add form.",
        "Press F12 → Console, and run this line. Its answer should show signed_in_as with your name, snack_writes_refused_403 true, accounts_refused_403 true, one_account_removal_refused_403 true and signed_out_gets_401 true:\n\n" +
          CASHIER_WALL,
        "Close any tab that shows application.properties before the screenshot, and do not open one. Arrange the browser with the staff page and the console's answer next to it.",
        "Press Windows+Shift+S and capture the whole screen. It is saved in Pictures → Screenshots; upload it below.",
        "Afterwards sign out, sign in as owner, open localhost:8080/accounts.html and remove your own cashier with its Remove button. Your practice account was for the hand-in only.",
      ],
      proves: "that your own app signed a cashier in under your name, answered 403 Only a manager can do this to every manager's write, and answered 401 to a request with no cookie: the whole of Lessons 1 to 5 in one screen.",
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-roles",
    title: "⚔️ Boss battle: The Wrong Hat",
    intro: "The Wrong Hat is a person doing something their role does not allow. Tell 401 from 403 and stop them.",
    boss: { name: "the Wrong Hat", emoji: "🎩" },
    questions: [
      bq("A stranger asks to add a snack. The answer is:", "401 Sign in first", ["403", "404"], "The wall does not know who they are."),
      bq("A signed-in cashier asks to add a snack. The answer is:", "403 Only a manager can do this", ["401", "201"], "The wall knows who they are and what they may not do."),
      bq("What is the difference between 401 and 403?", "401: I do not know who you are. 403: I do know, and you may not do this", ["They mean the same", "401 is for managers"], "It is the whole video, in one line."),
      bq("Where is the role compared in the wall?", "In one place, after it knows somebody is signed in", ["In every page", "In api.js"], "One place means one place to check."),
      bq("A cashier sends POST /api/staff/accounts with an empty body. What do they get?", "403: the wall answers before any rule about the body", ["400", "201"], "Only a manager reaches validation."),
      bq("A cashier changes an order. What do they get?", "The controller's answer: the wall lets anybody signed in through", ["403", "401"], "Orders are for the whole staff."),
      bq("What does GET /api/staff/accounts answer a manager?", "A list of usernames and roles, never a hash", ["A list with hashes", "403"], "It answers a StaffInfo for every row."),
      bq("Why can a manager not remove the account they are signed in with?", "They could lock everybody out: the app answers 409 You can't remove the account you are signed in with", ["It is a bug", "Passwords are private"], "A refusal that protects the shop from a mistake."),
      bq("Why does the password rule allow only plain keyboard characters?", "BCrypt hashes at most 72 bytes: accented letters take more than one byte", ["Accents are rude", "MySQL cannot store them"], "Observed: otherwise a long accented password made BCrypt throw a 500."),
      bq("A page hides the Add button from cashiers. Can a cashier still add a snack?", "Yes, from the console, unless the app's wall refuses: the page is not the wall", ["No", "Only on Chrome"], "Part 2 proved it."),
      bq("Which order does the wall keep?", "401 or 403 first, then validation (400), then lookups (404, 409)", ["Validation first", "Lookups first"], "A refusal that comes first tells a stranger nothing about your data."),
    ],
  },
  practice: {
    intro: "Exit ticket: write your answers to these in notes.md. You will paste them into the turn-in box at the end of this Day, together with the exit ticket of Lesson 6.",
    steps: [
      "In your own words: what are 401 and 403, and which of your lessons produced each?",
      "What does a cashier get for each kind of request, and what does a manager get?",
      "Why is hiding a button not the same as a wall, and how did you prove it?",
      "What does the staff table hold, what does the accounts address answer, and what never leaves the app?",
      "Which part of this week's first five lessons mattered most for the canteen, and why?",
      "What would you build next on this site?",
      "What surprised you or broke in these lessons, and why it happened.",
      "One question you still have.",
    ],
    note: "Your canteen now has a staff sign-in that hashes passwords, a session, a wall with two refusals, a rule table and two roles. In the next lesson a signed-in person changes their own password, and you audit that no password and no hash is ever answered or logged.",
  },
};
