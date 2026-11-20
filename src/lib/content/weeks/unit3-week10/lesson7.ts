// unit3-week10 · Lesson 7 — One @RestControllerAdvice: the same sentence, in the same shape, from one place
//
// Lesson 6 ended with Spring's own 400 ("Validation failed for object='snack'. Error count: 1"), which no page can show a person.
// Lesson 7 adds ApiErrors, one @RestControllerAdvice class, built twice: the first version (V7A) answers the sentence as plain text;
// the second (V7B) answers the five keys every error of the app has. Then updateSnack gets the same treatment (V7C: rules on its record,
// hand-written checks deleted, no @Valid; V7: @Valid), and the commented-out checks in addSnack are deleted. Stages are named in
// validation-snippets.ts. Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (2026-11-18):
//  - V7A: a blank name answers 400 with the plain text  name must not be blank  (the console line prints the text, not an object);
//    add-snack.html then writes  Sorry: Unexpected token 'a', "name must n"... is not valid JSON  (api.js reads every answer as JSON);
//  - V7B: the body is {timestamp,status,error,message,path} with message "name must not be blank", timestamp in the same
//    2026-11-18T06:16:56.367Z form as Spring's own; the terminal prints no WARN line (the advice handled the exception);
//    every snack sentence of the hand-written app is answered again, add and update, with the same status and keys;
//  - V7C: with rules on SnackChange and no @Valid on updateSnack a change to price 0 answers 200 and the table holds 0; a blank name
//    is saved too; a 51-character name answers 500 "PreparedStatementCallback; SQL [UPDATE snacks SET name = ?, price = ? WHERE
//    snack_id = ?]; Data truncation: Data too long for column 'name' at row 1";
//  - V7: all of it refused with the old sentences, and a refused change leaves the snack alone; a bad body for a snack that does not
//    exist (PUT /api/snacks/99999) is 400 before it is 404 (the rules run first, as the hand-written ones did);
//  - clinic: @NotBlank without message = answers "must not be blank"; the class without @RestControllerAdvice changes nothing (the answer
//    stays Spring's "Validation failed for object='snack'. Error count: 1"); a record field named detail instead of message gives the
//    keys timestamp,status,error,detail,path and the add page writes  Sorry:  and nothing after it.
//  - the page files contain none of the sentences (a search for "must not be blank" in the static folder finds nothing).
// Video (transcript read with yt-dlp 2026-11-18): Simple Programming, "Spring Boot - ControllerAdvice, RestControllerAdvice,
// ResponseBody" (yIr5iNIXJjo, 5:24): watch 0:00 to 1:25 and 2:27 to 4:34.

import type { DayPlan } from "../../types";
import { lesson7Part2 } from "./lesson7-part2";
import { EXV, PREVV } from "./captured-validation";
import { ADD_PAGE_BLANK_NAME, ADD_SENTENCES, BLANK_NAME_TRY, UPDATE_SENTENCES, UPDATE_ZERO_TRY } from "./validation-commands";
import { NEW_RECORD_FILE } from "../unit3-week8/commands";
import { mc, mission, paste, bq } from "./helpers";
import {
  ADD_SNACK_CHECKS_COMMENTED,
  ADVICE_V7A,
  ADVICE_V7B,
  CONTROLLER_V7,
  SNACK_CHANGE_OLD,
  SNACK_CHANGE_V7,
  UPDATE_SIG_NEW_LINE,
  UPDATE_SNACK_CHECKS,
} from "./validation-snippets";

export const lesson7: DayPlan = {
  day: "Day 4",
  focus: "One @RestControllerAdvice: Spring's refusal comes out with your sentence, in the same shape every error has",
  warmupGame: {
    kind: "quest",
    id: "warmup-what-pages-read",
    title: "🔎 Warm-up: what does a page read from an error?",
    intro: "Spring refuses a bad snack. The page has to show something. Find out what it reads.",
    missions: [
      mission(
        "Open api.js. Find the lines that run when an answer is not ok. Write which part of the answer the helper puts into the Error it throws.",
        "Look for  throw new Error( … ).  It is one property of the answer.",
        mc(
          "Which part of an error answer does api.js hand to the page?",
          "data.message: the one key every page's  Sorry:  line is built from",
          ["The whole body, as it arrives", "The status number only"],
          "A page writes  Sorry: ${error.message}.  If the answer has no message, the page has nothing to write.",
        ),
      ),
      mission(
        "Open localhost:8080/menu.html, press F12 → Console and run  fetch(\"/api/snacks/99999\").then(r => r.json()).then(j => Object.keys(j).join(\",\"))  and write the keys. Then run the same with /api/orders/99999 and compare. (Typing the address in the address bar shows something else: the browser asks for a web page, and Spring answers with its own error page in HTML, with no keys. A page of yours asks for JSON, as fetch does.)",
        "Five keys, the same in both: timestamp, status, error, message and path.",
        mc(
          "What do the errors your app already makes have in common?",
          "The same five keys: timestamp, status, error, message and path",
          ["Only a status", "Nothing: each is different"],
          "Spring builds those five keys for every error it answers. Your own answer must have them too, or pages stop working.",
        ),
      ),
      mission(
        "Lesson 6 left Spring's own 400 with a sentence no person can use. You need code that catches that one kind of failure and writes the answer yourself. Should that code go in addSnack?",
        "Think about updateSnack, placeOrder and every method that will validate its input.",
        mc(
          "Where should one piece of code that turns a refusal into an answer live?",
          "In one class that sees every controller's exceptions, so it is written once",
          ["Inside each method that can be refused", "In every page"],
          "That class is a  @RestControllerAdvice.  The name says what it does: advice about all REST controllers.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Spring Boot - ControllerAdvice, RestControllerAdvice, ResponseBody (Simple Programming)",
      youtubeId: "yIr5iNIXJjo",
      length: "5:24",
      practice: {
        intro:
          "Watch 0:00 to 1:25 (why exception handling moves out of the controller into one class) and 2:27 to 4:34 (what @ResponseBody does, and that @RestControllerAdvice is @ControllerAdvice plus it). Skip 1:26 to 2:26, where he tests with Postman, and everything after 4:34 (interview questions). He is quick, and his English is not easy to follow: pause and read your own code against it. His handler answers a plain String. Yours will first answer a plain String as well, and you will see why a page cannot use that.",
        steps: [
          "Write in notes.md: he says the handler used to live inside the controller. What is the drawback he names, and what does the advice class do about it?",
          "Write: what is the difference between @ControllerAdvice and @RestControllerAdvice, in his words?",
        ],
        note: "His handler answers the sentence as text. Your pages read JSON with a message key. The lab shows what happens when they meet.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: one advice class",
      intro:
        "You will write the class twice: the first version answers a plain sentence, and you will see what that does to a page; the second answers the five keys. Then updateSnack gets the same treatment and the old checks go. Restart after every change to a .java file. The test snacks are numbered 20000 and above and every console line removes its own.",
      missions: [
        mission(
          NEW_RECORD_FILE("ApiErrors") +
            "\n\n" +
            ADVICE_V7A +
            "\n\nRead it: @RestControllerAdvice marks a class that answers for every controller. @ExceptionHandler says which exception this method catches: the one Spring throws when @Valid fails. getFieldErrors().get(0) is the first failed field, and getDefaultMessage() is the text you wrote in message =. Restart. Open localhost:8080/menu.html, press F12 → Console and run:\n\n" +
            BLANK_NAME_TRY +
            "\n\nWrite the status and the answer. Then look at the terminal: is there a WARN line this time?",
          "It answers 400 and the answer is the text  name must not be blank  and not an object. There is no WARN line: your class handled the exception, so Spring has nothing to warn about.",
          mc(
            "What happened to Spring's  Validation failed for object='snack'  message?",
            "Your handler caught the exception first and answered with the field's own sentence",
            ["It is still sent as well", "@Valid was removed"],
            "Once a handler answers, Spring's default answer is never built.",
          ),
        ),
        mission(
          "Now see it as a person would. Open localhost:8080/add-snack.html, press F12 → Console and run this line. It fills the form with a blank name (the browser's own check would stop a person, so the line sends the form the way a script can), reads the line under the form, and removes the snack if the app wrote it:\n\n" +
            ADD_PAGE_BLANK_NAME +
            "\n\nWrite message_on_page.",
          "It reads  Sorry: Unexpected token 'a', \"name must n\"... is not valid JSON.  api.js asks every answer for JSON, and your handler sent plain text.",
          mc(
            "Why does the page say  not valid JSON  ?",
            "api.js reads every answer as JSON, and the answer was plain text, not an object",
            ["The name was blank", "MySQL is stopped"],
            "The sentence is right and the shape is wrong. A page can only read the shape every error already has.",
          ),
        ),
        mission(
          "The second version. Replace the whole body of ApiErrors.java below your package line with this:\n\n" +
            ADVICE_V7B +
            "\n\nRead it: ApiError is a record with the five keys, in Spring's order. reply() builds one from a status, a sentence and the request, and returns it with that status. The timestamp is cut to milliseconds so it looks like Spring's. The handler now takes the request too (HttpServletRequest) because the answer carries the path. Restart and run the blank-name line from the first mission again. Write the answer.",
          "The answer is an object with the keys timestamp, status, error, message and path, and the message is  name must not be blank.",
          mc(
            "Why does the answer have exactly these five keys?",
            "Every page reads message from an answer shaped like Spring's own errors; the other four keep the shape the same everywhere",
            ["Spring refuses any other key", "JSON needs five keys"],
            "A new answer that keeps the shape works on every page that already works.",
          ),
        ),
        mission(
          "Check that all five sentences of addSnack are back. Run this line, which sends all five bad snacks (a blank name, 51 characters, price 0, price 1001 and snack_id 0) and removes any it made:\n\n" +
            ADD_SENTENCES +
            "\n\nWrite the five sentences. They should be exactly what your hand-written checks said before Lesson 6.",
          "name must not be blank, name must be at most 50 characters, price must be from 1 to 1000 (twice) and snack_id must be 1 or more.",
          mc(
            "Where does each sentence come from now?",
            "From the message = in the annotation on the field that failed",
            ["From the advice class", "From the page"],
            "The advice only passes the field's own sentence on. The rule and its sentence stay on the record.",
          ),
        ),
        mission(
          "Now updateSnack, and this time find the trap yourself. In SnackController.java replace the nested record with the annotated one, and add the imports for Max, Min, NotBlank and Size at the top:\n\n" +
            SNACK_CHANGE_OLD +
            "\n\nbecomes\n\n" +
            SNACK_CHANGE_V7 +
            "\n\nThen delete the three hand-written checks at the top of updateSnack (the name, the name length and the price). They are these lines:\n\n" +
            UPDATE_SNACK_CHECKS +
            "\nRestart, and run this line. It makes a snack, changes its price to 0, and prints the status, the answer and the price the table holds:\n\n" +
            UPDATE_ZERO_TRY +
            "\n\nWrite the result. Then say what is missing.",
          "It answers 200 and the table holds price 0: the rule is on the record and nothing asked for it. updateSnack needs @Valid, exactly as addSnack did.",
          mc(
            "The change to price 0 was saved. What is missing?",
            "@Valid in front of @RequestBody in updateSnack",
            ["@Min(value = 0)", "A restart of MySQL"],
            "The same trap as Lesson 6, in a different method. Each method that should check its body needs its own @Valid.",
          ),
        ),
        mission(
          "Add it. Change the first line of updateSnack to:\n\n" +
            UPDATE_SIG_NEW_LINE +
            "\n\nRestart and run the same line again. Write the result. Then delete the commented-out checks in addSnack (the ones Lesson 6 kept until the replacement was proven):\n\n" +
            ADD_SNACK_CHECKS_COMMENTED +
            "\nRestart one more time and run the Part 1 checkpoint.",
          "Now it answers 400 with  price must be from 1 to 1000  and the table keeps price 14. The checks in addSnack were already dead (Spring refuses first), so deleting them changes nothing.",
          mc(
            "Why is it safe to delete the commented-out checks now?",
            "The checkpoint proves the same sentences come back without them",
            ["Comments cause errors", "Spring needs less code"],
            "That is why they were kept until now: removed only once the replacement was proven.",
          ),
        ),
        mission(
          "Compare. After Part 1 your SnackController.java and ApiErrors.java should look like this (line 1 of each is your own package line; blank lines and the order of the imports do not matter). Snack.java is as in Lesson 6:\n\n" +
            "// ---- ApiErrors.java ----\n\n" +
            ADVICE_V7B +
            "\n\n// ---- SnackController.java ----\n\n" +
            CONTROLLER_V7,
          "Common differences: @RestControllerAdvice missing from the class (nothing changes); a record field named  detail  or  msg  instead of  message  (a page writes Sorry: and nothing); @Valid missing on one method.",
        ),
        paste(
          "Write Part 1 into notes.md: what the advice class does, what the first version did to the page and why, why the second version has five keys, and where each sentence comes from now.",
          "In your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-same-sentence",
      title: "🧪 Part 1 · Checkpoint: the same sentences, in the same shape",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). They send bad snacks and remove every one of them again. If a line leaves a snack behind, remove names that start with Check in SQLTools. Before Part 1 Spring's own answer says  Validation failed for object='snack'.  The update task also asks the way a browser's address bar does (header  Accept: text/html,…):  the old hand-written checks of updateSnack answer Spring's HTML error page to that, and your finished version answers JSON.",
      tasks: [
        {
          goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It sends five bad snacks to addSnack and reads the message of each answer. Paste what it copies.",
          command: ADD_SENTENCES,
          checks: [
            { is: "object", message: "This should be one small object starting with {." },
            { path: "keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the keys timestamp, status, error, message, path, in that order. (not an object means the answer was plain text.) Check the fields of ApiError, and that addSnack still has @Valid before @RequestBody from Lesson 6." },
            { path: "timestamp_looks_right", equals: true, message: "The timestamp should look like  2026-11-18T06:16:56.367Z.  Instant.now().truncatedTo(ChronoUnit.MILLIS).toString() makes that." },
            { path: "blank_name", equals: "name must not be blank", message: "A blank name should answer exactly  name must not be blank.  Check the message = on @NotBlank in Snack.java." },
            { path: "long_name", equals: "name must be at most 50 characters", message: "A name of 51 characters should answer exactly  name must be at most 50 characters." },
            { path: "price_low", equals: "price must be from 1 to 1000", message: "Price 0 should answer exactly  price must be from 1 to 1000." },
            { path: "price_high", equals: "price must be from 1 to 1000", message: "Price 1001 should answer exactly  price must be from 1 to 1000." },
            { path: "id_low", equals: "snack_id must be 1 or more", message: "snack_id 0 should answer exactly  snack_id must be 1 or more." },
            { path: "cleaned_up", equals: true, message: "The line couldn't remove its snacks. Remove names that start with Check in SQLTools." },
          ],
          hint: "If a message is  Validation failed … Error count: 1,  the advice is not catching the exception: check @RestControllerAdvice on the class and the exception's name in @ExceptionHandler.",
          solution: ADVICE_V7B,
          example: EXV.r7Add,
          previousStage: PREVV.r7Add,
          explain: "Spring refused, your class answered, and the sentence is the one you wrote on the field.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It makes a snack, sends three bad changes and one good change to updateSnack, checks the snack is left alone, and removes it. Paste what it copies.",
          command: UPDATE_SENTENCES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "update_blank_name", equals: "name must not be blank", message: "A blank name in a change should answer  name must not be blank.  Is @Valid on updateSnack and @NotBlank on SnackChange's name? (Status 200 means the change was not checked: @Valid on the method and the rules on the record are both needed.)" },
            { path: "update_long_name", equals: "name must be at most 50 characters", message: "A name of 51 characters in a change should answer  name must be at most 50 characters.  (status 500 means nothing refused it and MySQL did.)" },
            { path: "update_price_low", equals: "price must be from 1 to 1000", message: "A price of 0 in a change should answer  price must be from 1 to 1000." },
            { path: "update_price_high", equals: "price must be from 1 to 1000", message: "A price of 1001 in a change should answer  price must be from 1 to 1000." },
            { path: "update_to_a_browser_is_json", equals: true, message: "Asked the way a browser asks (Accept: text/html,…), a refused change should come back as JSON. An HTML error page means updateSnack's hand-written check is still the one refusing (thrown by hand, answered by Spring's fallback): put the rules on SnackChange, add @Valid, and delete the three checks." },
            { path: "snack_left_alone", equals: true, message: "A refused change altered the snack. Nothing should be written when a rule fails." },
            { path: "good_update_status", equals: 200, message: "A good change should still answer 200." },
            { path: "rules_before_lookup", equals: true, message: "A bad body for a snack that does not exist should be a 400 first (the rules run before the lookup)." },
            { path: "cleaned_up", equals: true, message: "The line couldn't remove its snack." },
          ],
          hint: "The shape is the same as addSnack. What is different is the method: it needs its own @Valid and its record needs the rules.",
          solution: SNACK_CHANGE_V7 + "\n\n" + UPDATE_SIG_NEW_LINE,
          example: EXV.r7Update,
          previousStage: PREVV.r7Update,
          explain: "A rule written once per record, and one class that turns every refusal into the same answer.",
        },
      ],
    },
    ...lesson7Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four answers",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student's advice class returns the sentence as a String. The browser's answer is the sentence in plain text, and the add page writes  Sorry: Unexpected token 'a', \"name must n\"... is not valid JSON.",
          "What does api.js ask of every answer?",
          mc(
            "What is wrong?",
            "The answer is plain text and api.js reads JSON: the handler must return an object with the five keys",
            ["The sentence is too short", "The page has a typo"],
            "You wrote this version yourself in the lab.",
          ),
        ),
        mission(
          "Patient 2. A student wrote  @NotBlank  on name and forgot  message =.  The app answers 400, and the answer says  must not be blank.",
          "Where does the sentence come from?",
          mc(
            "What is missing?",
            "message = \"name must not be blank\": without it Hibernate Validator uses its own short default, which does not name the field",
            ["A second @NotBlank", "A bigger @Size"],
            "The advice passes on whatever sentence the field has. A default sentence is short and names no field.",
          ),
        ),
        mission(
          "Patient 3. A student wrote the whole class and all of its methods, but the answer is still  Validation failed for object='snack'. Error count: 1.  She restarted twice.",
          "What turns a plain class into one Spring asks for answers?",
          mc(
            "What is wrong?",
            "The class has no @RestControllerAdvice on it, so Spring never asks it: nothing changed",
            ["The handler's method is private", "@Valid is missing"],
            "An annotation on the class is what registers it. You saw the same kind of silence in Lesson 6.",
          ),
        ),
        mission(
          "Patient 4. A student named the record's fourth field  detail  instead of  message.  The answer's keys are timestamp, status, error, detail and path, and the add page writes  Sorry:  and nothing after it.",
          "Which key does api.js read?",
          mc(
            "Why does the page write nothing after Sorry: ?",
            "api.js reads message, which the answer does not have, so the Error has no text",
            ["The sentence was empty", "The status was 500"],
            "The five keys are a contract between the app and every page.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a page shows nothing after Sorry:, I first check …'.",
          "Patient 4 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own advice",
      intro: "Make the advice class your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Keep every checkpoint passing. Ideas: (1) read the page of Spring's reference about @ControllerAdvice in the reading and write which exceptions a handler can take besides the one you used; (2) add one line to the handler that prints the sentence in the terminal with System.out.println and look at what it prints for a bad snack; remove it afterwards; (3) change the 400 for a failed rule to another status in one handler, run the checkpoint and read which tasks tell you, then put it back; (4) write in notes which of your pages would break if the answer had no path key and which would not.",
          hint: "Idea 3 is one number in one place: that is the point of having one class.",
        },
        paste(
          "Paste what you tried: what you changed, how you tested it, and what it did.",
          "How you tested it can be one sentence.",
          "Paste what you tried and what it did",
        ),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-one-place",
    title: "⚔️ Boss battle: The Scattered Answer",
    intro: "The Scattered Answer is an error built in a dozen places, each a little different. Gather it into one.",
    boss: { name: "the Scattered Answer", emoji: "🧩" },
    questions: [
      bq("What does @RestControllerAdvice mark?", "A class that answers for the exceptions of every controller", ["A page", "A table"], "One place for what is the same everywhere."),
      bq("What does @ExceptionHandler(MethodArgumentNotValidException.class) say?", "This method catches that exception, which Spring throws when @Valid fails", ["This method validates", "This method is a page"], "The exception type picks the method."),
      bq("Which part of the answer does every page write after Sorry: ?", "The message", ["The status", "The path"], "api.js hands data.message to the page."),
      bq("The advice returned a plain String. What does the page write?", "Sorry: Unexpected token … is not valid JSON", ["Sorry: name must not be blank", "Nothing"], "Observed in the lab: api.js reads JSON."),
      bq("Which keys must an answer have so every page keeps working?", "timestamp, status, error, message and path", ["only message", "message and detail"], "The same five Spring's own errors have."),
      bq("@NotBlank without message = answers:", "must not be blank, with no field name", ["name must not be blank", "Nothing"], "The sentence lives on the field."),
      bq("The class has no @RestControllerAdvice. What does the app answer?", "Spring's own  Validation failed for object='snack'", ["Your sentence", "A 500"], "Observed: nothing changed."),
      bq("A change to price 0 was saved with status 200. What is missing?", "@Valid on updateSnack", ["@Min(value = 0)", "A new table"], "A rule on a record does nothing until a method asks."),
      bq("A bad body for a snack that does not exist (PUT /api/snacks/99999) answers:", "400: the rules run before the lookup", ["404", "200"], "Observed in the checkpoint."),
      bq("Why were the hand-written checks in addSnack deleted only now?", "The checkpoint had to prove the same sentences come back first", ["They were slow", "Comments are not allowed"], "Removed only once the replacement is proven."),
      bq("When the advice handles an exception, what does the terminal print?", "No WARN line for it", ["A WARN line with the field", "An error and a stack trace"], "Observed: nothing, because Spring has nothing to warn about."),
    ],
  },
  practice: {
    intro: "Exit ticket: write your answers to these in notes.md. You will paste them into the turn-in box at the end of the day, together with the exit ticket of Lesson 8.",
    steps: [
      "In your own words: what does the advice class do, and why one class and not one handler per method?",
      "What did the first version of the class make the add page write, and why?",
      "Which five keys does every error answer have, and who reads which?",
      "What was missing when updateSnack saved a price of 0, and how did you notice?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Spring's refusal for a snack now comes out as your sentence in the usual shape. Orders, the special price and sort are next.",
  },
};
