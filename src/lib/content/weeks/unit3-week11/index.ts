import type { DayPlan, LessonPlan, Week } from "../../types";
import { lesson1 } from "./lesson1";
import { lesson2 } from "./lesson2";
import { lesson3 } from "./lesson3";
import { lesson4 } from "./lesson4";
import { lesson5 } from "./lesson5";
import { lesson6 } from "./lesson6";
import { lesson7 } from "./lesson7";
import { lesson8 } from "./lesson8";
import { lesson9 } from "./lesson9";
import { lesson10 } from "./lesson10";

// Week 11 is ten lessons in five Days: Day k = Lesson 2k-1 + Lesson 2k (the class day is six hours, a lesson about three). One file per lesson
// (+ lessonN-part2.ts for its Part 2). The Java, SQL, page and handoff-file code is in login-snippets.ts (every stage of the build is a constant, written to a real
// Spring Boot 4.1.1 + MySQL 8.0 build by script); the console lines of Lessons 1 to 5 are in login-commands.ts and what a real app answered to each is in
// captured-login.ts; Lessons 6 to 10 keep theirs in handoff-commands.ts and captured-handoff.ts.
// A lesson in the SECOND half of a Day (an even number) gives its real-lab, error-clinic and make-your-own the suffix -2, because activity ids key the Day's
// turn-in boxes and may not repeat inside a Day. A lesson is a DayPlan's content without its `day`; `secondLesson` carries the second one.
const lesson = (d: LessonPlan, number: number): LessonPlan => ({
  number,
  focus: d.focus,
  warmupGame: d.warmupGame,
  warmup: d.warmup,
  videos: d.videos,
  activities: d.activities,
  game: d.game,
  practice: d.practice,
});

/** Day k holds Lesson 2k-1 and Lesson 2k; `firstNumber` is 2k-1. The numbers reach the timeline's titles. */
const dayOf = (day: string, firstNumber: number, focus: string, first: LessonPlan, second?: LessonPlan): DayPlan => ({
  ...lesson(first, firstNumber),
  day,
  focus,
  ...(second ? { secondLesson: lesson(second, firstNumber + 1) } : {}),
});

const week11Days: DayPlan[] = [
  dayOf(
    "Day 1",
    1,
    "Lesson 1 shows why a password is never stored and hashes a word twice; Lesson 2 builds the sign-in in three versions (two with a mistake, then the right one) and finds the cookie in the browser",
    lesson1,
    lesson2,
  ),
  dayOf(
    "Day 2",
    3,
    "Lesson 3 puts one wall in front of the staff addresses and refuses in the shape every error has; Lesson 4 decides who may write, and keeps customers able to order",
    lesson3,
    lesson4,
  ),
  dayOf(
    "Day 3",
    5,
    "Lesson 5 tells a cashier from a manager (401 and 403), adds the staff accounts and hands in your own cashier refused by your own wall; Lesson 6 lets a signed-in person change their own word and audits that no word or hash leaks",
    lesson5,
    lesson6,
  ),
  dayOf(
    "Day 4",
    7,
    "Lesson 7 packs the whole site into one jar, finds your database password inside it and moves the database settings out; Lesson 8 builds a database someone else can make from one setup file and puts the folder together",
    lesson7,
    lesson8,
  ),
  dayOf(
    "Day 5",
    9,
    "Lesson 9 follows only your own README in a fresh folder, then breaks the copy to read what the terminal says; Lesson 10 audits the whole of Unit 3 and hands in the copy that runs from the jar",
    lesson9,
    lesson10,
  ),
];

export const unit3Week11: Week = {
  slug: "unit3-week11",
  unit: "Unit 3 · REST APIs with Spring Boot",
  title: "Week 11 — Logins, and one program you can hand to someone",
  summary:
    "Until now every address of your canteen app answered anybody. This week has ten lessons, two for each Day. Lessons 1 to 5 give the staff a sign-in. In Lesson 1 you add a library that only hashes, hash one made-up word twice, and see two different hashes that both match; you make the staff table and put in a first manager whose password nobody can read. In Lesson 2 you build the sign-in in three versions: the first tells a stranger which usernames exist, the second hands out the hash, and the third is the right one. You also find the session cookie in your browser. In Lesson 3 one interceptor guards the staff addresses and refuses with a 401 in the same five keys as every other error. In Lesson 4 the rule table decides which writes need a sign-in, and a customer can still order. In Lesson 5 a cashier and a manager are told apart (401 and 403), staff accounts can be made, listed and removed, a page hides what a cashier cannot do, and the console proves the app is the wall. Lessons 6 to 10 then finish the sign-in and make the canteen something you can hand to someone. In Lesson 6 a signed-in person changes their own word (the rules on the new word are really checked, the old word must be right, and the session gets a timeout), and searches show that no word is printed, no whole account is answered and no hash is named in a page; Part 2 adds a Change password page. In Lesson 7 you build the whole site into one jar, run it with java -jar, find that the pages and your MySQL password are inside it, and move the database lines out into a file beside it. In Lesson 8 one setup.sql builds every table in an empty schema with a starter manager whose published word you change at the first sign-in; Part 2 puts the jar, a settings template, setup.sql and a README into one folder. In Lesson 9 you follow only your own README in a fresh folder, on a fresh schema and another port beside the class copy, fix it where it failed, then break the copy on purpose to read what the terminal says. In Lesson 10 you audit the whole of Unit 3 by search and by request, and hand in the copy that runs from the jar under your own cashier account. Each lesson has two parts: In Lessons 1 to 6 Part 1 is Java and SQL and Part 2 is a page or a file; in Lessons 7 to 10 both parts are hands-on work with the jar, the settings, the folder you hand over and the audit. By the end a stranger can read the menu and order, only staff can change anything, and a person who was never in the class could run your canteen from a folder.",
  objectives: [
    "Say why a password is never stored, and what a hash is: a long text made from a word by a recipe that only works forwards",
    "Add spring-security-crypto, make one BCrypt PasswordEncoder as a bean, hash the same word twice, and explain why the two hashes differ but both match",
    "Make a staff table whose password_hash column holds only hashes, and read what a hash says about itself (the recipe, the work, the salt) and what it cannot say",
    "Build a login with a repository, a LoginController (login, me, logout) and a session, and answer an unknown username and a wrong password with the same sentence",
    "Keep the hash inside the app: one record for the whole row, another for what may leave it, and a console line that checks the shape of an answer",
    "Find the session cookie in the browser's tools, name its flags (HttpOnly, Secure, expiry), and say what a restart does to a session",
    "Write one interceptor registered by a WebMvcConfigurer that throws the 401 and lets the Week 10 advice class answer it in the five keys",
    "Read the address the way the router reads it (getServletPath), and show that a ;x=1 or a %73 does not get past the wall",
    "Write a rule table (who may do what) in one place: reads and orders for anyone, writes for staff (and a write nobody named needs a sign-in too), and prove it by asking as a stranger",
    "Tell 401 (who are you?) from 403 (not you, not this), add a manager-only rule, and make, list and remove accounts without any hash ever leaving the app",
    "Have a page send a signed-out person to the sign-in and bring them back, show who is signed in, hide what a cashier cannot do, and prove from the console that the page is not the wall",
    "Change a password with PUT /api/me/password: the rules on the record are asked for with @Valid, a wrong old word is refused with a 403, and the new hash is saved (Lesson 6)",
    "Set a session timeout, and audit by search that no word is printed, no whole account is answered and no hash is named in a page (Lesson 6)",
    "Build the whole site into one jar with mvnw.cmd clean package, run it with java -jar, and find the pages and your database password inside it (Lesson 7)",
    "Move the database lines out of the jar into an application.properties beside it, and start the jar from the folder that holds that file (Lesson 7)",
    "Write one setup.sql that builds every table in an empty schema with a few starter rows and one manager, and change the starter word at the first sign-in (Lesson 8)",
    "Put a handoff folder together (the jar, a settings template with placeholders, setup.sql and README.txt) that has its own port and its own cookie name (Lesson 8)",
    "Rehearse your own README in a fresh folder, on a fresh schema and another port, and fix it where it failed you (Lesson 9)",
    "Read the first useful line the terminal prints when a handoff breaks: the port is taken, the database settings are wrong, the jar or the settings file is missing (Lesson 9)",
    "Audit the whole of Unit 3 by search and by request, and hand in the copy that runs from the jar, signed in under your own cashier account, refused by the role rule (Lesson 10)",
  ],
  video: {
    title: "Password hashing, sessions and cookies, 401 and 403: short videos for Lessons 1, 2 and 5",
    playlistUrl: "https://www.youtube.com/results?search_query=password+hashing+salt+explained",
    watchNotes: [
      "No single playlist covers hashing, sessions and cookies, and 401 versus 403 for this build, so the videos come from several channels, each picked for one idea. They are short. Most login videos on the internet teach Spring Security's filter chain, a login page it makes for you, JWT tokens and a database of users made by JPA: your app uses none of those. This week you write the sign-in yourself, in about a hundred lines you can read, and only the hashing comes from a library. These notes say what to skip, so read them before Lesson 1.",
      "Where a lesson has a video, its practice says which minutes to watch and where to stop. Lessons 1, 2 and 5 have a short video. Lessons 3 and 4 have none, because the wall is code you write and no short video matches it, and Lessons 6 to 10 have none, because no short video matched this build of a password change, a jar, a setup file, a README or an audit. Two lessons make one Day: do the first lesson completely, then the second.",
      "Every lesson has two parts, each with its own checkpoint. In Lessons 1 to 6, Part 1 follows the video (where there is one) and builds Java and SQL, and Part 2 builds a page or a file in the same project. In Lessons 7 to 10 the two parts are two stages of one job: the jar and then its settings, the setup file and then the handoff folder, the rehearsal and then the error clinic, the audit and then the hand-in. Part 2 always comes after Part 1's checkpoint. Do Part 1 completely before Part 2.",
      "Videos use MD5, SHA-256, Postman, JWT in local storage, Spring Security's SecurityFilterChain, @EnableWebSecurity and database users made by JPA. You use BCrypt, the browser's console, a session cookie, a wall you write yourself and a table you make in SQLTools. Skip anything that is about those other things.",
      "One video says that the same word always gives the same hash. That is true of plain hashing and is NOT true of yours: BCrypt mixes in a salt, and you will see two different hashes of one word in Lesson 1.",
      "The words for your own practice are made up on purpose, and a few are printed in the lessons (practice-only-1 for the first manager, cashier-practice-1 for a practice cashier). A real password is never typed into a note, a message, a console line or a web address, and never printed in a lesson. Every account made with a printed word is removed again or has its word changed: your first manager's word is changed in Lesson 6, and the starter account of the copy you hand over, whose word is printed in its README, is changed in Lesson 8, is set back to the printed word when Lesson 9 builds the database again from nothing, and is changed once more there.",
      "Lessons 7 to 10 are about a program that leaves your computer: the jar, the settings file, setup.sql and README.txt. Their commands are for Windows (mvnw.cmd, dir, findstr, find, tar, java -jar) and are typed in a terminal; plain dir commands also work in VS Code's terminal, but  dir /b  and the findstr, find and tar lines need cmd, not VS Code's PowerShell. The folder a command is started from changes what it finds, so open the terminal in the folder the lesson names. The practice words are made up, and your own MySQL password is never written in a note, a README, a message or a screenshot.",
      "After EVERY change to a .java file, restart the app: stop it (the red square, or Ctrl+C in its terminal), then start it the way you did before (Run above main, or the terminal command from Lesson 7, never the jar, which does not see your edits). A change to a page file (.html or .js) needs only Ctrl+Shift+R. Changes to SQL in SQLTools need no restart at all. A restart signs everybody out, because sessions live in the app's memory: sign in again.",
      "Never paste application.properties anywhere. When you must show the file, show the line with a placeholder. Close its tab before a screenshot.",
      "If Run ever shows 'Build failed, do you want to continue?' with the buttons Continue, Always Continue and Fix..., never click Continue or Always Continue: both start the app with the broken code. Click Fix... or close the message, fix every red error in the Problems panel (Ctrl+Shift+M), and run again.",
    ],
    days: week11Days,
  },
  reading: [
    {
      label: "Spring Security reference — Password Storage",
      url: "https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html",
      note: "Lessons 1 and 2: why a password is stored as a hash, what a salt is, and why a slow recipe like BCrypt is chosen. Read the first sections: you use only the PasswordEncoder, not the rest of Spring Security.",
    },
    {
      label: "Spring Security API docs — BCryptPasswordEncoder",
      url: "https://docs.spring.io/spring-security/reference/api/java/org/springframework/security/crypto/bcrypt/BCryptPasswordEncoder.html",
      note: "Lesson 1: the class you made in PasswordConfig. Read its description: you use two of its methods, encode and matches; it also has upgradeEncoding, which you do not use.",
    },
    {
      label: "MDN — Using HTTP cookies",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies",
      note: "Lesson 2: what a cookie is and how the browser sends it back. The first sections are enough.",
    },
    {
      label: "MDN — Set-Cookie header",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie",
      note: "Lesson 2: the flags you found in the browser's tools: HttpOnly, Secure and the expiry. Look up HttpOnly.",
    },
    {
      label: "MDN — Request: credentials property",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials",
      note: "Lessons 3 to 5: why your checkpoint lines send omit (no cookie) to ask what a stranger gets, and what the default does for a request to the same address.",
    },
    {
      label: "Spring Framework reference — Interceptors",
      url: "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config/interceptors.html",
      note: "Lesson 3: how a HandlerInterceptor is registered with a WebMvcConfigurer. A short page.",
    },
    {
      label: "Spring API docs — HandlerInterceptor",
      url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html",
      note: "Lesson 3: preHandle and what true and false mean. The class description is enough.",
    },
    {
      label: "MDN — 401 Unauthorized",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401",
      note: "Lessons 3 to 5: the status your wall answers to a stranger. It says that unauthorized really means unauthenticated.",
    },
    {
      label: "MDN — 403 Forbidden",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403",
      note: "Lesson 5: the status your wall answers to a signed-in person who may not do this.",
    },
    {
      label: "Spring Framework reference — Java Bean Validation",
      url: "https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html",
      note: "Lesson 6: the rules you wrote on PasswordChange are Bean Validation rules, as in Week 10. Read the first sections: what a constraint is and who asks for it.",
    },
    {
      label: "Spring Boot reference — Application Properties (appendix)",
      url: "https://docs.spring.io/spring-boot/appendix/application-properties/index.html",
      note: "Lessons 6 to 8: a very long list. Use the search of your browser (Ctrl+F) for server.servlet.session.timeout, server.port and server.servlet.session.cookie.name, the three settings you set.",
    },
    {
      label: "Apache Maven — Introduction to the Build Lifecycle",
      url: "https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html",
      note: "Lesson 7: what clean and package do, in that order, when you run mvnw.cmd clean package. Read the part about phases.",
    },
    {
      label: "Spring Boot Maven Plugin — Packaging Executable Archives",
      url: "https://docs.spring.io/spring-boot/maven-plugin/packaging.html",
      note: "Lesson 7: how the jar is built, and why target also holds a file ending in .original. The first section is enough.",
    },
    {
      label: "Spring Boot — The Executable Jar Format",
      url: "https://docs.spring.io/spring-boot/specification/executable-jar/index.html",
      note: "Lesson 7: the layout you opened as a zip (META-INF, BOOT-INF/classes, BOOT-INF/lib) and the launcher named in the manifest. Look at the picture of the layout.",
    },
    {
      label: "Spring Boot reference — Externalized Configuration",
      url: "https://docs.spring.io/spring-boot/reference/features/external-config.html",
      note: "Lessons 7 to 9: where the app looks for application.properties, so that a file beside the jar can supply what the jar no longer holds. Read the part about application property files.",
    },
    {
      label: "Java documentation — the java command",
      url: "https://docs.oracle.com/en/java/javase/17/docs/specs/man/java.html",
      note: "Lessons 7 and 9: the -jar option you type to run the jar. A long page: look for -jar in the synopsis.",
    },
  ],
  activity: {
    title: "A canteen that asks who you are",
    goal: "Your canteen-web project has a staff table of hashes, a sign-in with a session, one wall that guards the staff addresses and the writes, two roles that get 401 or 403 in the shape every error has, pages that send you to sign in and hide what a cashier cannot do, and a folder someone else can run. Every address, status and sentence from last week still answers exactly the same for a signed-in manager.",
    steps: [
      "Lesson 1: the crypto library, PasswordConfig, a scratch controller that hashes a word twice, the staff table and the first manager. Part 2: the shape of a hash and a check of a word against a row.",
      "Lesson 2: StaffRepository, SignedIn and LoginController in three versions (the first tells strangers which names exist, the second hands out the hash, the third is the right one). Part 2: login.html, the cookie in the browser's tools, a restart.",
      "Lesson 3: one interceptor and WebConfig, built twice (the first wall locks the sign-in out too), and the trap of the raw address. Part 2: api.js and the pages send you to sign in and bring you back.",
      "Lesson 4: the rule table, built twice (the first rule locks customers out). Part 2: the bar on every staff page, and the earlier checkpoints run signed in.",
      "Lesson 5: three words in the wall (anyone, signed in, manager), the staff accounts, your own cashier, an audit and a hand-in. Part 2: pages that hide what a cashier cannot do, and accounts.html.",
      "Lesson 6: the change-password address with rules that are really checked, a session timeout, and an audit by search that no word or hash leaks. Part 2: the Change password page and the bar that links to it.",
      "Lesson 7: one jar run with java -jar, and the pages and your password found inside it. Part 2: the database lines move out into a file beside the jar.",
      "Lesson 8: setup.sql builds every table in an empty schema, and the starter word is changed at the first sign-in. Part 2: the handoff folder with a settings template and a first README.",
      "Lesson 9: the rehearsal, following only your README in a fresh folder on another port. Part 2: an error clinic of handoffs, reading what the terminal says when something is wrong.",
      "Lesson 10: an audit of the whole of Unit 3 and the hand-in of the copy that runs from the jar.",
    ],
    twist:
      "The accounts, the practice words you replace, the cashier that carries your name and the things you find in the audit are yours. A cashier named after you is refused by your own wall in Lesson 5, and in Lesson 10 the copy that you hand over runs from a jar, signed in under a name you chose, with a 401 and a 403 that your own code made.",
    deliverables: [
      "Screenshots of your own cashier refused by your own wall, and of the handed-over copy running from the jar (never of application.properties)",
      "Your app's JSON answers, pasted into the checkpoints",
      "The self-checks, the audits and the exit tickets",
    ],
  },
  selfCheck: [
    {
      question: "Why does the staff table hold a hash and not the password?",
      answer:
        "Everybody who can read the table (a backup, a copy, another program) could sign in as anybody. A hash is made from the word by a recipe that works only forwards, so the table holds something that can check a typed word later and cannot give the word back.",
    },
    {
      question: "The same word is hashed twice with BCrypt. What do you get, and why does matches still work?",
      answer:
        "Two different 60-character hashes. BCrypt mixes a random salt into each and keeps the salt inside the hash, so matches reads the salt out of the stored hash, hashes the typed word with it, and compares. Neither hash contains the word.",
    },
    {
      question: "What can someone who copies the staff table learn, and what can they not?",
      answer:
        "They can read the usernames and roles. They cannot read the passwords, tell how long a password was (every hash is the same length) or tell whether two people chose the same one (the salts differ).",
    },
    {
      question: "What were the two mistakes of the first logins, and how do you find each?",
      answer:
        "The first version answered a different sentence for an unknown username and for a wrong password, so a stranger learns which usernames exist. The second used one sentence but answered the whole StaffAccount, hash included. A console line that sends both bad sign-ins finds the first, and a line that reports the keys of a good answer finds the second.",
    },
    {
      question: "What does the session remember, what is the cookie, and what does a restart do?",
      answer:
        "The session remembers only the username (the role is read from the table each time). The cookie, JSESSIONID, is a random code that points to it: HttpOnly, so a script cannot read it, and a session cookie: it has no expiry date, so the browser usually forgets it when it closes. The app keeps sessions in its memory, so a restart forgets them all and everybody signs in again.",
    },
    {
      question: "What did the first wall guard, and why was that wrong?",
      answer:
        "Every address under /api/, so a stranger could not read the menu and nobody could reach the sign-in. A wall must say which addresses it guards: here everything under /api/staff/ and /api/summary, then (Lesson 4) the writes.",
    },
    {
      question: "Why does the wall read request.getServletPath() and not getRequestURI()?",
      answer:
        "The raw address can be spelled in ways Spring's router still understands (a ;x=1 in the middle, a %73 for an s), so a wall that compares the raw text lets them through: all three variants answered 200 to a stranger. getServletPath() is the cleaned address the router itself uses, and all of them answered 401.",
    },
    {
      question: "Why does the wall throw a ResponseStatusException instead of writing the answer?",
      answer:
        "The advice class of Week 10 already turns any ResponseStatusException into the five keys (timestamp, status, error, message, path). A refusal written by hand, such as response.sendError, is answered by the server's own page for a browser, and the one shape of every error is lost.",
    },
    {
      question: "Why did the first rule table lock the customers out, and how does the finished one keep them in?",
      answer:
        "The first rule said every POST, PUT and DELETE needs a sign-in, and an order is a POST. The finished one asks for /api/orders/ with a slash, which is the address of one existing order, so PUT and DELETE are staff work and POST /api/orders stays open to everybody. The last line of the table refuses by default: a read nobody named is open, and any other method nobody named needs a sign-in, so a write address you forgot to name is closed, not open.",
    },
    {
      question: "A stranger sends PUT /api/snacks/90 with an empty body. Which number comes back, and why not 400 or 404?",
      answer:
        "401. The wall answers before the controller's rules and before any lookup, so a stranger learns nothing about your data. Only a signed-in manager reaches validation (400) and then the lookups (404, 409).",
    },
    {
      question: "What is the difference between 401 and 403 in your app?",
      answer:
        "401 Sign in first: the wall does not know who you are. 403 Only a manager can do this: you are signed in, and your role is not enough. Both come out of the same advice class in the same five keys, and the role is compared in one line of the wall.",
    },
    {
      question: "A page hides the Add button from cashiers. Is the app safe?",
      answer:
        "No. A hidden button hides a button: anybody can send the request from the console. Only the wall in the app refuses it, with a 403, and the checkpoint proves it from the cashier's own console.",
    },
    {
      question: "Why can a manager not remove the account they are signed in with, and why does the password rule allow only plain keyboard characters?",
      answer:
        "A manager who removed their own account could lock everybody out of the accounts address (the app answers 409 You can't remove the account you are signed in with). BCrypt hashes at most 72 bytes, and an accented letter is more than one byte, so a long accented password passed a length rule and then made BCrypt throw a 500; the rule now allows 8 to 72 printable ASCII characters.",
    },
    {
      question: "A person changes their own word. In what order do the refusals come, and why is a wrong old word a 403 and not a 401?",
      answer:
        "A signed-out request is refused first by the wall (401 Sign in first). Then the rules on the record are asked for with @Valid, so a bad new word is a 400 before the old word is looked at. Last the method itself compares the old word and refuses a wrong one with 403 Old password is wrong. It is not a 401 because api.js sends every 401 to the sign-in page, and the person is signed in.",
    },
    {
      question: "What does a session timeout count, and why is a short test value never left in the file?",
      answer:
        "The time a session goes without any request: every request restarts the clock. A one-minute test value left in application.properties would sign every cashier out whenever they pause for a minute.",
    },
    {
      question: "What is inside the jar that you built, and why must you not hand it to someone as it is?",
      answer:
        "The classes, the libraries, the page files and application.properties, which still holds your MySQL address, user and password in plain text. Anyone who opens the jar as a zip can read them. A page file you change later is not served by a running jar either: the pages are copied in when the jar is built.",
    },
    {
      question: "Where do the database settings live after Lesson 7, and how does the jar find them?",
      answer:
        "In an application.properties outside the jar, holding only the database lines: beside pom.xml in the project for the class app, and beside the jar in any other folder the jar is run from. The jar keeps the other settings. Spring Boot reads an application.properties from the folder the command is started from, so the jar must be started from the folder that holds the file; started from another folder it says it cannot configure a DataSource.",
    },
    {
      question: "What does setup.sql do when it is run a second time, and what does a person do about it?",
      answer:
        "CREATE DATABASE IF NOT EXISTS does not fail, but the first CREATE TABLE does, because the table already exists. A second run on a database that already has the tables needs the database to be dropped first, or the file is run only on an empty schema.",
    },
    {
      question: "Why does the handoff copy have its own cookie name and port?",
      answer:
        "Cookies are kept per address and not per port, so two copies on one computer that both use JSESSIONID share one cookie name: signing in on one signs the other out. A line in the settings gives the handoff copy its own cookie name, and its own port lets it run beside the class copy.",
    },
    {
      question: "Why is the README rehearsed by following only the README, and what did the first README usually lack?",
      answer:
        "Only the README, a fresh folder and a fresh schema show what you know in your head and never wrote down. The first draft had no step that says where to open the terminal, so java -jar from another folder said it could not access the jar.",
    },
    {
      question: "An audit by search and an audit by request: what does each prove that the other does not?",
      answer:
        "A search proves what is written in the files (no print of a word, the wall reads the decoded address, no hash named in a page, no database setting inside src). A request proves what the running app answers to a stranger and to a manager. A search cannot see an answer built at run time, and a request cannot see a line that is never reached.",
    },
  ],
  status: "available",
};
