// unit3-week11 · Lesson 1, Part 2 — reading a hash: what is in it, what `matches` does, why the table cannot tell you a password
//
// Stage L1P2: the scratch controller can also check a word against a row of `staff` (HASH_SCRATCH_V2). Observed on the rig:
//  - /api/scratch/check?username=owner&word=<the word the row was made from> answers {"found":true,"matches":true}; a wrong word matches false;
//    a name nobody has answers {"found":false,"matches":false};
//  - a capital letter, a space at the end, a shorter word and an empty word all fail to match (capital letters and spaces count);
//  - a hash is $2a$10$ (7 characters) + 22 characters of salt + 31 characters of hash = 60.

import type { DayGame } from "../../types";
import { EXL, PREVL } from "./captured-login";
import { CHECK_EDGES, CHECK_OWNER } from "./login-commands";
import { mc, mission, paste } from "./helpers";
import { HASH_SCRATCH_V2, SQL_STAFF_CREATE, SQL_STAFF_DELETE_TWIN, SQL_STAFF_INSERT_OWNER, SQL_STAFF_INSERT_TWIN, SQL_STAFF_REPAIR_OWNER, SQL_STAFF_SHAPE, SQL_STAFF_TWIN_COMPARE } from "./login-snippets";

export const lesson1Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-reading-a-hash",
    inline: true,
    title: "🛠️ Part 2 · Lab: reading a hash, and checking a word against one",
    intro:
      "Part 1 put a hash in your table. Part 2 looks at what is inside it, makes a second row from the same word to prove the salt, and then asks the app to check a word against a row. Restart after every change to a .java file. Never paste a hash into a note or a message.",
    missions: [
      mission(
        "Look at the shape of what you stored. In SQLTools run this statement and write what it shows in each column:\n\n" +
          SQL_STAFF_SHAPE,
        "Read the two new column names of the result: algorithm_and_cost and total_length. For each one, say what part of the hash it is about. If MySQL says the table does not exist, it was never made: run the statements of the step called \"The table\" in Part 1 of this lesson first, then \"The first manager\".",
        mc(
          "What do the first seven characters of a BCrypt hash, $2a$10$, tell you?",
          "The recipe that made it (2a) and its cost setting (10, meaning 2 to the power 10 rounds of work): neither is secret",
          ["The first letters of the password", "The date and time it was made"],
          "After those seven characters come 22 characters of salt and 31 of hash: 7 + 22 + 31 = 60.",
        ),
      ),
      mission(
        "Make a twin. Open localhost:8080/api/scratch/hash?word=practice-only-1 again and copy a NEW hash (the same word, a different hash). Put it where PASTE_A_SECOND_HASH_HERE is in this statement and run it, then run the second statement:\n\n" +
          SQL_STAFF_INSERT_TWIN +
          "\n\n" +
          SQL_STAFF_TWIN_COMPARE +
          "\n\nWrite what same_hash and same_salt say. A 0 means no.",
        "The second statement answers two questions about the two rows, same_hash and same_salt, each as 0 or 1. Read each one and say what it tells you about two hashes of one word. If MySQL says  Duplicate entry 'twin'  the twin row is already there (the username is the primary key): you already ran this statement, so carry on and run the second statement.",
        mc(
          "Two accounts have the same password. What do their hashes look like?",
          "Different from each other, and so are their salts: nobody can tell from the table that two people chose the same word",
          ["The same, so a thief can spot shared passwords", "The same salt but a different hash"],
          "That is what the salt is for. A thief who finds one password cannot use the table to find everybody who chose it too.",
        ),
      ),
      mission(
        "Tidy up the twin. Run this statement. It has a WHERE, so it removes only the twin and never your owner row:\n\n" +
          SQL_STAFF_DELETE_TWIN,
        "Run again the statement that shows LEFT(password_hash, 7), the one from the step called \"Look at the shape of what you stored\": only your owner row should be left.",
      ),
      mission(
        "Teach the scratch controller to check. Replace the whole file HashScratchController.java with this one (keep your package line as line 1). It has a second address that reads the stored hash of a username and asks the encoder whether a word matches it. Restart the app:\n\n" +
          HASH_SCRATCH_V2 +
          "\n\nRead check(). It selects ONE column, the hash, for a username with a ? and .param(...) as in Week 8. If there is no such row it answers found false. If there is, it answers found true and whether the word matches.",
        "If the app does not start, the terminal shows why: a missing import for JdbcClient is the usual reason.",
        mc(
          "Which two things does the check address need from the app?",
          "The PasswordEncoder (to compare) and the JdbcClient (to read the stored hash)",
          ["The browser and the session", "Only the PasswordEncoder"],
          "It still does not sign anybody in. It only answers a question.",
        ),
      ),
      mission(
        "Ask it. Open these three addresses one after the other and write what each one answers. The first uses your owner row and the word you made it from. The second uses a wrong word. The third uses a name nobody has:\n\n" +
          "localhost:8080/api/scratch/check?username=owner&word=practice-only-1\n\n" +
          "localhost:8080/api/scratch/check?username=owner&word=wrong-word-1\n\n" +
          "localhost:8080/api/scratch/check?username=nobody&word=practice-only-1",
        "found says whether a row with that username exists. matches says whether the word fits its hash. If an address answers with an error 500, the app failed while answering: read the red text in the terminal, and check that the staff table exists (the step called \"The table\" in Part 1 of this lesson makes it).",
        mc(
          "What does the last address answer, and why does that matter for the sign-in?",
          "found false and matches false: an unknown name and a wrong word both end in matches false, and the sign-in can treat them the same",
          ["An error 500", "found true and matches true"],
          "Lesson 2 uses this: a sign-in that answers the same for both does not tell a stranger which usernames exist.",
        ),
      ),
      mission(
        "Try the finest edges. Change the word in the address that uses your owner row and the right word: a capital P at the start, a space at the end (type %20 after the word), a shorter word, and no word at all. Write which of them still match.",
        "Change one thing at a time and read matches after each change.",
        mc(
          "Which of those still match?",
          "None of them: every character counts, capital letters and spaces too",
          ["The capital letter one", "The one with a space at the end"],
          "That is why a person who has Caps Lock on cannot sign in, and why a sign-in must never trim a password.",
        ),
      ),
      mission(
        "Think like a thief. Somebody copies your staff table. Write what they CAN learn from it and what they CANNOT.",
        "Look at what the statement that showed the shape of the stored row displayed. What is the same for every row, and what is different?",
        mc(
          "What can a person who copies the staff table NOT learn?",
          "How long a password was, whether two people share one, and the password itself",
          ["Who the managers are", "Which usernames exist"],
          "They can still read the usernames and roles. The hash protects the password, not the names.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: what is inside a BCrypt hash, what you learned from the twin, what matches does, and why an unknown name and a wrong word give the same kind of answer. Never copy a hash.",
        "Write one line for each thing in the list, looking back at the steps called \"Look at the shape of what you stored\", \"Make a twin\", \"Try the finest edges\" and \"Think like a thief\".",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-check-a-word",
    title: "🧪 Part 2 · Checkpoint: your app checks a word against the table",
    intro:
      "Each line runs in the console of a page of YOUR app and only asks questions: it never signs anyone in and never changes a table. They use your owner row and its practice word, practice-only-1, and made-up wrong words.",
    tasks: [
      {
        goal: "Run this line on a page of your app. It asks the check address about your owner row with the right word, with a wrong word, and about a name nobody has. Paste what it copies.",
        command: CHECK_OWNER,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "check_address_found", equals: true, message: "Read the status key. Your app has no /api/scratch/check (nobody built that address), or something else answered there. Did you replace HashScratchController.java with the second version and restart the app?" },
          { path: "check_address_refused_the_request", equals: false, message: "Compare the names of the parameters of your check address in HashScratchController.java with the second version in the lab, letter for letter: the address is there but answered 400, which means it refused the request. Save, stop the app, run it again, then run the line again." },
          { path: "app_failed_while_answering", equals: false, message: "Look at the red text in the terminal: the app failed while answering, most often because the staff table is missing or a column is named differently. Run the statements of the step called \"The table\" in Part 1 of this lesson; if MySQL says the table already exists, check it is in the right database (run  SHOW TABLES FROM school;  and look for staff), then compare its column names with the second statement." },
          { path: "owner_row_found", equals: true, message: "There is no row called owner in your staff table. Insert it with the statement of Part 1, with the hash of practice-only-1." },
          { path: "right_word_matches", equals: true, message: "Run the SELECT of the step called \"The first manager\", the one that shows hash_length: if it is not 60, the hash was cut off or has a space or a line break inside. Copy a fresh hash from your scratch address and run the UPDATE that repairs the owner row (it is in the hint of that same step). If the length is 60, check the hash was made from exactly practice-only-1." },
          { path: "wrong_word_matches", equals: false, message: "A wrong word matched. matches must be encoder.matches(word, stored): the typed word first, the stored hash second." },
          { path: "unknown_name_found", equals: false, message: "A name nobody has was found. When the SELECT finds no row, the answer must be found false." },
          { path: "unknown_name_matches", equals: false, message: "A name nobody has matched. With no row there is nothing to match, so matches must be false." },
        ],
        hint: "If the answer says app_failed_while_answering true, the address exists but the app failed: read the red text in the terminal, and check that the staff table is there. If right_word_matches is false while owner_row_found is true, look at the row: how long is the text in the hash column, and which word was it made from? A hash that is cut off, or has a space or a line break inside, is the usual cause, and the INSERT cannot fix it (Duplicate entry 'owner'). Repair the row with the UPDATE that has a WHERE: it is in the hint of the step called \"The first manager\" and in the Stuck solution of this task.",
        solution:
          HASH_SCRATCH_V2 +
          "\n\nThe table and the owner row the line looks for (in SQLTools; if the answer says app_failed_while_answering true, the table is most likely missing, so run the CREATE TABLE first; paste the hash you made from practice-only-1 where the placeholder is, and never write that hash in a note):\n\n" +
          SQL_STAFF_CREATE +
          "\n\n" +
          SQL_STAFF_INSERT_OWNER +
          "\n\nIf the owner row is already there but its hash is cut off or has a space inside (the INSERT says Duplicate entry 'owner'), repair that one row instead:\n\n" +
          SQL_STAFF_REPAIR_OWNER +
          "\n\nTo see what is stored without showing a hash:\n\n" +
          SQL_STAFF_SHAPE,
        example: EXL.r1CheckOwner,
        previousStage: PREVL.r1CheckOwner,
        explain: "The right word matches, a wrong word does not, and a name that is not in the table is simply not found.",
      },
      {
        goal: "Run this line on a page of your app. It tries the edges: capital letters, a space at the end, a shorter word and an empty word. Paste what it copies.",
        command: CHECK_EDGES,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "check_address_found", equals: true, message: "Read the status key. Your app has no /api/scratch/check (nobody built that address), or something else answered there. Did you replace HashScratchController.java with the second version and restart the app?" },
          { path: "check_address_refused_the_request", equals: false, message: "Compare the names of the parameters of your check address in HashScratchController.java with the second version in the lab, letter for letter: the address is there but answered 400, which means it refused the request. Save, stop the app, run it again, then run the line again." },
          { path: "app_failed_while_answering", equals: false, message: "Look at the red text in the terminal: the app failed while answering, most often because the staff table is missing or a column is named differently. Run the statements of the step called \"The table\" in Part 1 of this lesson; if MySQL says the table already exists, check it is in the right database (run  SHOW TABLES FROM school;  and look for staff), then compare its column names with the second statement." },
          { path: "right_word_matches", equals: true, message: "The right word does not match your owner row, so the edges cannot be tested. Fix that first (the checkpoint task that asks about your owner row shows why)." },
          { path: "capitals_matter", equals: true, message: "A word with capital letters matched. A password is compared exactly: encoder.matches(word, stored) with no changes to the word." },
          { path: "a_space_matters", equals: true, message: "A word with a space at the end matched. A password is compared exactly, so the word is never trimmed." },
          { path: "a_shorter_word_fails", equals: true, message: "A shorter word matched. matches must compare the whole word." },
          { path: "an_empty_word_fails", equals: true, message: "An empty word was accepted as a match. An empty word must never match a stored hash." },
        ],
        hint: "Nothing in the controller changes the word before it asks the encoder: no toLowerCase, no trim. If the answer says app_failed_while_answering true, the app failed while answering: read the red text in the terminal.",
        solution:
          HASH_SCRATCH_V2 +
          "\n\nThe line also needs the table and the owner row (in SQLTools; if the table is missing, run the CREATE TABLE first, and paste the hash you made from practice-only-1 where the placeholder is):\n\n" +
          SQL_STAFF_CREATE +
          "\n\n" +
          SQL_STAFF_INSERT_OWNER,
        example: EXL.r1CheckEdges,
        previousStage: PREVL.r1CheckEdges,
        explain: "A password is compared exactly. Every character, capital letters and spaces included, has to be right.",
      },
    ],
  },
];
