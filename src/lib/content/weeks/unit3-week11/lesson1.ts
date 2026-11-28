// unit3-week11 · Lesson 1 — Why a password is never stored: a word hashed twice, the staff table, the first manager row
//
// Start state: Week 10's final app. This lesson adds one dependency (spring-security-crypto: it only hashes, it adds no sign-in), a PasswordConfig bean
// and a SCRATCH controller (HashScratchController, removed again in Lesson 2). Part 1 hashes a made-up word twice and makes the `staff` table with its
// first manager row; Part 2 reads a hash and checks a word against it. Stages: L1 (Part 1), L1P2 (Part 2) in login-snippets.ts.
// Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (rig, headless Chrome):
//  - L1 answers the 46-request battery exactly as Week 10 did: the library switches nothing on (no generated password line, no new header);
//  - GET /api/scratch/hash?word=practice-only-1 twice: two different 60-character hashes that start $2a$10$, first_matches and again_matches true, same_text false;
//  - DESCRIBE staff: varchar(30) PRI, varchar(100), varchar(10);
//  - /api/scratch/check: the right word {"found":true,"matches":true}, a wrong word matches false, an unknown name {"found":false,"matches":false};
//  - without the dependency Maven says: package org.springframework.security.crypto.password does not exist (and ...crypto.bcrypt), cannot find symbol class PasswordEncoder;
//  - a made-up artifact name: 'dependencies.dependency.version' for org.springframework.security:spring-security-crypt:jar is missing.

import type { DayPlan } from "../../types";
import { lesson1Part2 } from "./lesson1-part2";
import { EXL, PREVL } from "./captured-login";
import { HASH_SIZES, HASH_TWICE } from "./login-commands";
import { bq, mc, mission, paste } from "./helpers";
import { HASH_SCRATCH_V1, PASSWORD_CONFIG, POM_CRYPTO_DEP, PRACTICE_WORD, SQL_STAFF_CREATE, SQL_STAFF_DESCRIBE, SQL_STAFF_INSERT_OWNER, SQL_STAFF_REPAIR_OWNER, SQL_STAFF_SELECT } from "./login-snippets";

export const lesson1: DayPlan = {
  day: "Day 1",
  focus: "Why a password is never stored: hash a word twice, make the staff table, and put the first manager in it",
  warmupGame: {
    kind: "quest",
    id: "warmup-what-to-store",
    title: "🔎 Warm-up: what should a table hold?",
    intro: "Your canteen app is about to get a staff sign-in. Before any code, decide what the table behind it should hold.",
    missions: [
      mission(
        "Think about who can read a database table: you, anyone who borrows your laptop, anyone who gets a copy of the data. Now think about a staff member's password.",
        "Think about who can open a table, and what they could do with every row of it.",
        mc(
          "Why is it a bad idea for the table to hold the passwords themselves?",
          "Whoever can read the table can read every password and sign in as anybody",
          ["The table would be too slow", "MySQL cannot store text"],
          "A table is read by many things: backups, other programs, a copy on a stick. A password should not be in any of them.",
        ),
      ),
      mission(
        "So what could the table hold instead? Something made FROM the password, that can check a word later but cannot give the word back.",
        "Read the task again: what is it made FROM, and what can it not do?",
        mc(
          "What is a hash?",
          "A long jumble of characters made from a word by a recipe that only works one way",
          ["The word with its letters swapped", "A copy of the word locked with a key"],
          "Hashing is not locking. A locked word can be unlocked with the key. A hash has no key: there is nothing to unlock.",
        ),
      ),
      mission(
        "How could the app tell that someone typed the right password if it never keeps the password? Guess before you read on.",
        "The app keeps something about the word. Think about what it could do with a word typed later.",
        mc(
          "How does the app check a typed word against a stored hash?",
          "It runs the recipe on the typed word and compares the result with the stored hash",
          ["It reads the password from the table", "It asks the browser to remember it"],
          "That is the whole idea of this week's first lessons. You build it, one piece at a time.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Password Hashing, Salts, Peppers | Explained! (Seytonic)",
      youtubeId: "--tnZMuoK3E",
      length: "4:29",
      practice: {
        intro:
          "Watch 0:00 to 2:50: what a hash is, why the table stores the hash and not the password, how a login compares hashes, and what a salt is. Stop at 2:50. Skip the rest: he explains peppers, which your app will not use, and he uses MD5 for his examples. MD5 is old and fast; your app uses BCrypt, which is made to be slow. He also says the same word always gives the same hash. That is true of plain hashing, and you will see in the lab that it is NOT true once a salt is added.",
        steps: [
          "Write in notes.md: he says that the same input always gives the same output. Then he adds a salt. What does a salt change about two people who chose the same password?",
          "Write: where does he say the salt is kept, and why is it not a secret?",
        ],
        note: "He talks about a website's database. Yours is the canteen's. The idea is the same: the table never holds the word.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: hash a word twice, then make the staff table",
      intro:
        "You will add one library, ask your own app to hash a made-up word twice, and make the table that the staff sign-in will use. Restart the app after every change to a .java file or to pom.xml. The made-up word is practice-only-1. It is a practice word on purpose: never put a real password in a web address, in a note or in a message. A later lesson has you choose your own.",
      missions: [
        mission(
          "Start from a working app. Run it, open localhost:8080/api/snacks and check you get your menu. This lesson changes nothing about what the app already does.",
          "If it does not start, stop here and fix it first: nothing in this lesson works on a broken app.",
          mc(
            "What should every address of your app do after this lesson?",
            "Answer exactly as before: this lesson only adds a library, a scratch address and a table",
            ["Ask for a sign-in", "Answer slower"],
            "Nothing is locked yet. The lock comes in Lesson 3.",
          ),
        ),
        mission(
          "The library. Open pom.xml. Inside  <dependencies>  add this block next to the others, save, stop the app (red square) and run it again from above main. The first start may take longer while Maven fetches new files:\n\n" +
            POM_CRYPTO_DEP +
            "\n\nNo version number: Spring Boot already knows which one fits. If VS Code asks to synchronize the Java classpath, click Yes. If the next files stay red, press Ctrl+Shift+P and run  Java: Reload Projects.",
          "A red error after saving means the block is outside  <dependencies>  or a closing tag is missing. The artifact is spelled  spring-security-crypto.",
          mc(
            "The library has security in its name. Does adding it lock any of your addresses?",
            "No: it only holds the hashing recipes, and nothing uses them yet",
            ["Yes: every address now asks for a sign-in", "Yes: the app now shows a login page"],
            "It was tried on a real build: every address answered as before and the terminal printed no password line. The lock is code you write yourself in Lesson 3.",
          ),
        ),
        mission(
          "The recipe. In the same folder as SnackController.java make a new file PasswordConfig.java. Keep your package line as line 1 and put this after it:\n\n" +
            PASSWORD_CONFIG +
            "\n\nRead it slowly. @Configuration marks a class that makes things for the app. @Bean marks a method whose answer the app keeps and hands out. BCryptPasswordEncoder is the recipe.",
          "Every import must be there; VS Code offers it when you hover a red name. The class needs @Configuration or Spring never reads it.",
          mc(
            "What does PasswordConfig give your app?",
            "One PasswordEncoder, made with the BCrypt recipe, that any class can ask for in its constructor",
            ["A table of passwords", "A login page"],
            "A class that lists a PasswordEncoder in its constructor receives this one, the same way your controller receives a repository.",
          ),
        ),
        mission(
          "A scratch controller. Make another file HashScratchController.java in the same folder. Keep your package line, then add:\n\n" +
            HASH_SCRATCH_V1 +
            "\n\nIt is scratch: it exists only to let you look at hashing, and Lesson 2 removes it. It hashes the word twice, asks the encoder whether each hash matches the word, and answers all of it. Stop the app and run it again.",
          "If the app refuses to start, read the first lines of the terminal: a missing PasswordConfig or a missing import shows there.",
          mc(
            "Why does the scratch controller hash the SAME word twice?",
            "To see whether two hashes of one word are equal",
            ["Because one hash can be wrong", "Because MySQL needs two"],
            "That is the surprise of this lesson. Look at the answer next.",
          ),
        ),
        mission(
          "Look at it. Open localhost:8080/api/scratch/hash?word=practice-only-1 and read the whole answer. Write what the keys hash and again look like, whether they are the same text, and what first_matches, again_matches and same_text say.",
          "Compare the first few characters of hash and again, and the rest. Count how long one of them is.",
          mc(
            "The same word was hashed twice. What did you get?",
            "Two different long texts, and the encoder says each of them matches the word",
            ["The same text twice", "Two copies of the word"],
            "A random piece of text, the salt, is mixed in each time and kept inside the hash. So the hashes differ, but matches still works.",
          ),
        ),
        mission(
          "The table. In SQLTools, run this statement, then the second one, and write what it shows for each column. The statements say school.staff because your app always looks in the school database: naming it means they work whichever connection is active, so the table lands where the app looks.\n\n" +
            SQL_STAFF_CREATE +
            "\n\n" +
            SQL_STAFF_DESCRIBE,
          "If MySQL says the table already exists, it is there, but check it is in the right database: run  SHOW TABLES FROM school;  and look for staff in the list.",
          mc(
            "Why is password_hash a VARCHAR(100) and username the PRIMARY KEY?",
            "A BCrypt hash is 60 characters, so 100 is room enough; two staff members cannot share a username",
            ["A hash is exactly 100 characters long", "A primary key hides the password"],
            "The key is the username, so the table can never hold two accounts with the same name.",
          ),
        ),
        mission(
          "The first manager. Go back to the answer from localhost:8080/api/scratch/hash?word=practice-only-1 (run it again for a fresh one if you like). Copy only the text of  hash , the part between the quotes: it starts with $2a$10$ and is 60 characters long. Put it where PASTE_THE_HASH_HERE is in this statement and run it, then run the second statement:\n\n" +
            SQL_STAFF_INSERT_OWNER +
            "\n\n" +
            SQL_STAFF_SELECT +
            "\n\nThe row you made is called owner, it is a manager, and the word behind its hash is " +
            PRACTICE_WORD +
            ".",
          "If MySQL says the table does not exist, run the statements of the step called \"The table\" first. Keep the single quotes of the statement and leave out the quotes of the answer. A hash with a space or a piece missing never matches later. Look at hash_length: if it is not 60, the hash was cut off, or has a space or a line break inside. If MySQL says  Duplicate entry 'owner'  the row is already there (the username is the primary key), so the INSERT cannot run twice. To fix that row, copy a fresh hash from your scratch address and run this instead. It has a WHERE, so it changes only the owner row:\n\n" + SQL_STAFF_REPAIR_OWNER + "\n\nPut the fresh hash where PASTE_THE_VALUE_HERE is, keep the single quotes, then run the SELECT again: hash_length must be 60.",
          mc(
            "What does hash_length show for your row?",
            "60: a hash is always the same length, whatever the word was",
            ["The length of the password", "100, the size of the column"],
            "The table cannot tell you how long the password was. Part 2 looks at what a hash does tell you.",
          ),
        ),
        mission(
          "Compare. After Part 1 your pom.xml block, PasswordConfig.java and HashScratchController.java should look like this (line 1 of each Java file is your own package line; blank lines and the order of the imports do not matter):\n\n" +
            "// ---- pom.xml ----\n\n" +
            POM_CRYPTO_DEP +
            "\n\n// ---- PasswordConfig.java ----\n\n" +
            PASSWORD_CONFIG +
            "\n\n// ---- HashScratchController.java ----\n\n" +
            HASH_SCRATCH_V1,
          "Common differences: the dependency outside <dependencies>, a missing @Configuration or @Bean, an import forgotten (a red name).",
        ),
        paste(
          "Write Part 1 into notes.md: what you added to pom.xml and why it locks nothing, what PasswordConfig gives the app, what the same word gave when you hashed it twice, and what the staff table holds and does not hold. Never copy a hash into your notes.",
          "Write one line for each thing in the list. For the last one, look again at the statement you ran in the lab to make the owner row, and ask what it put in each column.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-hash-twice",
      title: "🧪 Part 1 · Checkpoint: your app hashes a word",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). The lines hash the made-up word check-practice-1, which belongs to no account, and print lengths and yes/no answers: never a hash. They change nothing in your ledger.",
      tasks: [
        {
          goal: "Open localhost:8080/staff.html (or any page of your app), press F12 → Console, and run this line. It asks your scratch address to hash one made-up word twice. Paste what it copies.",
          command: HASH_TWICE,
          checks: [
            { is: "object", message: "This should be one small object starting with {." },
            { path: "endpoint_found", equals: true, message: "Your app has no /api/scratch/hash. Is HashScratchController.java in the same folder as SnackController.java, with @RestController, and did you restart the app?" },
            { path: "two_hashes_differ", equals: true, message: "The two hashes of one word came out equal. Hash with encoder.encode(word) twice: a BCrypt encoder puts a fresh salt into each." },
            { path: "first_matches", equals: true, message: "The encoder says the first hash does not match the word. Ask it with encoder.matches(word, first): the word first, the hash second." },
            { path: "again_matches", equals: true, message: "The encoder says the second hash does not match the word. Ask it with encoder.matches(word, second)." },
            { path: "hash_length", equals: 60, message: "A BCrypt hash is 60 characters long. Is the encoder a BCryptPasswordEncoder in PasswordConfig?" },
            { path: "starts_with", equals: "$2a$10$", message: "A BCrypt hash starts with $2a$10$. Is the encoder a BCryptPasswordEncoder, made with new BCryptPasswordEncoder() and no arguments?" },
            { path: "word_not_inside", equals: true, message: "The word can be read inside the hash. A hash must not contain the word." },
          ],
          hint: "If endpoint_found is false, the address does not exist: check the file and restart. If it is true, look at which check failed. The two-hashes and matches checks are about how HashScratchController calls the encoder (a call to encode for each hash, and matches with the word first). The length and first-characters checks are about the encoder that PasswordConfig builds.",
          solution: POM_CRYPTO_DEP + "\n\n" + PASSWORD_CONFIG + "\n\n" + HASH_SCRATCH_V1,
          example: EXL.r1Twice,
          previousStage: PREVL.r1Twice,
          explain: "One word, two different hashes, and both match: that is a salt at work.",
        },
        {
          goal: "Run this line on a page of your app. It hashes a one-letter word, a sixty-letter word and the made-up word ten times (five requests, two hashes each), and answers what it noticed about the hashes. Paste what it copies.",
          command: HASH_SIZES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "endpoint_found", equals: true, message: "Your app has no /api/scratch/hash, or it answers an error for a word. Is HashScratchController.java in place and the app restarted?" },
            { path: "all_the_same_length", equals: true, message: "Hashes of different words have different lengths. A BCrypt hash is always the same length." },
            { path: "length_is_sixty", equals: true, message: "A BCrypt hash is 60 characters long. Is the encoder a BCryptPasswordEncoder?" },
            { path: "ten_hashes_of_one_word_all_different", equals: true, message: "Some hashes of the same word are equal. Each encode call must make a new salt: use encoder.encode(word) every time." },
            { path: "long_word_not_inside", equals: true, message: "The long word can be read inside its hash. A hash must not contain the word." },
          ],
          hint: "Look at which check failed. A size that changes with the word, or is not the size a BCrypt hash has, points at the encoder that PasswordConfig builds. Hashes of one word that repeat point at HashScratchController: does every hash come from its own call to encode?",
          solution: POM_CRYPTO_DEP + "\n\n" + PASSWORD_CONFIG + "\n\n" + HASH_SCRATCH_V1,
          example: EXL.r1Sizes,
          previousStage: PREVL.r1Sizes,
          explain: "A hash does not grow with the word, and it is never the same twice: so it hides how long the password was, and two people with the same password do not get the same hash.",
        },
      ],
    },
    ...lesson1Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student added the controller and PasswordConfig, but never the dependency. When she runs the app, the terminal panel (and the Problems panel) show  package org.springframework.security.crypto.password does not exist  and  cannot find symbol … class PasswordEncoder.",
          "Which file brings the package named in the first sentence?",
          mc(
            "What is wrong?",
            "The spring-security-crypto block is not in pom.xml (or not saved), or VS Code has not reloaded the project",
            ["MySQL is stopped", "The controller is too long"],
            "Add the block inside <dependencies>, save, answer Yes to the synchronize prompt (or run Java: Reload Projects), and restart.",
          ),
        ),
        mission(
          "Patient 2. A student typed the dependency by hand. When the project loads or the app starts, the terminal panel or the Problems panel says  'dependencies.dependency.version' for org.springframework.security:spring-security-crypt:jar is missing.",
          "Read the name after org.springframework.security: slowly, letter by letter.",
          mc(
            "What is wrong?",
            "The artifact is misspelled: it is spring-security-crypto, with an o at the end",
            ["The version number is missing from the course", "The group is wrong"],
            "Maven only knows the version for names it manages. A misspelled name has no version, so it says the version is missing.",
          ),
        ),
        mission(
          "Patient 3. A student has the library and the scratch controller but no PasswordConfig. The app does not start: the terminal says  APPLICATION FAILED TO START  and  required a bean of type 'org.springframework.security.crypto.password.PasswordEncoder' that could not be found.",
          "Who is supposed to make the PasswordEncoder that the controller asks for?",
          mc(
            "What is missing?",
            "PasswordConfig.java with its @Bean method: nothing makes a PasswordEncoder for the controller to receive",
            ["A fourth restart", "A table called password"],
            "The library only holds the recipe. Your own PasswordConfig chooses it and hands it out.",
          ),
        ),
        mission(
          "Patient 4. A student pasted a hash into the staff table and it was cut short: the last characters were missing. Her scratch check (Part 2) says the row is found but the word never matches, and the terminal prints a warning that the stored text does not look like BCrypt.",
          "How long is a BCrypt hash, and how long was the text she pasted? The statement that repairs the owner row is in the hint of the step called \"The first manager\".",
          mc(
            "What is wrong?",
            "The pasted hash is not the whole 60 characters, so no word can ever match it: print a fresh hash and put all of it in the owner row with the UPDATE statement",
            ["The word is too short", "BCrypt expired"],
            "A hash is a whole: one missing character and it is not a hash any more. Check hash_length in the SELECT. Running the INSERT again fails with Duplicate entry 'owner': the row is already there, so repair it with the UPDATE statement from the hint of the step called \"The first manager\".",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When Spring cannot find something I use, I first check …'.",
          "Patient 3 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own hashing experiment",
      intro: "Make it your own. Do at least one idea; if you have time, do more. Use made-up words only.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) hash a word of 70 characters and then 80 and see what the scratch address answers (write what you notice); (2) hash an empty word with  ?word=  and write what the answer looks like. Look at first_matches and again_matches: the app hashes an empty word without complaint, yet the encoder then says it matches nothing, not even itself (both false). Write why you think a login should refuse a blank word before it ever asks the encoder; (3) write in notes.md two reasons a canteen would not want to store passwords itself, in your own words; (4) open the library's reading page (see the reading list) and write what the number 10 in $2a$10$ is called and what a bigger number would do to the time of one hash.",
          hint: "Idea 1 only needs the address bar. Idea 4 is a reading: the answer is in the first paragraphs.",
        },
        paste(
          "Paste what you tried: what you did, and what you saw.",
          "Start with the idea you picked and what you changed, then what you saw when you tried it: the address bar, the console answer or the terminal is where you saw it. Never paste a hash.",
          "Paste what you tried and what you saw",
        ),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-hash",
    title: "⚔️ Boss battle: The Plain Password",
    intro: "The Plain Password sits in a table where anyone can read it. Hash it out of there.",
    boss: { name: "the Plain Password", emoji: "🔑" },
    questions: [
      bq("What should the staff table hold for each person's password?", "A hash made from it, never the password", ["The password itself", "The password in capital letters"], "Whoever reads the table must learn nothing they can sign in with."),
      bq("Can a hash be turned back into the word?", "No: the recipe only works forwards", ["Yes, with the right key", "Yes, by running it backwards"], "There is no key, so there is nothing to unlock."),
      bq("The same word is hashed twice with BCrypt. The two hashes are:", "Different, and both match the word", ["Equal", "Different, and only the first matches"], "A fresh salt goes into each hash."),
      bq("Where does BCrypt keep the salt?", "Inside the hash itself", ["In a second table", "In the browser"], "That is how matches can find it again."),
      bq("How long is a BCrypt hash that your app makes?", "60 characters, whatever the word", ["As long as the word", "8 characters"], "It is why the column is VARCHAR(100) and not VARCHAR(10)."),
      bq("What does the start of the hash, $2a$10$, tell you?", "The recipe (2a) and how much work it does (10)", ["The first letters of the word", "The date it was made"], "It is not part of the secret."),
      bq("What does encoder.matches(word, hash) do?", "Runs the recipe on the word with the salt found in the hash, and compares", ["Decodes the hash and compares it to the word", "Sends the word to MySQL"], "It never decodes anything."),
      bq("Does adding spring-security-crypto to pom.xml put a lock on your addresses?", "No: it only adds the hashing recipes", ["Yes, every address", "Yes, only the POSTs"], "Observed on a real build: every answer stayed the same."),
      bq("Which class hands the PasswordEncoder to the rest of the app?", "PasswordConfig, with its @Bean method", ["The staff table", "api.js"], "A class gets it by listing it in its constructor."),
      bq("Why is username the PRIMARY KEY of staff?", "So the table can never hold two accounts with the same name", ["So the password is hidden", "So the table is faster than snacks"], "A duplicate is refused by MySQL itself."),
      bq("Which word is fine to put in a web address like ?word=…?", "A made-up practice word", ["Your real password", "Your email password"], "A web address is saved in histories and logs. Real passwords never go in one."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these in notes.md. You will paste them into the turn-in box at the end of this Day, together with the exit ticket of Lesson 2.",
    steps: [
      "In your own words: what is a hash, and why does the staff table hold one and not the password?",
      "What did you see when you hashed the same word twice, and what does that tell you about a salt?",
      "How does the app tell, later, that a typed word is the right one, if it never keeps the word?",
      "What does the staff table hold, and what could someone who copied it NOT find out?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Your staff table now holds a manager whose password nobody can read, not even you. The next lesson builds the sign-in itself: its first version has one mistake and its second version has another, and you will find both.",
  },
};
