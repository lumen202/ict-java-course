// unit3-week10 · Lesson 10 (no video) — The audit: nothing is checked by hand any more, a gauntlet on a shop you have never seen, the hand-in
//
// Nothing new is added to the app. Part 1 audits the project by search (the hand-written checks are gone; what is left is the 404s and 409s
// that depend on the table) and runs a gauntlet on a bakery's loaf (a scratch PracticeController with three rules, six requests, predictions
// first). Part 2 is the whole-site check, the self-audit and the hand-in (a snack named after the student goes through a refused bad edit, a
// refused bad order, an order, a take-off and a put-back). Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (2026-11-18), on the V9
// app with the pages of Lesson 9:
//  - searches in the final controller: HttpStatus.BAD_REQUEST 0 (ApiErrors.java has 2), isBlank 0, ".length() >" 0, "< 1" 0, "> 20" 0,
//    "> 1000" 0, "@Valid " 5 (addSnack, updateSnack, placeOrder, updateOrder, updateSpecial), "@Pattern" 1, ResponseStatusException( 15 = NOT_FOUND 12
//    + CONFLICT 3;
//  - the gauntlet (PracticeController, record Loaf(@NotBlank kind, @Min(1) @Max(12) slices, @Size(max = 20) note)):
//    1 {"kind":"rye","slices":8,"note":"toasted"} 201 (echoed); 2 slices 0 -> 400 "slices must be from 1 to 12"; 3 kind "  " -> 400 "kind must
//    not be blank"; 4 slices 13 and a 28-character note -> 400 "note must be at most 20 characters; slices must be from 1 to 12"; 5 no note ->
//    201 with "note":null; 6 no kind -> 400 "kind must not be blank". With the file removed all six answer 404 "No static resource
//    api/practice/loaves.";
//  - the hand-in line on a snack added through the Add form (number 777, price 12): a bad edit answers 400 "name must not be blank; price must be
//    from 1 to 1000" and leaves the snack alone; a bad order answers 400 "qty must be from 1 to 20"; a good order 201; after Take off the menu a
//    new order answers 409 "Snack 777 is not available" and the old order is still on the board; Put back works; the line cancels its order and
//    the snack can then be removed (DELETE 204, then 404).

import type { DayPlan } from "../../types";
import { lesson10Part2 } from "./lesson10-part2";
import { EXV, PREVV } from "./captured-validation";
import { GAUNTLET_CHECK, GAUNTLET_RUN, HANDIN_VALIDATION, SIX_REFUSALS } from "./validation-commands";
import { NEW_RECORD_FILE } from "../unit3-week8/commands";
import { mc, mission, paste, bq } from "./helpers";
import {
  ADD_SIG_NEW_LINE,
  ADVICE_V9,
  GAUNTLET_BODIES,
  PLACE_SIG_NEW_LINE,
  PRACTICE_FILE,
  SORT_PARAM_V8,
  SPECIAL_SIG_NEW_LINE,
  UPDATE_ORDER_SIG_NEW_LINE,
  UPDATE_SIG_NEW_LINE,
} from "./validation-snippets";

export const lesson10: DayPlan = {
  day: "Day 5",
  focus: "The audit: no hand-written check left, a gauntlet on a shop you have never seen, and a snack that goes through all of it",
  warmupGame: {
    kind: "quest",
    id: "warmup-what-is-left",
    title: "🔎 Warm-up: what is left in the controller?",
    intro: "Five lessons ago eleven checks were written by hand in your controller. Find out what is left, by search.",
    missions: [
      mission(
        "Open the project in VS Code and press Ctrl+Shift+F. Search for  HttpStatus.BAD_REQUEST.  Write which files have results and how many.",
        "Look at which file each result is in, and in SnackController.java inside which method. The handlers of ApiErrors.java answer a 400, so that file has results too.",
        mc(
          "Why does ApiErrors.java contain  HttpStatus.BAD_REQUEST  ?",
          "Its handlers answer a failed rule with a 400",
          ["It is a hand-written check left behind", "It is a rule on a record"],
          "The controller no longer decides what a bad value is. The records do, and one class answers.",
        ),
      ),
      mission(
        "Now search SnackController.java for  @Valid  (with a space after it). Write how many results there are and which methods they are on.",
        "Look at the methods that take a body (a search for @RequestBody lists them): the ones whose body has rules should carry it. setAvailable takes a body too, but its body has no rules.",
        mc(
          "What does each  @Valid  stand for?",
          "A method that asks Spring to check its request body against the rules on the record",
          ["A rule", "A handler"],
          "A rule on a record does nothing until a method asks. That is the trap you met three times.",
        ),
      ),
      mission(
        "Search SnackController.java for  ResponseStatusException(.  Write how many results there are, and how many of them are NOT_FOUND and how many CONFLICT.",
        "Fifteen in the course's version: twelve NOT_FOUND and three CONFLICT, plus one for each 404 or 409 you added yourself in a make-your-own idea. These still live in the controller.",
        mc(
          "Why are the 404s and 409s still written in the methods?",
          "Whether snack 99999 exists, or whether a snack is used, depends on what is in the table: no rule on a record can know",
          ["Spring cannot do 404s", "They were forgotten"],
          "A rule says what a value must look like. A 404 or a 409 depends on the state of the data, so the method that asks the table must decide.",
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
      title: "🛠️ Part 1 · Real lab: the audit and a gauntlet on a shop you have never seen",
      intro:
        "You will audit your project by search, then meet rules written by someone else for a bakery and predict what they do before you run anything. Restart after every change to a .java file. Nothing here changes your canteen: the bakery's file is deleted again in Part 2.",
      missions: [
        mission(
          "The audit by search. In VS Code press Ctrl+Shift+F and search the project.\n\n" +
            "Search for each of these and write the number of results in SnackController.java next to it: HttpStatus.BAD_REQUEST (and look at ApiErrors.java too), isBlank, .length() >, < 1, > 20, > 1000, @Valid (with a space), @Pattern, ResponseStatusException(.",
          "Search one term at a time and read the number at the top of the results. If a count surprises you, open the results and read the lines.",
        ),
        mission(
          "Now read the results against what the lessons said. Which of them are checks thrown by hand, in which methods? And which methods whose body has rules carry @Valid?\n\n" +
            "For the checks (HttpStatus.BAD_REQUEST, isBlank, .length() >, < 1, > 20, > 1000) count only the results inside these methods: addSnack, updateSnack, placeOrder, updateOrder, updateSpecial and listSnacks.",
          "A result inside any method of the list for isBlank, .length() > or < 1 means a hand-written check is still there. A method whose body has rules and no @Valid is the other thing to look for.",
          mc(
            "A search for  < 1  finds a result in SnackController.java. What does it most likely mean?",
            "A hand-written check was left behind: either it is dead code or something still checks by hand",
            ["The record has a rule", "MySQL needs it"],
            "A search is cheap proof that something is gone. Look at the line it finds.",
          ),
        ),
        mission(
          "Count only the checks that carry one of the course's sentences: name must not be blank, name must be at most 50 characters, price must be from 1 to 1000, snack_id must be 1 or more, qty must be from 1 to 20, special_price must be from 1 to 1000, sort must be price or name.\n\n" +
            "Anything in another method (for example a guard in a price-only endpoint you made in a make-your-own idea), and any check of your own in these methods (for example one that compares a special price with the usual price), is yours to keep and is not counted.",
          "If a result is not one of the course's sentences, leave it out of your count.",
        ),
        mission(
          "Then search the whole static folder for  required,  for  min=  and for  max=.  The one place they should be found is the find box of orders.html (id=\"find-id\"): it stays, because an empty box has no order number to send.",
          "Anywhere else, a rule is written twice: it belongs on the record, not in the page.",
        ),
        mission(
          "A shop you have never seen. A bakery has a record for a loaf and one address to take a loaf. Make the file, keep your package line as line 1 (it goes next to SnackController.java), and restart:\n\n" +
            NEW_RECORD_FILE("PracticeController") +
            "\n\n" +
            PRACTICE_FILE +
            "\n\nRead it before you run anything. Three rules: kind must not be blank, slices from 1 to 12, a note of at most 20 characters. @Valid is on the body. Your advice class answers for it too, because it answers for every controller.",
          "If the app does not start, check the package line and the imports. If /api/practice/loaves answers 404 No static resource, the file is not in the project or the app was not restarted.",
          mc(
            "Why does your ApiErrors class answer for the bakery's controller too?",
            "A @RestControllerAdvice answers for every controller in the app",
            ["Because the bakery's file imports it", "Because the paths start with /api"],
            "That is what one place means: a new controller gets the same answers without a line of handling code.",
          ),
        ),
        mission(
          "Predict first. Here are the six requests the gauntlet sends to  POST /api/practice/loaves.  For each, write in notes.md the status and the sentence you expect, before you run anything:\n\n" +
            GAUNTLET_BODIES.map((b, i) => `${i + 1}  ${b}`).join("\n"),
          "You have the rules above and the answers you know from the canteen. Think about the two whose answers are not obvious: number 4 breaks two rules, and number 5 has no note at all.",
          mc(
            "Request 4 has slices 13 and a note of 28 characters. What do you expect?",
            "400 with both sentences, sorted: the note's first, because n comes before s",
            ["400 with only the first rule", "201"],
            "Lesson 9's answer lists every failed sentence, sorted.",
          ),
        ),
        mission(
          "Run them. Open localhost:8080/menu.html, press F12 → Console and run this line. It prints one line for each of the six requests:\n\n" +
            GAUNTLET_RUN(GAUNTLET_BODIES),
          "1 is 201 with the loaf; 2 is 400 slices must be from 1 to 12; 3 is 400 kind must not be blank; 4 is 400 note must be at most 20 characters; slices must be from 1 to 12; 5 is 201 with the note null; 6 is 400 kind must not be blank.",
        ),
        mission(
          "Compare the six lines with your predictions. Write every line where you were wrong, and why.",
          "If all six match, say which rule you used for each.",
          mc(
            "Request 5 has no note at all and was accepted. Why?",
            "@Size only measures a text that exists: a missing note is null, and @Size accepts null",
            ["Because @NotBlank is on the note", "Because the loaf has no rules"],
            "To refuse a missing note you would add @NotBlank. @Size alone does not.",
          ),
        ),
        mission(
          "Request 6 has no kind. Which rule caught it, and would a name of just spaces have been caught the same way?",
          "@NotBlank: a missing kind and a kind of only spaces are both blank. That is also what request 3 tested.",
          mc(
            "What does @NotBlank refuse?",
            "A missing text, an empty text, and a text of only spaces",
            ["Only an empty text", "Only a number of 0"],
            "The same rule you used for a snack's name, on a loaf.",
          ),
        ),
        paste(
          "Write Part 1 into notes.md: the results of your search for each of the nine things, and for each of the six requests your prediction, the real answer and, where they differ, why.",
          "In your own words. If your predictions were right, say which rule you used for each.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-audit-and-loaf",
      title: "🧪 Part 1 · Checkpoint: the loaf, and the six refusals",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). The first needs the bakery's PracticeController.java still in your project (the next part deletes it). The second sends six bad requests to the canteen and changes nothing.",
      tasks: [
        {
          goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It sends the gauntlet's six requests and reads the statuses and the sentences. Paste what it copies.",
          command: GAUNTLET_CHECK(GAUNTLET_BODIES),
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "statuses", equals: "201,400,400,400,201,400", message: "The six statuses should be 201,400,400,400,201,400. 404 everywhere means PracticeController.java is missing or the app was not restarted." },
            { path: "slices_zero", equals: "slices must be from 1 to 12", message: "Request 2 should answer exactly  slices must be from 1 to 12." },
            { path: "kind_blank", equals: "kind must not be blank", message: "Request 3 should answer exactly  kind must not be blank." },
            { path: "two_problems", equals: "note must be at most 20 characters; slices must be from 1 to 12", message: "Request 4 breaks two rules: it should answer both sentences, sorted, joined with a semicolon and a space." },
            { path: "note_missing_is_fine", equals: true, message: "Request 5 has no note and should be accepted (201): @Size accepts a missing text." },
            { path: "kind_missing", equals: "kind must not be blank", message: "Request 6 has no kind and should answer exactly  kind must not be blank." },
          ],
          hint: "If a sentence is different from what you read in the file, you have changed a message = or the advice class.",
          solution: PRACTICE_FILE,
          example: EXV.r10Gauntlet,
          previousStage: PREVV.r10Gauntlet,
          explain: "Rules someone else wrote, answered in the shape you wrote, with no new line of handling code.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It sends six bad requests to the canteen (a bad snack, a bad change, a bad order, a bad order change, a bad special price and a bad sort) and checks each sentence and the five keys. Paste what it copies.",
          command: SIX_REFUSALS,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "has_special", equals: true, message: "You have no special today: add one (Week 9) and run the line again." },
            { path: "refusals_expected", equals: 6, message: "The line should send six requests." },
            { path: "refusals_right", equals: 6, message: "Some request was not refused with its exact sentence and the five keys. Run each one by hand to see which." },
            { path: "all_refusals_right", equals: true, message: "Every one of the six should be a 400 with its own sentence and exactly timestamp, status, error, message and path." },
          ],
          hint: "If one is wrong, go back to the lesson it came from: snack and update (7), order and special and sort (8).",
          solution: ADVICE_V9,
          example: EXV.r10Six,
          explain: "Six different mistakes, six sentences, one shape: the whole of Lessons 6 to 9 in one line.",
        },
        {
          goal: "Paste the audit. Search only the file SnackController.java (Ctrl+Shift+F, 'files to include') for HttpStatus.BAD_REQUEST, @Valid (with a space), @Pattern and isBlank, and paste ONE line of JSON with the four counts: {\"bad_request\":\"N\",\"valid\":\"N\",\"pattern\":\"N\",\"is_blank\":\"N\"}. Replace each \"N\", quotes and all, with the number of results your search shows: for example  \"x\":\"N\"  becomes  \"x\":7  (a number has no quotes). For HttpStatus.BAD_REQUEST and isBlank count only the course's own checks (the ones with sentences like name must not be blank or sort must be price or name) inside addSnack, updateSnack, placeOrder, updateOrder, updateSpecial and listSnacks. A guard in another method, or a check of your own (for example comparing a special price with the usual price), is yours to keep and is not counted.",
          checks: [
            { is: "object", message: "This should be one JSON object with four numbers, like the form above." },
            { types: { bad_request: "number", valid: "number", pattern: "number", is_blank: "number" }, message: "Every N must be replaced with the number of results your search shows, written as a number without quotes." },
            { path: "bad_request", equals: 0, message: "The HttpStatus.BAD_REQUEST count inside the methods named in the task does not match your file. Open the results: each is a check thrown by hand." },
            { path: "valid", equals: 5, message: "The @Valid (with a space) count does not match your file. Open the results and read which methods carry it." },
            { path: "pattern", equals: 1, message: "The @Pattern count does not match your file. Open the results and see which parameter it is on." },
            { path: "is_blank", equals: 0, message: "The isBlank count does not match your file. Open the results: a name check written by hand is what a rule on the record replaces." },
          ],
          hint: "Search SnackController.java only, one term at a time, and read the number of results for each. If a count surprises you, open the results and read the lines.",
          solution: [ADD_SIG_NEW_LINE, UPDATE_SIG_NEW_LINE, PLACE_SIG_NEW_LINE, UPDATE_ORDER_SIG_NEW_LINE, SPECIAL_SIG_NEW_LINE, SORT_PARAM_V8].join("\n"),
          example: EXV.r10Search,
          explain: "An audit is a list of searches whose numbers you can say out loud.",
        },
      ],
    },
    ...lesson10Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four searches",
      intro: "Each patient is a project that looks finished and is not. Say what the search would find, and what you would change.",
      missions: [
        mission(
          "Patient 1. A student's project search for  HttpStatus.BAD_REQUEST  finds six results in SnackController.java. His app works, and every behaviour checkpoint passes.",
          "What are those six, if the records do the checking?",
          mc(
            "What are the results most likely?",
            "Hand-written checks left behind as dead code: Spring refuses first, so they never run, and the next change to a rule would have two places to edit",
            ["Required handlers", "Rules on the record"],
            "Passing checkpoints does not mean nothing is left behind. A search shows what a test cannot.",
          ),
        ),
        mission(
          "Patient 2. A student believes all five methods whose body has rules have  @Valid.  A search for it finds four, and changing an order's quantity to 0 is accepted.",
          "Which method takes a body and has no @Valid?",
          mc(
            "What should she do?",
            "Find the method that takes a body without @Valid and add it: a rule on the record does nothing until the method asks",
            ["Add @Valid to a record", "Remove @Max"],
            "Four of five is five of five minus one trap.",
          ),
        ),
        mission(
          "Patient 3. A student deleted PracticeController.java but the bakery's address still answers 201 for a good loaf. He restarted once.",
          "What does the running app contain?",
          mc(
            "What is wrong?",
            "The app was not restarted after the file was deleted, or an old copy of the file is still in the project",
            ["MySQL still has it", "The page cached it"],
            "A change to Java is only live after a restart. A search for PracticeController finds a leftover.",
          ),
        ),
        mission(
          "Patient 4. A student's gauntlet request 5 (a loaf with no note) answers 400 on her bakery. She added @NotBlank to note because 'every field should be filled in'.",
          "Was a missing note an error in the shop's rules?",
          mc(
            "What did she do?",
            "She changed the shop's rule: a missing note was allowed by @Size alone; her change is a decision, not a fix",
            ["She fixed a bug", "She turned off @Valid"],
            "Rules say what is allowed. Add one only because the shop needs it, and write it down.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first search you would run, and then one line that starts: 'To know nothing is left behind, I …'.",
          "Patient 1 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own audit",
      intro: "Make the audit your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Keep every checkpoint passing (except the gauntlet, which needs the bakery's file, deleted in Part 2). Ideas: (1) write three more requests for the bakery that you think are interesting, predict them, and run them (make PracticeController.java again from Part 1 for this, and delete it again afterwards); (2) write a search that would find a hand-written check hiding in a page's JavaScript (for example one that compares a value with a number before fetch) and run it on your pages; (3) list every sentence your app can answer and write which file each one lives in; (4) write what you would add to this audit if you were to add a new rule to the app.",
          hint: "Idea 3 is a list of about twenty sentences. Records hold the validation ones, the controller holds the 404s and 409s.",
        },
        paste(
          "Paste what you tried: what you changed, how you tested it, and what it did.",
          "How you tested it can be one sentence.",
          "Paste what you tried and what it did",
        ),
      ],
    },
    {
      id: "self-audit-2",
      title: "🔍 Audit your own app",
      steps: [
        "Run your app, open each page and address at localhost:8080, and mark each line ✅ or ❌ honestly, by doing it, not from memory. Things that change data use a snack of your own, and you remove them afterwards. The lines are in order of Lessons 6 to 10.",
        "Lesson 6. pom.xml has the validation starter; Snack.java carries its rules (@NotBlank, @Size, @Min, @Max) with the sentences you wrote; addSnack has @Valid.",
        "Lesson 6. A blank name, no name, a name of 51 characters, price 0, price 1001 and snack_id 0 are each refused with a 400 and nothing is written; 50 characters, price 1 and price 1000 are accepted.",
        "Lesson 7. ApiErrors.java is a @RestControllerAdvice that answers timestamp, status, error, message and path, and the sentences for a snack are exactly the ones your hand-written checks said.",
        "Lesson 7. updateSnack has @Valid, a refused change leaves the snack alone, and no commented-out check is left in addSnack.",
        "Lesson 8. placeOrder, updateOrder and updateSpecial have @Valid, and  qty must be from 1 to 20  and  special_price must be from 1 to 1000  come from the records.",
        "Lesson 8. A bad sort answers 400  sort must be price or name  from a @Pattern on the parameter, and there is no @Validated on the controller.",
        "Lesson 8. 404 and 409 are answered by the advice class, and all eight kinds of refusal (including unreadable JSON and a wrong method) have exactly the five keys.",
        "Lesson 9. A request with several bad fields answers every sentence, sorted and joined with a semicolon, the same every time; one bad field answers only its sentence.",
        "Lesson 9. No form of add-snack, edit-snack, staff, special or order has min, max or required (orders.html's find box keeps its own), and order.js and orders.js hold no limit.",
        "Lesson 10. In addSnack, updateSnack, placeOrder, updateOrder, updateSpecial and listSnacks no check carrying one of the course's sentences is left (no HttpStatus.BAD_REQUEST, isBlank, .length() > or < 1 with those sentences); a guard you wrote yourself in a make-your-own idea, or in another method, is yours to keep and not an error.",
        "Lesson 10. PracticeController.java is deleted and  localhost:8080/api/practice/loaves  answers 404.",
        "Everything from Weeks 5 to 10 still works: menu.html, order.html, orders.html, ledger.html, add-snack.html, tables.html, special.html, index.html, staff.html, and every GET, POST, PUT and DELETE you built; Lesson 5's whole-site line still says all_on_api_js true.",
        "My ledger has no leftovers: no snack named Check…, none with a blank name or the number 0, no orders I made for a test, every snack I took off the menu for a test is back on it (except my own hand-in snacks), the special is as I found it, and Kutsinta is on the menu at price 10.",
        "My notes.md has the story of Lesson 6's two versions (without and with @Valid), Lesson 7's two versions of the advice class, Lesson 8's two exceptions, Lesson 9's order of sentences, and today's audit.",
        "For every ❌: fix it now. Everything you need is in Lessons 6 to 10, and the time is yours.",
      ],
      tip: "Not sure how to fix a ❌? Go back to where it came from: the starter, the record's rules and @Valid → Lesson 6. The advice class and updateSnack → Lesson 7. Orders, the special, sort and 404 and 409 → Lesson 8. Several bad fields and the pages → Lesson 9.",
      submit: "Paste the list with your ✅/❌ marks (never any part of application.properties), and for each ❌ you fixed, one line on what was wrong",
    },
    {
      kind: "upload",
      id: "screenshot-validation",
      title: "📸 Hand in: a snack that went through every refusal",
      intro: "Proof that the rules, the advice class and the pages work together, on a snack that exists only in your ledger and has your name on it.",
      steps: [
        "Choose a snack number nobody has used: 600 plus the day of the month you were born (for example 617). Open localhost:8080/staff.html and add a snack named YOUR FIRST NAME 2 with that number and price 12 through the Add form. If it says Sorry: Snack … already exists, add 100 to your number and try again.",
        "Still on the staff page, try to add a snack with the number 0, no name and the price 5000. Read the line under the form: it should list every sentence the app has for it, sorted.",
        "Open localhost:8080/edit-snack.html?id=YOUR_NUMBER, set the price to 0 and press Save. The page writes the app's sentence, and your snack's price on the staff page is still 12.",
        "Open the console on localhost:8080/staff.html (F12 → Console), paste this line, replace YOUR_NUMBER with your number, and press Enter. It tries a bad edit and a bad order, places a good order, takes your snack off the menu, tries a new order (refused), checks the board still shows the old order, puts your snack back and cancels the order it made, then copies a result. Write the result in your notes:\n\n" +
          HANDIN_VALIDATION("YOUR_NUMBER"),
        "Arrange the browser with the staff page open on your row (your number and name visible) and, if you can, the console with the line's answer ( bad_edit_message, bad_order_message, new_order_refused_status 409, back_on_menu true ) next to it. Never include application.properties: close its tab in VS Code before the screenshot.",
        "Press Windows+Shift+S and capture the whole screen. It's saved in Pictures → Screenshots, and upload it below. Afterwards press Remove on your row: the line cancelled the order it made, so nothing holds your snack and Remove works.",
      ],
      proves: "that your own rules, your advice class and your pages refused a bad edit and a bad order in the app's own words, kept a retired snack off the menu with a 409, and put it back: the whole of Lessons 6 to 10 on a number that only you chose.",
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-whole-site",
    title: "⚔️ Boss battle: The Leftover Check",
    intro: "The Leftover Check hides in a controller, a page or a file you forgot. Search it out.",
    boss: { name: "the Leftover Check", emoji: "🕳️" },
    questions: [
      bq("How do you know no hand-written check is left in the controller?", "A project search whose results in SnackController.java show no check thrown by hand", ["The tests pass", "The app starts"], "A search is proof of absence; a passing test is not."),
      bq("Why are the 404s and 409s still written in the controller?", "They depend on what is in the table, which no rule on a record can know", ["Spring forbids them in a record", "They are faster there"], "A rule says what a value must look like."),
      bq("Which methods need @Valid?", "Every method whose body has rules: addSnack, updateSnack, placeOrder, updateOrder and updateSpecial", ["Every method of the controller", "Only addSnack"], "setAvailable also takes a body, but its body has no rules."),
      bq("A loaf has no note and @Size(max = 20) on it. The answer is:", "201: @Size accepts a missing text", ["400", "500"], "Observed in the gauntlet."),
      bq("Request 4 of the gauntlet breaks two rules. What does the answer say?", "Both sentences, sorted and joined with a semicolon", ["Only the first", "Only the last"], "The answer of Lesson 9."),
      bq("Why did the bakery's controller get your answers without a line of handling code?", "A @RestControllerAdvice answers for every controller", ["The bakery imported ApiErrors", "Spring copied them"], "One place for every controller."),
      bq("Which of these should a page check on its own?", "Nothing the app already checks: the page passes the app's sentence on", ["The price range", "The name length"], "Any page's copy can drift from the app's."),
      bq("What does a snack's refused bad edit leave in the table?", "The snack unchanged: nothing is written when a rule fails", ["A price of 0", "A blank name"], "The hand-in line checks it."),
      bq("After Take off the menu, a new order for your snack answers:", "409 Snack N is not available", ["201", "404"], "A decision about the table's state, from the controller."),
      bq("Which part of the app answered each error body?", "Your one @RestControllerAdvice for the ones it handles, Spring for the rest, in the same five keys", ["Each method", "MySQL"], "Observed for eight kinds of refusal."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of the day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what is Bean Validation, what does @Valid do, and what does a @RestControllerAdvice do?",
      "Which checks are still written in the controller, and why those?",
      "What did the gauntlet teach you that the canteen did not?",
      "Which mistake did you make most often in Lessons 6 to 9, and what is the search or the test that catches it?",
      "Pick one request from the gauntlet: what did you predict, what did the app answer, and what does the difference tell you about your own picture of the rules?",
      "What surprised you or broke in these lessons, and why it happened.",
      "One question you still have.",
    ],
    note: "Your app now checks input with rules on records, answers every error in one shape from one class, and no page repeats a rule. Next, the canteen learns who is asking.",
  },
};
