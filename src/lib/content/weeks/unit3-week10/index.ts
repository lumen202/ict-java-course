import type { DayPlan, LessonPlan, Week } from "../../types";
import { day1 } from "./day1";
import { day2 } from "./day2";
import { day3 } from "./day3";
import { day4 } from "./day4";
import { day5 } from "./day5";
import { lesson6 } from "./lesson6";
import { lesson7 } from "./lesson7";
import { lesson8 } from "./lesson8";
import { lesson9 } from "./lesson9";
import { lesson10 } from "./lesson10";

// Week 10 is ten lessons in five Days: Day k = Lesson 2k-1 + Lesson 2k (the class day is six hours,
// a lesson about three). The content files keep the names they were written under:
//   day1.ts (+ day1-part2.ts) = Lesson 1     day2.ts (+ day2-part2.ts) = Lesson 2
//   day3.ts (+ day3-part2.ts) = Lesson 3     day4.ts (+ day4-part2.ts) = Lesson 4
//   day5.ts (+ day5-part2.ts) = Lesson 5     (their `day` field is not used)
//   lesson6.ts … lesson10.ts (+ their -part2.ts) = Lessons 6 to 10: Bean Validation and one error shape (validation-snippets.ts,
//   validation-commands.ts and captured-validation.ts hold their Java, console lines and captured answers)
// A lesson in the SECOND half of a Day (an even number) gives its real-lab, error-clinic and make-your-own the suffix -2, because
// activity ids key the Day's turn-in boxes and may not repeat inside a Day.
// A lesson is a DayPlan's content without its `day`; `secondLesson` carries the second one.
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

const week10Days: DayPlan[] = [
  dayOf(
    "Day 1",
    1,
    "Lesson 1 takes a snack off the menu without erasing it; Lesson 2 gives every page one shared helper, api.js",
    day1,
    day2,
  ),
  dayOf(
    "Day 2",
    3,
    "Lesson 3 builds a staff list and a page on it; Lesson 4 moves the SQL into repositories without changing one answer",
    day3,
    day4,
  ),
  dayOf(
    "Day 3",
    5,
    "Lesson 5 audits the site for typed-in data and hands in a snack that went through it all; Lesson 6 puts the rules for a snack on its record with Bean Validation",
    day5,
    lesson6,
  ),
  dayOf(
    "Day 4",
    7,
    "Lesson 7 answers every refusal of a snack from one @RestControllerAdvice; Lesson 8 does the same for orders, the special price, sort, 404 and 409",
    lesson7,
    lesson8,
  ),
  dayOf(
    "Day 5",
    9,
    "Lesson 9 answers several bad fields at once and takes the rules out of the pages; Lesson 10 audits the whole site and hands in a snack that went through every refusal",
    lesson9,
    lesson10,
  ),
];

export const unit3Week10: Week = {
  slug: "unit3-week10",
  unit: "Unit 3 · REST APIs with Spring Boot",
  title: "Week 10 — A site that runs entirely on your API, and an API that says what is wrong",
  summary:
    "Last week ended on an honest problem: a snack that has ever been sold can't be removed without erasing its history. This week has ten lessons, two for each class day. Lessons 1 to 5 fix that one and three more: in Lesson 1 a snack gets an available flag, the menu hides a retired snack in every address that builds it, and old orders still show it; in Lesson 2 every page that talks to your app stops copying the same ten lines and shares one file, api.js; in Lesson 3 staff get a list that shows everything and a page with a button on every row; in Lesson 4 the SQL moves out of the controller into three repositories, and every check you have passes before and after; in Lesson 5 you audit the whole site for facts typed in by hand and move the last ones into the ledger. Lessons 6 to 10 then replace the eleven checks your controller makes by hand: in Lesson 6 the rules for a snack move onto its record with Bean Validation, and you see that nothing checks them until @Valid asks; in Lesson 7 one @RestControllerAdvice turns Spring's refusal back into your sentence, in the shape every error has; in Lesson 8 orders, the special's price and sort get the same treatment, and 404 and 409 are built in the same class; in Lesson 9 a request with several bad fields gets every sentence in a fixed order, and the pages stop repeating the app's rules; in Lesson 10 you audit the project by search and run a gauntlet on a shop you have never seen. Each lesson has two parts: Part 1 is Java and SQL, and Part 2 is a page. By the end a browser asks your app, your app asks your ledger, nothing a page shows is typed into it, and every refusal comes from one place.",
  objectives: [
    "Add a column with ALTER TABLE … ADD COLUMN … BOOLEAN NOT NULL DEFAULT TRUE, and use a flag to hide a row from the menu without deleting it",
    "Put the same rule in every SELECT that builds the menu, and leave alone the ones that read history or look up one row by its number",
    "Refuse an order for a snack that is off the menu with a planned 409, before anything is written",
    "Write one shared helper, api.js, that resolves with data, resolves with null for a 204 by checking the status, and rejects with an Error carrying the app's own sentence",
    "Refactor pages onto the helper without changing what a person sees, and prove it with the same checks as before",
    "Build a staff page with a table, a button on every row and a form, that asks the app for the list again after every write",
    "Move SQL from a controller into @Repository classes with constructor injection, one group at a time, and prove nothing changed",
    "Find data typed in by hand, move it into a table, and let an empty table be a 404 and not a hidden fallback",
    "Add spring-boot-starter-validation, put @NotBlank, @Size, @Min and @Max with your own sentences on a record, and show that nothing checks them until a method asks with @Valid",
    "Write one @RestControllerAdvice that answers a failed rule with the five keys every error has (timestamp, status, error, message, path), so no page changes",
    "Tell a failed request body (MethodArgumentNotValidException) from a failed request parameter (HandlerMethodValidationException), and handle each",
    "Build 404 and 409 in the same class, and say why they stay decisions of the controller while the rules move to the records",
    "Answer a request with several bad fields with every sentence, sorted, so the same request always gets the same answer",
    "Take every copy of the app's rules out of the pages, and audit a project by search to show no hand-written check is left",
  ],
  video: {
    title: "Soft delete, fetch, the DOM, a JdbcClient repository, Bean Validation and advice classes: short videos from several channels",
    playlistUrl: "https://www.youtube.com/results?search_query=spring+boot+bean+validation+restcontrolleradvice",
    watchNotes: [
      "No single playlist covers a soft delete, a shared fetch helper, a table built with the DOM, a repository with JdbcClient, Bean Validation and an advice class, so this week's videos come from several channels, each picked for one idea. They use different tools than you. These notes say what to do differently, so read them before Lesson 1. Eight of the ten lessons have a video; Lessons 5 and 10 have none. Most are short, and some are only a few minutes of a longer video: the weight of each lesson is in the lab. Two lessons make one class day: do the first lesson completely, then the second.",
      "Each lesson's practice says which minutes to watch and where to stop. Several videos show something a beginner could copy by mistake: those places are named too.",
      "Every lesson has two parts. Part 1 follows the video and builds Java and SQL. Part 2 comes after Part 1's checkpoint and builds a page with its own checkpoint, in the same project. Do Part 1 completely before Part 2.",
      "Videos use Postman, Gradle, IntelliJ, Lombok, JPA with @Entity and JpaRepository, axios, React, and async/await in many places. You use the browser console, Maven, VS Code, JdbcClient with plain SQL, and .then chains. Skip anything that adds an @Entity or extends JpaRepository.",
      "Videos use named parameters like :id. You use question marks and .param(…) in the order of the marks, exactly as in Week 8. Both work; one style at a time.",
      "One video says 'is deleted' where you say 'available': the opposite way round. In your table TRUE means the snack is ON the menu.",
      "One video calls res.json() on every answer, and says 'res.okay' once (the property is spelled ok). Your app answers a DELETE with a 204 and nothing in it: reading JSON from nothing is an error. Lesson 2 builds the helper that handles it.",
      "Never run an UPDATE or a DELETE without checking its WHERE first. This week's practice runs on a snack of your own, never on rows you want to keep.",
      "Never paste application.properties anywhere. When you must show the file, show the line with a placeholder. Close its tab before a screenshot.",
      "Lessons 6 to 9 use videos about Bean Validation and advice classes. They put the rules on a DTO class, a JPA entity or a book, and they test with Postman. You put the rules on records you already have, and you test in the browser's console. One video says to put @Validated on the controller class so that parameters are checked: on this Spring Boot version that makes a bad value a 500, and Lesson 8 shows you the difference. Do what your own run shows.",
      "Videos answer a validation error with a ProblemDetail or a map of fields. Your pages read one shape, with the keys timestamp, status, error, message and path, and every lesson keeps it.",
      "After EVERY change to a .java file, restart the app: the red square to stop, then Run above main. A change to a page file (.html or .js) needs only Ctrl+Shift+R. Changes to SQL in SQLTools need no restart at all.",
      "If Run ever shows 'Build failed, do you want to continue?' with the buttons Continue, Always Continue and Fix..., never click Continue or Always Continue: both start the app with the broken code. Click Fix... or close the message, fix every red error in the Problems panel (Ctrl+Shift+M), and run again.",
    ],
    days: week10Days,
  },
  reading: [
    {
      label: "MySQL reference — ALTER TABLE Statement",
      url: "https://dev.mysql.com/doc/refman/8.0/en/alter-table.html",
      note: "Lesson 1: the syntax for ADD COLUMN. A very long page: read the first syntax block and look for ADD COLUMN.",
    },
    {
      label: "MySQL reference — Numeric Data Type Syntax",
      url: "https://dev.mysql.com/doc/refman/8.0/en/numeric-type-syntax.html",
      note: "Lesson 1: search the page for BOOLEAN. It says BOOL and BOOLEAN are synonyms for TINYINT(1), which is why SELECT shows 1 and 0.",
    },
    {
      label: "MDN — Response: ok property",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/ok",
      note: "Lesson 2: what ok is true for (status 200 to 299), the check api.js makes for every answer that has a body.",
    },
    {
      label: "MDN — Response: status property",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/status",
      note: "Lesson 2: the number api.js compares with 204 before it reads any JSON.",
    },
    {
      label: "MDN — Error",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error",
      note: "Lesson 2: the first part: what new Error(message) makes, and where the message ends up (error.message).",
    },
    {
      label: "MDN — Promise.prototype.catch()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/catch",
      note: "Lessons 2 to 5: what runs when something in a .then chain throws or is rejected, and why every page ends its chain with one.",
    },
    {
      label: "MDN — The script element",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script",
      note: "Lesson 2: the src attribute. Scripts run in the order of their tags: api.js goes first.",
    },
    {
      label: "MDN — Document: createElement() method",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement",
      note: "Lesson 3: creating the table's rows and buttons from JavaScript. The first paragraph and the first example.",
    },
    {
      label: "MDN — 204 No Content",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/204",
      note: "Lessons 2 to 5: a success with no body, which is why api.js decides by status before reading JSON.",
    },
    {
      label: "MDN — Using the Fetch API",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch",
      note: "Lessons 2 to 5: 'Checking that the fetch was successful' (response.ok), 'Setting the method', 'Setting a body'.",
    },
    {
      label: "Spring Framework reference — Data access with JDBC (JdbcClient)",
      url: "https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html",
      note: "Lesson 4: the contents list has a section on JdbcClient. Read its first example: the same .sql(…).param(…).query(…) you have used since Week 8.",
    },
    {
      label: "Spring API docs — @Repository",
      url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/stereotype/Repository.html",
      note: "Lesson 4: the class description: what the annotation marks, and that classpath scanning finds it.",
    },
    {
      label: "Spring Framework reference — Classpath scanning and managed components",
      url: "https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html",
      note: "Lesson 4: the part about stereotype annotations: @Repository is one of them. A long page: read the first section.",
    },
    {
      label: "Spring Framework reference — Dependency injection",
      url: "https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html",
      note: "Lesson 4: 'Constructor-based dependency injection': the container passes in what a class lists in its constructor.",
    },
    {
      label: "Spring Boot reference — Validation",
      url: "https://docs.spring.io/spring-boot/reference/io/validation.html",
      note: "Lesson 6: the validation starter: what it adds to a project. A short page.",
    },
    {
      label: "Spring Framework reference — Java Bean Validation",
      url: "https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html",
      note: "Lesson 6: how Spring uses the Jakarta annotations. Read the first sections: the overview and the annotation example.",
    },
    {
      label: "Jakarta Bean Validation — constraints package (@NotBlank, @Size, @Min, @Max, @Pattern)",
      url: "https://jakarta.ee/specifications/bean-validation/3.0/apidocs/jakarta/validation/constraints/package-summary",
      note: "Lessons 6 to 10: the list of rules and what each one checks. Look up @NotBlank, @Size, @Min, @Max and @Pattern.",
    },
    {
      label: "Hibernate Validator reference",
      url: "https://docs.hibernate.org/validator/9.0/reference/en-US/html_single/",
      note: "Lessons 6 and 9: the engine behind the annotations, and the default sentences it uses when you write no message. A very long page: read the first chapter.",
    },
    {
      label: "Spring Framework reference — Controller Advice",
      url: "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html",
      note: "Lesson 7: what @ControllerAdvice and @RestControllerAdvice do. A short page.",
    },
    {
      label: "Spring Framework reference — Exceptions (@ExceptionHandler)",
      url: "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html",
      note: "Lessons 7 and 8: how a method says which exception it handles. Read the first examples.",
    },
    {
      label: "Spring Framework reference — Validation of controller method arguments",
      url: "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html",
      note: "Lesson 8: why a rule on a request parameter throws HandlerMethodValidationException, and what @Validated changes.",
    },
    {
      label: "Spring API docs — MethodArgumentNotValidException",
      url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/bind/MethodArgumentNotValidException.html",
      note: "Lessons 7 and 9: the exception a failed @Valid on a request body throws, and its getBindingResult().",
    },
    {
      label: "Spring API docs — HandlerMethodValidationException",
      url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/method/annotation/HandlerMethodValidationException.html",
      note: "Lessons 8 and 9: the exception a failed rule on a request parameter throws, and getAllErrors().",
    },
    {
      label: "Spring API docs — ResponseStatusException",
      url: "https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/server/ResponseStatusException.html",
      note: "Lesson 8: getReason() is the sentence you pass in; getMessage() adds the status.",
    },
  ],
  activity: {
    title: "A site that runs entirely on your API",
    goal: "Your canteen-web project takes a snack off its menu without erasing it, its pages share one helper, a staff page runs the whole ledger, the SQL lives in repositories, nothing a page shows is typed into it, its rules live on records, and every refusal comes from one class in one shape. Every address, status and key from last week still works, and every sentence a page read before still reads the same.",
    steps: [
      "Lesson 1: the available column, the menu filter built twice (the first version misses paths), GET and PUT /api/snacks/{id}/available, and a 409 for an order on a retired snack. Part 2: a button on edit-snack.html.",
      "Lesson 2: api.js, built twice (the first version fails on a 204 and hides a 404), and two pages refactored onto it. Part 2: the orders board, the add page and the order form.",
      "Lesson 3: GET /api/staff/snacks and a StaffSnack record, so nothing else changes. Part 2: staff.html, a table with a button on every row.",
      "Lesson 4: three repositories, moved one group at a time with the same checks before and after, and a gauntlet on a shop you have never seen. Part 2: a summary line and a Refresh button on the staff page.",
      "Lesson 5: an audit for typed-in facts, a canteen_info table behind GET /api/info, the home page's hours through api.js, and the hand-in.",
      "Lesson 6: spring-boot-starter-validation, the rules on the Snack record, built twice (the rules do nothing without @Valid), and Spring's own 400. Part 2: what a person sees on the add and staff pages.",
      "Lesson 7: one @RestControllerAdvice, built twice (a plain sentence breaks every page; the five keys do not), and updateSnack validated too. Part 2: the pages show your sentence and hold none of the rules.",
      "Lesson 8: orders, the special's price and sort on rules, two exceptions for two kinds of input, and 404 and 409 built in the same class. Part 2: the orders board and the special page.",
      "Lesson 9: a request with several bad fields answers every sentence in a fixed order. Part 2: the pages stop repeating the app's rules.",
      "Lesson 10: an audit by search, a gauntlet on a bakery's loaf, the whole-site check and the hand-in.",
    ],
    twist:
      "Two snacks named after you go through the week on pages you built. The first (Lesson 5) is added from the staff page, ordered, taken off the menu (the menu loses it, a new order is refused by your own Java, and the old order stays on the board) and put back. The second (Lesson 10) is also refused a bad edit and a bad order in the app\'s own words. The numbers in them are ones only you chose.",
    deliverables: [
      "Two screenshots of the staff page showing your snacks' rows and, if you can, the console's answers next to them (never of application.properties)",
      "Your app's JSON answers, pasted into the checkpoints",
      "The self-check, the audit and the exit tickets",
    ],
  },
  selfCheck: [
    {
      question: "What is a soft delete, and why is it the answer to a snack that has been sold?",
      answer:
        "The row stays in the table and a column (available) says whether it counts today. A hard delete would need its sales removed first, which erases history; a soft delete hides the snack from the menu and leaves every old order, sale and ledger line readable.",
    },
    {
      question: "The first version of the filter changed one SELECT. What did it miss, and how many SELECTs build the menu?",
      answer:
        "Every other path that reads snacks for the public: ?name, ?sort=price, ?sort=name, ?maxPrice and /api/find still showed the retired snack, because each has its own SELECT. Six SELECTs build the menu (plus the two that find today's special); the JOINs for orders and sales, and the lookup by number, are left alone on purpose.",
    },
    {
      question: "Why is an order for a retired snack a 409 and not a 404, and where in placeOrder does the check sit?",
      answer:
        "The snack exists, so 404 ('no such thing') would be false; 409 says the request conflicts with the snack's state. The check sits before the INSERT, so no sale is ever written for a retired snack.",
    },
    {
      question: "What are the two mistakes of the first api.js, and what does the finished one do about each?",
      answer:
        "It read JSON from every answer, so a 204 (no body) failed with a SyntaxError although the delete had worked; and it handed a 404's error body back as if it were data, so a page wrote 'Saved: undefined'. The finished helper returns null for a 204 by checking the status first, and throws an Error with the app's message for any answer that isn't ok.",
    },
    {
      question: "Why does every page that writes call the list function again afterwards?",
      answer:
        "A page shows what it last fetched. After a write that list is out of date, so the page asks the app again and draws the truth; it can't get out of step with the ledger, and a second tab that didn't ask gets the app's own sentence when it tries something stale.",
    },
    {
      question: "Why is the staff list at /api/staff/snacks with its own record StaffSnack?",
      answer:
        "/api/snacks/staff would be taken by /api/snacks/{id}, which reads the word staff as a snack number (a 400 about the id, observed). And adding a field to Snack would change every answer that returns a Snack; a second record changes only the new endpoint.",
    },
    {
      question: "What does a repository hold and what does the controller keep, and how do you prove a split changed nothing?",
      answer:
        "A repository holds the SQL and the JdbcClient and returns facts (a list, an Optional, a count). The controller keeps the addresses, the checks and every status. You prove nothing changed by running the same checks before and after, and you prove the controller holds no SQL by searching the project for jdbc.sql.",
    },
    {
      question: "What happens at startup if a repository has no @Repository, and why must update() or delete() return exactly the count it got?",
      answer:
        "The app does not start: the controller's constructor required a bean of that type that could not be found. A repository that returns the wrong count (for example always 1) lets the controller answer 204 for a snack that never existed.",
    },
    {
      question: "Why is an empty canteen_info a 404, and why is .orElse(new CanteenInfo(…)) the wrong fix?",
      answer:
        "An empty table means there is no such thing, which is a 404 with a sentence, like a missing snack. A typed-in fallback would answer 200 with hours nobody stored: the hard-coded data is back, hiding behind the table, and nobody would ever learn the table was empty.",
    },
    {
      question: "Why does a rule written on a record with @NotBlank do nothing by itself, and what makes Spring check it?",
      answer:
        "An annotation is only a label. Nothing checks it until a method asks with @Valid in front of @RequestBody. Without it a blank name was accepted (201), and a missing name was stored as NULL.",
    },
    {
      question: "What did the first advice class do to the pages, and what does the finished one answer?",
      answer:
        "The first answered the sentence as plain text, and every page wrote Sorry: Unexpected token … is not valid JSON because api.js reads JSON. The finished one answers an object with timestamp, status, error, message and path, the five keys every error of the app has, so no page changes.",
    },
    {
      question: "A failed rule on a request body and a failed rule on a request parameter throw different exceptions. Which, and what happened with @Validated?",
      answer:
        "A body throws MethodArgumentNotValidException; a parameter throws HandlerMethodValidationException, and each needs a handler. @Validated on the controller class, which a video says to add, made a bad sort a 500 (ConstraintViolationException) on this Spring Boot version, so it stays off.",
    },
    {
      question: "Why are 404 and 409 still decided in the controller when 400 is decided by the records?",
      answer:
        "A rule on a record says what a value must look like. Whether snack 99999 exists or whether a snack is used depends on what is in the table, so the method that asks the table must decide; the advice only builds the answer.",
    },
    {
      question: "Why does the answer to a request with several bad fields list every sentence, sorted, and why take the rules out of the pages?",
      answer:
        "Taking the first failed field gave a different sentence from one identical request to the next, because Spring does not fix the order. Sorting and joining makes the answer a fact. A page that repeats a rule is a second copy that can drift, and a person who is stopped by the page never reads the app's sentence.",
    },
  ],
  status: "available",
};
