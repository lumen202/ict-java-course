// unit3-week10 · Lesson 6 — Bean Validation: the rules go on the record, and nothing checks them until @Valid asks
//
// Week 10's final app checks its input by hand: eleven `throw new ResponseStatusException(HttpStatus.BAD_REQUEST, …)` in six
// methods (addSnack 4, updateSnack 3, placeOrder 1, updateOrder 1, updateSpecial 1, the sort in listSnacks 1). Lessons 6 to 10
// replace them with Bean Validation and ONE @RestControllerAdvice, without changing a status or a sentence a page reads.
// Lesson 6 starts with addSnack: the Snack record gets its rules (V6A, built first: addSnack's hand-written checks are commented
// out and nothing asks for the rules) and then @Valid (V6). Stages are named in validation-snippets.ts.
// Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (2026-11-18):
//  - V6A: a blank name, a missing name, price 0, price 1001 and snack_id 0 are all written (201; a missing name is stored as NULL and
//    comes back as "name":null); a 51-character name answers 500 (the Week 3 column is VARCHAR(50): "Data too long for column 'name'").
//  - V6: all six bad snacks answer 400 and nothing is written; the body is {timestamp,status,error,message,path} with the message
//    "Validation failed for object='snack'. Error count: 1" (Error count: 3 for three bad fields); the terminal prints one WARN line from
//    DefaultHandlerExceptionResolver whose end reads "default message [name must not be blank]"; 50 characters, price 1 and price 1000 pass.
//  - without the starter in pom.xml: Maven says "package jakarta.validation.constraints does not exist" and "cannot find symbol … class Min";
//    @NotBlank on the int price starts fine and answers 500 "HV000030: No validator could be found for constraint
//    'jakarta.validation.constraints.NotBlank' validating type 'java.lang.Integer'. Check configuration for 'price'".
//  - the starter brings hibernate-validator 9.1.3.Final and jakarta.validation-api 3.1.1.
// Video (transcript read with yt-dlp 2026-11-18): Graham Mansfield, "Validation in Spring Boot" (nXw-lRgTlGA, 6:49): watch 0:43 to 1:20
// (the dependency and the annotations) and 1:30 to 4:20 (annotations alone validate nothing; @Valid; the 400 says little).

import type { DayPlan } from "../../types";
import { lesson6Part2 } from "./lesson6-part2";
import { EXV, PREVV } from "./captured-validation";
import { BAD_SNACKS_REFUSED, BLANK_NAME_TRY, NO_NAME_TRY, SNACK_EDGES } from "./validation-commands";
import { mc, mission, paste, bq } from "./helpers";
import {
  ADD_SIG_NEW_LINE,
  ADD_SNACK_CHECKS,
  CONTROLLER_V6,
  POM_VALIDATION_DEP,
  SNACK_FILE_V6,
} from "./validation-snippets";

export const lesson6: DayPlan = {
  day: "Day 3",
  focus: "Bean Validation: the rules go on the record, and nothing checks them until @Valid asks for it",
  warmupGame: {
    kind: "quest",
    id: "warmup-eleven-checks",
    title: "🔎 Warm-up: where does the app check its input?",
    intro: "Your app already refuses bad input. Before you change how, find out where, and how many times.",
    missions: [
      mission(
        "Open SnackController.java in VS Code. Press Ctrl+Shift+F (search in all files), type  HttpStatus.BAD_REQUEST  and read the results. Write how many there are, and which methods they are in. (If you added a check in a make-your-own idea of an earlier week, you will see it too: the course's version has the eleven below.)",
        "Count the lines in the results. Each one is a check written by hand: if something is wrong, throw a 400 with a sentence.",
        mc(
          "How many hand-written 400 checks are in SnackController.java?",
          "Eleven: four in addSnack, three in updateSnack, one each in placeOrder, updateOrder and updateSpecial, and one for sort",
          ["Three: one per field of a snack", "None: Spring checks input by itself"],
          "Every check you wrote in Weeks 8 to 10 was one of these. Lessons 6 to 10 replace all eleven.",
        ),
      ),
      mission(
        "Look at addSnack and updateSnack side by side. Which of their checks are the same?",
        "Name, name length and price appear in both, with the same sentences.",
        mc(
          "What is the risk in writing the same rule in two methods?",
          "Someone changes the rule in one method and forgets the other, and the two refuse different things",
          ["Spring refuses two methods with the same code", "It makes the app slower"],
          "A rule about a snack should be written once and travel with the snack.",
        ),
      ),
      mission(
        "Where would a rule about what a snack looks like live, if it lived with the snack and not in each method?",
        "You already have a file whose only job is to say what a snack is: Snack.java.",
        mc(
          "Which file describes a snack?",
          "Snack.java, the record: a rule written on its fields would apply wherever a snack arrives",
          ["menu.js", "application.properties"],
          "That is the idea of Bean Validation: put the rule on the field, once, and ask Spring to check it.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Validation in Spring Boot (Graham Mansfield)",
      youtubeId: "nXw-lRgTlGA",
      length: "6:49",
      practice: {
        intro:
          "Watch 0:43 to 1:20 (the dependency you add to pom.xml, and the annotations that go on the fields) and 1:30 to 4:20 (the annotations alone do not validate anything; @Valid makes Spring do it; the answer then is a 400 that says little). Stop at 4:20. Skip the rest: from 4:22 he validates path variables and says to put @Validated on the class, and that does something different on your Spring Boot version (you will see what in Lesson 8). He uses a book DTO, a service and JPA: you have a Snack record and a controller.",
        steps: [
          "Write in notes.md: he says the annotations do nothing by themselves. What has to be added before Spring checks them?",
          "Write: what did the answer say at 4:02 to 4:20, and why does he call it not very helpful?",
        ],
        note: "He puts the rules on a DTO class. You put them on the Snack record, which Spring already reads the request body into. The next lessons make the answer say something useful.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab-2",
      inline: true,
      title: "🛠️ Part 1 · Real lab: the rules on the Snack record",
      intro:
        "You will add the validation starter, write the rules on the record, see them do nothing, then make Spring check them. Restart after every change to a .java file or to pom.xml. The test snacks are numbered 20001 and above, and every console line removes its own snack.",
      missions: [
        mission(
          "The starter. Open pom.xml. Inside  <dependencies>  add this block next to the others, save, then stop the app (red square) and run it again from above main. The first start after a change to pom.xml may take a little longer while Maven fetches new files:\n\n" +
            POM_VALIDATION_DEP +
            "\n\nThe app should start as before: nothing uses the new files yet. If VS Code asks whether to synchronize the Java classpath or configuration, click Yes (as in Week 8). If the annotations in Snack.java stay red afterwards, press Ctrl+Shift+P and run  Java: Reload Projects.",
          "If the Problems panel shows red errors after the change, the block is probably inside a different tag, or a closing tag is missing. It goes between  <dependencies>  and  </dependencies>. If the pom is right and saved but annotations are still red later, VS Code has not reloaded the project: answer Yes to its synchronize prompt, or run  Java: Reload Projects.",
          mc(
            "What does spring-boot-starter-validation give your project?",
            "The Jakarta validation annotations (@NotBlank, @Min, @Valid …) and Hibernate Validator, the engine that reads them",
            ["A second database", "A faster copy of Spring"],
            "A starter is a bundle of libraries. This one is the rules and the engine that checks them.",
          ),
        ),
        mission(
          "The rules. Open Snack.java. Keep your package line as line 1 and replace the rest of the file with this (the rules go on the three course fields; if you added a field of your own to Snack, keep it in the record and put no rule on it):\n\n" +
            SNACK_FILE_V6 +
            "\n\nRead the record slowly. @Min(value = 1, message = …) on snack_id means 1 or more. @NotBlank means not null, not empty, not just spaces. @Size(max = 50) is the length. @Min and @Max on price are the two ends of 1 to 1000. The text after message = is the sentence you want back; it is the same sentence your hand-written check used.",
          "A red @Min or @NotBlank means the import line is missing or the dependency is not in yet. Every annotation has an import at the top of the file.",
          mc(
            "Why is price given both @Min and @Max?",
            "One checks the lower end and one the upper end; together they say from 1 to 1000",
            ["Spring needs two annotations on every number", "@Max checks the name"],
            "The sentence is the same for both because it is the same rule: price must be from 1 to 1000.",
          ),
        ),
        mission(
          "Turn off the hand-written checks, but do not delete them yet. In SnackController.java, in addSnack, select the four  if  blocks that check snack_id, name, name length and price and press Ctrl+/ to comment them out. They are these lines:\n\n" +
            ADD_SNACK_CHECKS +
            "\nThey stay as comments until the new way is proven. Restart the app. Then open localhost:8080/menu.html, press F12 → Console and run this line. It sends a snack with a blank name, and removes it again if the app wrote it:\n\n" +
            BLANK_NAME_TRY +
            "\n\nWrite the status and the answer.",
          "It answers 201 and  {\"snack_id\":20001,\"name\":\"\",\"price\":10}: the app accepted a snack with no name. The rules are on the record, but nothing asked Spring to check them.",
          mc(
            "The record says @NotBlank and the app still saved a snack with a blank name. Why?",
            "An annotation is only a label: nothing checks it until the method asks for the check with @Valid",
            ["@NotBlank needs the app to be restarted twice", "The annotation has a typo"],
            "The video says it at about 2:06: putting the annotations in the class does not mean they will be validated.",
          ),
        ),
        mission(
          "A missing name is worse. Run this line (it removes its snack again too):\n\n" +
            NO_NAME_TRY +
            "\n\nWrite the answer.",
          "It answers 201 with  \"name\":null. A request with no name at all was accepted, and the name would have been stored as NULL (the line removed the snack again). If your addSnack trims the name (a Week 8 idea), a missing name is a 500 here instead: the same lesson, nothing checked it.",
          mc(
            "What does an app with no validation do with a request that has no name at all?",
            "It accepts it and stores NULL: nothing in the app says a snack needs a name",
            ["It answers 404", "It answers 500 every time"],
            "Bad data in the table is the real cost: every page and every query that reads the name has to cope with NULL.",
          ),
        ),
        mission(
          "Now ask for the check. In SnackController.java add  @Valid  in front of  @RequestBody  in addSnack, and the import  import jakarta.validation.Valid;  at the top (VS Code offers it when you hover the red @Valid). The line becomes:\n\n" +
            ADD_SIG_NEW_LINE +
            "\n\nRestart. Run the blank-name line from before again, then the no-name line. Write both answers.",
          "Both answer 400 now, and nothing is written. The message in both is  Validation failed for object='snack'. Error count: 1  and the keys are timestamp, status, error, message, path.",
          mc(
            "What does @Valid do?",
            "It tells Spring to check the request body against its rules before the method runs, and to answer 400 if one fails",
            ["It checks the rules after the method finishes", "It makes the record immutable"],
            "If a rule fails, the method is never called, so no INSERT is ever tried.",
          ),
        ),
        mission(
          "Read Spring's answer, then the terminal. The answer's message is  Validation failed for object='snack'. Error count: 1.  Does it say which field, or what is wrong? Then look in the terminal for a line that starts with a time and WARN: at its very end Spring prints the field and, in square brackets after  default message, your sentence. Write that last part.",
          "The end of the line reads  default message [name must not be blank]. Your sentence is inside Spring's WARN line in the terminal, but the page only gets the short message above.",
          mc(
            "Where is the sentence you wrote in  message = ?",
            "In the terminal's WARN line, but not in the answer the browser gets",
            ["In the browser's answer", "Nowhere: Spring ignores message ="],
            "That is the problem Lesson 7 solves: your page shows the answer, and the answer says almost nothing.",
          ),
        ),
        mission(
          "Compare. After Part 1 your Snack.java, your pom.xml block and your SnackController.java should look like this (line 1 of each Java file is your own package line; blank lines and the order of the imports do not matter). The four checks in addSnack are still there as comments:\n\n" +
            "// ---- Snack.java ----\n\n" +
            SNACK_FILE_V6 +
            "\n\n// ---- SnackController.java ----\n\n" +
            CONTROLLER_V6,
          "Common differences: @Valid on the wrong method or missing from addSnack; an import forgotten (a red annotation); a check uncommented again, which would never run anyway because Spring refuses first.",
        ),
        paste(
          "Write Part 1 into notes.md: what you added to pom.xml and why, the three things the annotations on Snack mean, what happened without @Valid (status and answer), what happened with it, and the one problem with Spring's answer.",
          "In your own words. The problem is in the answer's message.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-rules-on-record",
      title: "🧪 Part 1 · Checkpoint: bad snacks are refused",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). They send snacks and remove every one of them again, even when your app wrote it. If a line leaves a snack behind, remove it in SQLTools. Before Part 1 your app already refuses these, with the hand-written sentences you wrote in Weeks 8 and 9 (for example  name must not be blank ). The first two tasks check what must stay true whoever refuses (a 400, nothing written, the five keys, the edges), so they pass before and after, and they keep passing in every later lesson. The third task is the one that proves the rules MOVED onto the record: a search of Snack.java. One thing to expect: until Lesson 7, while Spring's own sentence (Validation failed …) answers a refusal, the add-snack checkpoints of Weeks 8 and 9 that read the exact sentence will see Spring's long one instead and say so. That is expected, and Lesson 7 brings the old sentences back.",
      tasks: [
        {
          goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It sends six bad snacks (a blank name, no name, a name of 51 characters, price 0, price 1001, snack_id 0), checks the menu for them, and removes any that got in. Paste what it copies.",
          command: BAD_SNACKS_REFUSED,
          checks: [
            { is: "object", message: "This should be one small object starting with {." },
            { path: "all_refused", equals: true, message: "Some bad snack was not refused with a 400. Is @Valid on addSnack's parameter, and do all three fields have their rules on Snack.java? (statuses lists what each one got.)" },
            { path: "none_written", equals: true, message: "A bad snack was written to the table. Without @Valid the rules do nothing, and without the rules @Valid has nothing to check: both are needed." },
            { path: "refusal_keys", equals: "timestamp,status,error,message,path", message: "A refusal should have the keys timestamp, status, error, message and path, as every error Spring makes does." },
            { path: "refusal_has_message", equals: true, message: "The refusal should have a message." },
            { path: "cleaned_up", equals: true, message: "The line couldn't remove its snacks. Remove them in SQLTools with the cleanup statement in your notes." },
          ],
          hint: "statuses is one status per bad snack, in order. They should all be 400. A 201 means the app wrote that snack; a 500 means it tried and MySQL refused.",
          solution: SNACK_FILE_V6 + "\n\n" + ADD_SIG_NEW_LINE,
          example: EXV.r6Refused,
          explain: "Six different mistakes, one answer: refused, and nothing written.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It tries the edges of your rules: 50 characters, price 1 and price 1000 must be accepted; 51 characters, price 1001 and price 0 must be refused. It removes what it adds. Paste what it copies.",
          command: SNACK_EDGES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "accepts_50_characters", equals: true, message: "A name of exactly 50 characters should be accepted: @Size(max = 50) allows 50." },
            { path: "accepts_price_1", equals: true, message: "Price 1 should be accepted: @Min(value = 1) allows 1." },
            { path: "accepts_price_1000", equals: true, message: "Price 1000 should be accepted: @Max(value = 1000) allows 1000." },
            { path: "refuses_51_characters", equals: true, message: "A name of 51 characters should be refused with a 400. Is @Valid in place and @Size(max = 50) on name?" },
            { path: "refuses_price_1001", equals: true, message: "Price 1001 should be refused with a 400. Is @Max(value = 1000) on price?" },
            { path: "refuses_price_0", equals: true, message: "Price 0 should be refused with a 400. Is @Min(value = 1) on price?" },
            { path: "cleaned_up", equals: true, message: "The line couldn't remove its snacks. Remove names that start with Check in SQLTools." },
          ],
          hint: "The edges are where a rule is most often off by one. @Size(max = 50) accepts 50; @Min(value = 1) accepts 1.",
          solution: SNACK_FILE_V6 + "\n\n" + ADD_SIG_NEW_LINE,
          example: EXV.r6Edges,
          explain: "A rule is the numbers at its edges: the checkpoint tried both sides of each.",
        },
        {
          goal: "Prove the rules are on the record. Search only the file Snack.java (Ctrl+Shift+F, put its name in 'files to include') for each of these, and count the results: @NotBlank, @Size( , @Min( and @Max( . Then search only the file SnackController.java for  @Valid @RequestBody Snack snack  (exactly so, with single spaces) and count its results too. Then paste ONE line of JSON with your five counts, in this form: {\"not_blank\":\"N\",\"size\":\"N\",\"min\":\"N\",\"max\":\"N\",\"add_valid\":\"N\"}. Replace each \"N\", quotes and all, with the number of results your search shows: for example  \"x\":\"N\"  becomes  \"x\":7  (a number has no quotes). A line that starts with // is a comment: a search counts it too, so open the results and leave comments out.",
          checks: [
            { is: "object", message: "This should be one JSON object with five numbers, like the form above." },
            { types: { not_blank: "number", size: "number", min: "number", max: "number", add_valid: "number" }, message: "Every N must be replaced with the number of results your search shows, written as a number without quotes." },
            { path: "not_blank", equals: 1, message: "The @NotBlank count of Snack.java does not match your file. Search again and open the results: which field is each result written on?" },
            { path: "size", equals: 1, message: "The @Size( count of Snack.java does not match your file. Search again and open the results: which field is each written on?" },
            { path: "min", equals: 2, message: "The @Min( count of Snack.java does not match your file. Search again and open the results: which fields carry it?" },
            { path: "max", equals: 1, message: "The @Max( count of Snack.java does not match your file. Search again and open the results: which fields carry it?" },
            { path: "add_valid", equals: 1, message: "The addSnack search does not match your file. Open the results: the annotation @Valid has to stand before @RequestBody in addSnack (the lab of this lesson), and a commented-out line does not count." },
          ],
          hint: "Search the one file, one term at a time, and read the number of results shown for it. Look at the field each annotation is written on.",
          solution: SNACK_FILE_V6 + "\n\n" + ADD_SIG_NEW_LINE,
          example: EXV.r6Search,
          previousStage: PREVV.r6Search,
          explain: "From outside, a refusal looks the same whoever makes it. In the file, the rules sit on the record: a search proves it, and stays true in every later lesson.",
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
          "Patient 1. A student put @NotBlank, @Size, @Min and @Max on the record, and the app still saves a snack with a blank name and price 0. She restarted three times.",
          "What does the record say, and what does the method say?",
          mc(
            "What is missing?",
            "@Valid in front of @RequestBody: without it nothing asks Spring to check the rules",
            ["A fourth restart", "@NotBlank on the controller"],
            "You saw it yourself in this lab: 201 with a blank name.",
          ),
        ),
        mission(
          "Patient 2. A student added the annotations and every annotation is red. The Maven build prints  package jakarta.validation.constraints does not exist  and  cannot find symbol … class Min.",
          "Which file brings the package named in the first sentence? (And if the pom is right: has VS Code reloaded the project?)",
          mc(
            "What is wrong?",
            "spring-boot-starter-validation is not in pom.xml (or not saved), or VS Code has not reloaded the project (answer Yes to its synchronize prompt, or run Java: Reload Projects): the annotations' package is not on the project",
            ["Snack.java is too long", "MySQL is stopped"],
            "Add the dependency block, save, and restart.",
          ),
        ),
        mission(
          "Patient 3. A student wrote  @NotBlank  on  int price.  The app starts. The first POST answers 500 with  HV000030: No validator could be found for constraint 'jakarta.validation.constraints.NotBlank' validating type 'java.lang.Integer'.",
          "What kind of value is @NotBlank for?",
          mc(
            "What is wrong?",
            "@NotBlank is for text; a number has no 'blank': use @Min and @Max for a number",
            ["The price column is wrong", "@Valid is in the wrong place"],
            "The error only appears when a request is checked, not when the app starts. HV000030 means a rule was put on a type it cannot check.",
          ),
        ),
        mission(
          "Patient 4. A student's table has a snack whose name is NULL. The add page can never have made it, because the add page always sends the name box's text, even an empty one (an empty name was stored as an empty text, and it would have shown  Added:  (snack N) at ₱10  with nothing after Added:). It came from a request with no name key at all, like the console line in the lab that answered 201 with  \"name\":null.",
          "What does an app with no validation do with a request that has no name?",
          mc(
            "Why was the snack accepted?",
            "Nothing refused a missing name: with @Valid and @NotBlank a missing name is refused with a 400 like a blank one",
            ["A snack does not need a name", "The page sent the name as NULL"],
            "You ran this exact request in the lab: 201 and  \"name\":null.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a rule seems to be ignored, I first check …'.",
          "Patient 1 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own rules",
      intro: "Make the rules your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Keep this lesson's checkpoint passing (the Week 8 and 9 add-snack checkpoints that read a sentence come back in Lesson 7). Ideas: (1) change the 50 to 40 in  @Size  and the sentence to match, restart, and see which checkpoint task tells you; then put it back; (2) open the Bean Validation constraint list in the reading and write in notes which annotation you would use for an email address and which for a date in the past; (3) search the whole project for every place that reads a snack's price and write which of them would be wrong if the price could be 0; (4) find out what  @NotBlank  does with a name of three spaces, and test it with a console line of your own.",
          hint: "Idea 1 changes two numbers and one sentence. Idea 4 is a POST with name \"   \" like the blank-name line.",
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
    id: "boss-labels",
    title: "⚔️ Boss battle: The Unchecked Label",
    intro: "The Unchecked Label is a rule that sits on a field and is never asked. Make Spring ask.",
    boss: { name: "the Unchecked Label", emoji: "🏷️" },
    questions: [
      bq("What does a validation annotation like @NotBlank do on its own?", "Nothing: it is a label that something has to ask for", ["It refuses bad input by itself", "It checks the table"], "The lab showed 201 with a blank name."),
      bq("What makes Spring check the rules on the request body?", "@Valid in front of @RequestBody", ["@Valid on the record", "@Rules on the method"], "On the parameter, not on the record."),
      bq("What happens to the method when a rule fails?", "It is never called: Spring answers 400 first, so no INSERT is tried", ["It runs, then Spring answers 400", "It runs twice"], "That is why nothing is written."),
      bq("Which exception does a failed @Valid on a request body throw?", "MethodArgumentNotValidException", ["SnackNotFoundException", "SQLException"], "It is the name in the terminal's WARN line."),
      bq("A name of exactly 50 characters with @Size(max = 50):", "Accepted", ["Refused", "Accepted only with @Min"], "max is inclusive: the checkpoint tried it."),
      bq("Which annotation checks that a text is not null, not empty and not only spaces?", "@NotBlank", ["@Size", "@Min"], "@Size counts characters; @NotBlank looks at what they are."),
      bq("A request with no name at all, with @NotBlank and @Valid:", "Refused with a 400, like a blank name", ["Accepted with NULL", "Answers 404"], "A missing name counts as blank."),
      bq("Where did the sentence from message = end up with Spring's own handling?", "In the terminal's WARN line, and not in the browser's answer", ["In the browser's answer", "In the table"], "That is the problem the next lesson solves."),
      bq("@NotBlank on an int field gives:", "500 with HV000030: a rule on a type it cannot check", ["400", "201"], "A number has no blank. Use @Min and @Max."),
      bq("Which keys does Spring's 400 have for a failed rule?", "timestamp, status, error, message and path", ["only message", "only status"], "Every error answer of your app has these five."),
      bq("Why were the four hand-written checks commented out and not deleted?", "To keep them until the new way is proven; Lesson 7 deletes them", ["Because comments run faster", "Spring needs them"], "Removed only once the replacement is proven."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of the day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what is Bean Validation, and what did you put where?",
      "What did your app do with a blank name before @Valid, and after? Give the status each time.",
      "What does the message of Spring's own 400 say, and why is that a problem for a page that shows it?",
      "What are the edges of your three rules (name length, price, snack number)?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Spring now refuses a bad snack and writes nothing. What it says when it refuses is the next lesson.",
  },
};
