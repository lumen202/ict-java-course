// unit3-week10 · Lesson 8 — Orders, the special price and sort: the same rules, and 404 and 409 from the same place
//
// Lesson 8 moves the other hand-written checks onto rules: OrderRequest.qty (placeOrder), OrderChange.qty (updateOrder) and
// SpecialChange.special_price (updateSpecial) get @Min and @Max with the old sentences; their checks are deleted (V8A: no @Valid,
// the trap once more; V8B: @Valid on all three). sort in listSnacks becomes @Pattern on the parameter (V8C: no handler for the
// exception it throws; V8D: the advice handles it). Last, the advice handles ResponseStatusException too, so 404 and 409 are built in
// the same class (V8). Stages are named in validation-snippets.ts. Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (2026-11-18):
//  - V8A: POST /api/orders qty 0 and qty 21 answer 201 and write the order (qty 0 answers "qty":0,"total":0); PUT /api/orders/N with 0 or 21
//    answers 200; PUT /api/special with 0 and 1001 answer 200 and the table holds 0; the orders board writes "Order N now has 25 ×
//    Kutsinta = ₱250" and special.html "The special is now ₱0";
//  - V8B: all refused with the old sentences; a bad body for an order that does not exist (PUT /api/orders/99999 with qty 21) is 400 before
//    it is 404, and a bad qty for a snack that does not exist (POST qty 0 for snack 99999) is 400 before the 404, as the hand-written
//    checks were; the board writes "Sorry: qty must be from 1 to 20" and special.html "Sorry: special_price must be from 1 to 1000";
//  - V8C: ?sort=colour answers 400 with message "Validation failed for method='public java.util.List com.example.canteen.
//    SnackController.listSnacks(java.lang.Integer,java.lang.String,java.lang.String)'. Error count: 1" (no WARN line in the terminal);
//    @Validated on the class (what the L6 video says for parameters) makes the same request answer 500 with message "listSnacks.sort: sort
//    must be price or name" and the terminal prints an ERROR with jakarta.validation.ConstraintViolationException: listSnacks.sort: sort
//    must be price or name. Without @Validated the answer is HandlerMethodValidationException's 400; the advice handles that class (V8D);
//  - V8: eight kinds of refusal (a missing snack, a missing order, a snack that is used, a duplicate snack, a bad body, a bad sort, unreadable
//    JSON, a wrong method) all have exactly timestamp,status,error,message,path; the last two are built by Spring, not by the advice;
//    an advice that answers e.getMessage() instead of e.getReason() makes a 404 say  404 NOT_FOUND "No snack with id 99999";
// Video (transcript read with yt-dlp 2026-11-18): 12 AM Coding, "Spring Boot | @PathVariable And @RequestParam Validation" (dwjO1plYTgc,
// 5:03): watch 0:40 to 4:36.

import type { DayPlan } from "../../types";
import { lesson8Part2 } from "./lesson8-part2";
import { EXV, PREVV } from "./captured-validation";
import { BAD_SORT_TRY, ONE_SHAPE, ORDER_SENTENCES, ORDER_ZERO_TRY, SPECIAL_AND_SORT, SPECIAL_ZERO_TRY } from "./validation-commands";
import { mc, mission, paste, bq } from "./helpers";
import {
  ADD_SIG_NEW_LINE,
  ADVICE_METHOD_PARAMETER,
  ADVICE_REFUSED,
  ADVICE_V8,
  CONTROLLER_V8,
  ORDER_CHANGE_OLD,
  ORDER_CHANGE_V8,
  ORDER_REQUEST_FILE_V8,
  PLACE_ORDER_CHECK,
  PLACE_SIG_NEW_LINE,
  SORT_BRANCH_OLD,
  SORT_BRANCH_V8,
  SORT_PARAM_OLD,
  SORT_PARAM_V8,
  SPECIAL_CHANGE_OLD,
  SPECIAL_CHANGE_V8,
  SPECIAL_CHECK,
  SPECIAL_SIG_NEW_LINE,
  UPDATE_ORDER_CHECK,
  UPDATE_ORDER_SIG_NEW_LINE,
  UPDATE_SIG_NEW_LINE,
} from "./validation-snippets";

export const lesson8: DayPlan = {
  day: "Day 4",
  focus: "Orders, the special price and sort: the same rules on the records, and 404 and 409 built in the same place",
  warmupGame: {
    kind: "quest",
    id: "warmup-four-left",
    title: "🔎 Warm-up: four checks left",
    intro: "Seven of the eleven hand-written checks are gone. Find the four that remain and decide where each rule belongs.",
    missions: [
      mission(
        "Press Ctrl+Shift+F, search the whole project for  HttpStatus.BAD_REQUEST,  and write each result's file and method. (Anything you wrote yourself in another method, in a make-your-own idea, shows up too: leave it out. The checks of this lesson are the ones inside placeOrder, updateOrder, updateSpecial and listSnacks.) How many are left, and in which methods?",
        "Lesson 7 deleted the checks of addSnack and updateSnack; the ones for orders, the special and sort are still there.",
        mc(
          "How many hand-written 400 checks are left in SnackController.java?",
          "Four in SnackController.java: placeOrder, updateOrder, updateSpecial and the sort check in listSnacks (a search of the whole project shows a fifth result, in ApiErrors.java, where your advice class answers a 400: that one is meant to be there)",
          ["None", "Eleven"],
          "Seven went in Lessons 6 and 7 (four in addSnack, three in updateSnack). Four are left in SnackController.java; ApiErrors.java adds one more result.",
        ),
      ),
      mission(
        "The qty check is written twice, in placeOrder and in updateOrder, with the same sentence. And the sort check is not about a body at all: it is about a value in the address (?sort=). Which of the three kinds of input does each check look at?",
        "A body arrives in the request's content. A value after ?sort= is a request parameter.",
        mc(
          "Which input does the sort check look at?",
          "A request parameter, a value in the address after the question mark",
          ["A request body", "A path variable"],
          "Bodies, parameters and path variables are three different places a value can arrive. The rule for each is written differently.",
        ),
      ),
      mission(
        "Two places left to show an error: a missing snack (404) and a snack in use (409) are made with  throw new ResponseStatusException(…)  in your methods. They already have the five keys, because Spring builds them. Should they be built by your advice class as well?",
        "Think about what happens if you decide to change the shape of an error: how many places do you edit?",
        mc(
          "Why bring 404 and 409 into the advice class as well?",
          "So that every error your app makes is built in one place and a change to the shape is made once",
          ["Because Spring cannot make a 404", "Because a 409 needs a different class"],
          "Spring's own default for these has the same keys today. The point is that you decide the shape, in one class.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Spring Boot | @PathVariable And @RequestParam Validation (12 AM Coding)",
      youtubeId: "dwjO1plYTgc",
      length: "5:03",
      practice: {
        intro:
          "Watch 0:40 to 4:36: the same annotations, @Min and @Max, put on a @PathVariable and on a @RequestParam, and the 400 he gets back. Stop at 4:36. Skip the first 40 seconds, and anything he says about Gradle or Postman: you use Maven and the browser. He does not put @Validated on the class, and neither will you: the video from Lesson 6 said to, and you will see in the lab what that does on your version. He uses an age and an id of his own: yours is a text, so you will use @Pattern to say which words are allowed.",
        steps: [
          "Write in notes.md: where does he put the annotation for a request parameter, and what is different from putting it on a record's field?",
          "Write: what does he get back when the value is out of range, and does it say what is wrong?",
        ],
        note: "His rule is a number range. Yours is a text that must be one of two words: @Pattern(regexp = \"price|name\"). The idea is the same.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab-2",
      inline: true,
      title: "🛠️ Part 1 · Real lab: orders, the special price, sort, and one place for every error",
      intro:
        "You will move three body checks onto records (and fall into the same trap as before), then move the sort check onto a parameter and see Spring answer in its own words, then add the last handlers. Restart after every change to a .java file. Every console line removes what it makes and puts the special's price back.",
      missions: [
        mission(
          "Rules on three records. Make the three changes, and delete the three hand-written checks they replace. Keep your package line on any file you create or edit.\n\n" +
            "In OrderRequest.java replace the record with:\n\n" +
            ORDER_REQUEST_FILE_V8 +
            "\n\nIn SnackController.java replace the nested records:\n\n" +
            ORDER_CHANGE_OLD +
            "\n\n" +
            SPECIAL_CHANGE_OLD +
            "\n\nwith\n\n" +
            ORDER_CHANGE_V8 +
            "\n\n" +
            SPECIAL_CHANGE_V8 +
            "\n\nThen delete these three checks, one in placeOrder, one in updateOrder and one in updateSpecial:\n\n" +
            PLACE_ORDER_CHECK +
            "\n" +
            UPDATE_ORDER_CHECK +
            "\n" +
            SPECIAL_CHECK +
            "\nDo not add @Valid yet. Restart, open localhost:8080/menu.html → F12 → Console and run these two lines. The first sends an order of 0 (and cancels it again if the app wrote it); the second changes the special's price to 0 and puts it back. Write both results:\n\n" +
            ORDER_ZERO_TRY +
            "\n\n" +
            SPECIAL_ZERO_TRY,
          "The order of 0 answers 201 with  \"qty\":0,\"total\":0  and the special's price in the table was 0 for a moment: the rules are on the records and nothing asked for them. You have seen this before.",
          mc(
            "Why was an order of 0 accepted?",
            "The rules on the records do nothing until each method asks with @Valid",
            ["@Min does not work on orders", "The sentence is wrong"],
            "The trap of Lessons 6 and 7 again, now in three more methods.",
          ),
        ),
        mission(
          "Ask for the check in all three. Add  @Valid  in front of  @RequestBody  in these three methods:\n\n" +
            PLACE_SIG_NEW_LINE +
            "\n" +
            UPDATE_ORDER_SIG_NEW_LINE +
            "\n" +
            SPECIAL_SIG_NEW_LINE +
            "\n\nRestart and run the two lines again. Write the results.",
          "The order of 0 answers 400 with  qty must be from 1 to 20  and the special's change answers 400 with  special_price must be from 1 to 1000. The advice class from Lesson 7 handles them already: it catches the same exception.",
          mc(
            "Why did you not need to write any new handler for these?",
            "A failed @Valid on any body throws the same exception, and the advice class already handles it",
            ["Spring writes handlers by itself", "The handler is in the record"],
            "One handler, every method with @Valid. That is what one place is for.",
          ),
        ),
        mission(
          "Sort. A parameter is checked where it is declared. In SnackController.java change the sort parameter, add  import jakarta.validation.constraints.Pattern;,  and simplify the branch under it, because now only two words can arrive:\n\n" +
            SORT_PARAM_OLD +
            "\n\nbecomes\n\n" +
            SORT_PARAM_V8 +
            "\n\nand\n\n" +
            SORT_BRANCH_OLD +
            "\nbecomes\n\n" +
            SORT_BRANCH_V8 +
            "\nRestart and run this line. Write the status and the message:\n\n" +
            BAD_SORT_TRY,
          "It answers 400, but the message is  Validation failed for method='public java.util.List …listSnacks(…)'. Error count: 1.  Spring made that sentence, not you, and no WARN line appears in the terminal.",
          mc(
            "Why does your advice class not catch this failure?",
            "A parameter that fails a rule throws a different exception (HandlerMethodValidationException), and the class only handles the one for bodies",
            ["Parameters cannot be checked", "The regexp is wrong"],
            "A body fails with MethodArgumentNotValidException; a parameter fails with HandlerMethodValidationException. Two kinds of input, two exceptions.",
          ),
        ),
        mission(
          "Try what the Lesson 6 video said. Put  @Validated  on the line above  public class SnackController  (with  import org.springframework.validation.annotation.Validated;),  restart, and run the bad-sort line again. Write the status and the message, and look at the terminal. Then remove @Validated and the import again.",
          "It answers 500 with  listSnacks.sort: sort must be price or name,  and the terminal prints an ERROR with  jakarta.validation.ConstraintViolationException.  On this version @Validated on the class makes Spring check the parameter a different way, and your advice class does not handle that exception, so it is a 500. Without @Validated the check is already done for you.",
          mc(
            "What should you do with @Validated here?",
            "Leave it off: parameters are checked without it, and with it a bad sort becomes a 500",
            ["Keep it on every controller", "Put it on the record"],
            "Videos show what worked for them. Your own run showed what works on your version.",
          ),
        ),
        mission(
          "Handle the parameter's exception. In ApiErrors.java add the import  import org.springframework.web.method.annotation.HandlerMethodValidationException;  and this method inside the class, under the first handler:\n\n" +
            ADVICE_METHOD_PARAMETER +
            "\n\ngetAllErrors() gives every failed rule of every parameter; get(0) is the first. Restart and run the bad-sort line again. Write the answer.",
          "It answers 400 with  sort must be price or name  and the five keys. The sentence is the one on the @Pattern.",
          mc(
            "Where does  sort must be price or name  come from now?",
            "From the message = on @Pattern, passed on by the advice",
            ["From the controller's branch", "From MySQL"],
            "The controller no longer has a sort check; the sentence lives with the rule.",
          ),
        ),
        mission(
          "404 and 409. Add the import  import org.springframework.web.server.ResponseStatusException;  and this method to ApiErrors.java:\n\n" +
            ADVICE_REFUSED +
            "\n\ngetReason() is the sentence you pass as the second part of  new ResponseStatusException(…).  Restart.",
          "Nothing a page of yours sees changes, because Spring's own answer for these had the same keys.",
        ),
        mission(
          "One thing does change: visit a missing snack in the address bar, like localhost:8080/api/snacks/99999. Before this method it showed Spring's HTML error page. Now it shows the same five-key JSON a page gets, because your class answers JSON whatever the browser asks for.",
          "If you still see an HTML page, check that the method is inside the class and that you restarted.",
        ),
        mission(
          "Who builds the body? For these three kinds (a missing thing, a conflict, a refused body or parameter) your class does. The checkpoint's last-but-one task checks the five keys of eight kinds of refusal at once, and asks the way a browser does for a missing snack.",
          "On localhost:8080/menu.html → Console run  fetch(\"/api/snacks/99999\").then(r => r.json()).then(j => Object.keys(j).join(\",\"))  and look at the keys: timestamp, status, error, message, path. Unreadable JSON and a wrong method (DELETE /api/snacks) are still built by Spring, with the same five keys.",
          mc(
            "A student's handler answers  e.getMessage()  instead of  e.getReason().  What does a missing snack say?",
            "404 NOT_FOUND \"No snack with id 99999\": the exception's whole description, not only your sentence",
            ["No snack with id 99999", "Nothing"],
            "getReason() is the sentence you wrote. getMessage() adds the status and quotes around it.",
          ),
        ),
        mission(
          "Compare. After Part 1 your ApiErrors.java and the changed parts of SnackController.java should look like this (line 1 of each is your own package line; blank lines and the order of the imports do not matter). OrderRequest.java is as in mission 1:\n\n" +
            "// ---- ApiErrors.java ----\n\n" +
            ADVICE_V8 +
            "\n\n// ---- SnackController.java ----\n\n" +
            CONTROLLER_V8,
          "Common differences: @Valid missing from one of the three methods; @Validated left on the class; a handler's exception name misspelled; the sort branch still throwing its own 400.",
        ),
        paste(
          "Write Part 1 into notes.md: which checks moved and where each rule lives now, what you saw without @Valid, which two exceptions a failed rule can throw and for which kind of input, what @Validated did on your version, and which kinds of error your class builds.",
          "In your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-orders-special-sort",
      title: "🧪 Part 1 · Checkpoint: every refusal, one shape",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). They place and cancel their own orders, put the special's price back, and remove their own snacks. Before Part 1 your app already refuses a bad quantity, a bad special price and a bad sort, with the hand-written sentences. What is new is who answers: the checkpoint asks the way a browser's address bar does (it sends the header  Accept: text/html,…),  and an app whose refusals are still thrown by hand answers Spring's HTML error page to that, while your finished advice class answers JSON to everyone.",
      tasks: [
        {
          goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It places an order, sends two bad quantities when ordering and two when changing, and cancels every order it made. Paste what it copies.",
          command: ORDER_SENTENCES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "place_good_status", equals: 201, message: "A good order should still answer 201." },
            { path: "place_zero", equals: "qty must be from 1 to 20", message: "An order of 0 should answer exactly  qty must be from 1 to 20.  A 201 means the order was not checked (both are needed: @Valid on placeOrder and the rules on OrderRequest); the right sentence from an old hand-written check also passes this line, and the search task at the end of this checkpoint is what proves the rule moved." },
            { path: "place_21", equals: "qty must be from 1 to 20", message: "An order of 21 should answer exactly  qty must be from 1 to 20." },
            { path: "change_zero", equals: "qty must be from 1 to 20", message: "A change to 0 should answer exactly  qty must be from 1 to 20.  A 200 means the change was not checked (both are needed: @Valid on updateOrder and the rules on OrderChange); the search task at the end proves the old check is gone." },
            { path: "change_21", equals: "qty must be from 1 to 20", message: "A change to 21 should answer exactly  qty must be from 1 to 20." },
            { path: "order_left_alone", equals: true, message: "A refused change altered the order. Nothing should be written when a rule fails." },
            { path: "rules_before_lookup", equals: true, message: "A bad quantity for an order that does not exist should be a 400 first." },
            { path: "place_zero_to_a_browser_is_json", equals: true, message: "Asked the way a browser asks, a bad order came back as an HTML page. That means placeOrder's own hand-written qty check still refuses it (Spring's fallback answers a check thrown by hand with a page, unless your advice class handles ResponseStatusException): put the rule on the record, add @Valid, and delete the check." },
            { path: "good_change_status", equals: 200, message: "A good change should still answer 200." },
            { path: "cleaned_up", equals: true, message: "The line couldn't cancel its orders." },
          ],
          hint: "The three methods each need their own @Valid, and OrderRequest and OrderChange each need @Min and @Max on qty.",
          solution: ORDER_REQUEST_FILE_V8 + "\n\n" + ORDER_CHANGE_V8 + "\n\n" + PLACE_SIG_NEW_LINE + "\n" + UPDATE_ORDER_SIG_NEW_LINE,
          example: EXV.r8Orders,
          previousStage: PREVV.r8Orders,
          explain: "Two methods, one rule per record, and the same sentence you had before.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It sends the special a price of 0 and of 1001 (and puts the price back), and asks for a bad sort and for the two good ones. Paste what it copies.",
          command: SPECIAL_AND_SORT,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "has_special", equals: true, message: "You have no special today: add one (Week 9) and run the line again." },
            { path: "special_zero", equals: "special_price must be from 1 to 1000", message: "A special price of 0 should answer exactly  special_price must be from 1 to 1000.  A 200 means the change was not checked (both are needed: @Valid on updateSpecial and the rules on SpecialChange); the search task at the end proves the old check is gone." },
            { path: "special_1001", equals: "special_price must be from 1 to 1000", message: "A special price of 1001 should answer exactly  special_price must be from 1 to 1000." },
            { path: "special_put_back", equals: true, message: "The line couldn't put the special's price back." },
            { path: "sort_bad_status", equals: 400, message: "A bad sort should answer 400." },
            { path: "sort_bad", equals: "sort must be price or name", message: "A bad sort should answer exactly  sort must be price or name.  If it says Validation failed for method … or just Validation failure, the advice has no handler for HandlerMethodValidationException." },
            { path: "sort_bad_keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the five keys." },
            { path: "special_zero_to_a_browser_is_json", equals: true, message: "Asked the way a browser asks, a bad special price came back as an HTML page. That means updateSpecial's own hand-written check still refuses it: put the rule on SpecialChange, add @Valid, and delete the check." },
            { path: "sort_bad_to_a_browser_is_json", equals: true, message: "Asked the way a browser asks, a bad sort came back as an HTML page. Most likely sort's own hand-written check in listSnacks still refuses it: replace it with the @Pattern. If the @Pattern is already there, the advice class has no handler for HandlerMethodValidationException yet." },
            { path: "sort_price_status", equals: 200, message: "?sort=price should still answer 200." },
            { path: "sort_name_status", equals: 200, message: "?sort=name should still answer 200." },
          ],
          hint: "A parameter's rule is @Pattern on the parameter; the exception it throws needs its own handler.",
          solution: SPECIAL_CHANGE_V8 + "\n\n" + SPECIAL_SIG_NEW_LINE + "\n\n" + SORT_PARAM_V8 + "\n\n" + ADVICE_METHOD_PARAMETER,
          example: EXV.r8SpecialSort,
          previousStage: PREVV.r8SpecialSort,
          explain: "A rule on a number, a rule on a word, and the same sentence for each.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It makes eight kinds of refusal (a missing snack, a missing order, a snack in use, a duplicate, a bad body, a bad sort, unreadable JSON, a wrong method) and reads the keys and the status of each. Paste what it copies.",
          command: ONE_SHAPE,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "kutsinta_has_sales", equals: true, message: "Kutsinta has no sale in /api/sales, so there is no wall to see. Add Week 8's test sales for snack 90 and run the line again." },
            { path: "missing_snack_status", equals: 404, message: "A missing snack should answer 404." },
            { path: "browser_missing_snack_is_json", equals: true, message: "Asked the way a browser asks (Accept: text/html,…), a missing snack should come back as JSON. An HTML error page means the advice class has no handler for ResponseStatusException: Spring's own fallback answered." },
            { path: "browser_missing_snack_shape", equals: "timestamp,status,error,message,path", message: "The answer a browser gets for a missing snack should have the five keys too." },
            { path: "missing_snack_message", equals: "No snack with id 99999", message: "A missing snack should say exactly  No snack with id 99999.  If it says 404 NOT_FOUND …, the handler answers e.getMessage() instead of e.getReason()." },
            { path: "missing_order_status", equals: 404, message: "A missing order should answer 404." },
            { path: "conflict_status", equals: 409, message: "Removing a snack that is used should answer 409." },
            { path: "conflict_message", contains: "is used by a sale or a special", message: "The 409 should say  Snack 90 is used by a sale or a special  (you may have added to the sentence in a Week 9 idea: it must still contain those words)." },
            { path: "duplicate_status", equals: 409, message: "A duplicate snack number should answer 409." },
            { path: "duplicate_message", contains: "already exists", message: "The duplicate should say  Snack N already exists  (with the snack's number)." },
            { path: "invalid_body_status", equals: 400, message: "A bad body should answer 400." },
            { path: "invalid_sort_status", equals: 400, message: "A bad sort should answer 400." },
            { path: "unreadable_status", equals: 400, message: "Unreadable JSON should answer 400 (Spring builds it)." },
            { path: "wrong_method_status", equals: 405, message: "A wrong method should answer 405 (Spring builds it)." },
            { path: "all_same_keys", equals: true, message: "Every kind of refusal should have exactly timestamp, status, error, message and path. Check the fields of ApiError, and any handler that answers something else." },
            { path: "kinds_checked", equals: 8, message: "The line should check eight kinds of refusal." },
          ],
          hint: "Every handler answers through reply(), so the keys cannot differ. If one kind differs, a handler builds its own body.",
          solution: ADVICE_V8,
          example: EXV.r8OneShape,
          previousStage: PREVV.r8OneShape,
          explain: "Eight kinds of refusal, five keys, one shape. Nothing here changes what the app answered before: this is the proof that nothing did.",
        },
        {
          goal: "Prove the rules moved. In VS Code press Ctrl+Shift+F and search only the file SnackController.java (put its name in the 'files to include' box). Search for each of these and write the number of results: HttpStatus.BAD_REQUEST, @Valid (with a space after it), @Pattern, '< 1' and '> 20'. For HttpStatus.BAD_REQUEST, '< 1' and '> 20', count only the course's checks in addSnack, updateSnack, placeOrder, updateOrder, updateSpecial and listSnacks, the ones that carry one of these sentences:\n\nname must not be blank\nname must be at most 50 characters\nprice must be from 1 to 1000\nsnack_id must be 1 or more\nqty must be from 1 to 20\nspecial_price must be from 1 to 1000\nsort must be price or name\n\nThen paste ONE line of JSON in this form, replacing each \"N\", quotes and all, with a number (a number has no quotes: for example  \"x\":\"N\"  becomes  \"x\":7):\n\n{\"bad_request\":\"N\",\"valid\":\"N\",\"pattern\":\"N\",\"less_than_1\":\"N\",\"greater_than_20\":\"N\"}",
          checks: [
            { is: "object", message: "This should be one JSON object with five numbers, like the form above." },
            { types: { bad_request: "number", valid: "number", pattern: "number", less_than_1: "number", greater_than_20: "number" }, message: "Every N must be replaced with the number of results your search shows, written as a number without quotes." },
            { path: "bad_request", equals: 0, message: "The HttpStatus.BAD_REQUEST count of SnackController.java does not match what your file holds. Open the results: each is a check thrown by hand, which a rule on a record replaces." },
            { path: "valid", equals: 5, message: "The @Valid (with a space) count does not match your file. Open the results and read which methods carry it (addSnack should carry it from the first validation lesson, updateSnack from the next): every method whose body has rules should." },
            { path: "pattern", equals: 1, message: "The @Pattern count does not match your file. Open the results and see which parameter it is on." },
            { path: "less_than_1", equals: 0, message: "The count of '< 1' does not match your file. Open the results: a comparison like  qty < 1  written by hand is a check a rule should replace." },
            { path: "greater_than_20", equals: 0, message: "The count of '> 20' does not match your file. Open the results: a comparison like  qty > 20  written by hand is a check a rule should replace." },
          ],
          hint: "Do not count a check in another method (for example a guard in a price-only endpoint you made in a make-your-own idea), or a check of your own in these methods (for example one that compares a special price with the usual price): those are yours to keep. Search SnackController.java only (its name in 'files to include'), one term at a time, and read the number of results for each. Look at which methods the @Valid results are on.",
          solution: [ADD_SIG_NEW_LINE, UPDATE_SIG_NEW_LINE, PLACE_SIG_NEW_LINE, UPDATE_ORDER_SIG_NEW_LINE, SPECIAL_SIG_NEW_LINE].join("\n") + "\n\n" + SORT_BRANCH_V8 + "\n\n" + SORT_PARAM_V8,
          example: EXV.r8Search,
          previousStage: PREVV.r8Search,
          explain: "Checks that behave the same from outside can only be proved gone by looking at the code: a search is the proof.",
        },
      ],
    },
    ...lesson8Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four answers",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student put @Min and @Max on qty in OrderRequest and deleted the hand-written check in placeOrder. An order of 0 answers 201 with  \"qty\":0,\"total\":0  and an order is written.",
          "What asks Spring to check the record?",
          mc(
            "What is missing?",
            "@Valid in front of @RequestBody in placeOrder",
            ["@Max(value = 0)", "A restart of MySQL"],
            "The record has the rule; the method has not asked.",
          ),
        ),
        mission(
          "Patient 2. A student's bad sort answers 400, but the message is  Validation failed for method='public java.util.List …listSnacks(…)'. Error count: 1.  Her bad snack answers with the right sentence.",
          "A parameter and a body fail with different exceptions.",
          mc(
            "What is missing?",
            "A handler for HandlerMethodValidationException in the advice class",
            ["@Valid on listSnacks", "@NotBlank on sort"],
            "The class catches the exception of a body, and a parameter throws another.",
          ),
        ),
        mission(
          "Patient 3. A student followed a video and put @Validated on SnackController. A bad sort now answers 500 with  listSnacks.sort: sort must be price or name.",
          "Which of the two checks did the class-level @Validated switch on?",
          mc(
            "What should he do?",
            "Remove @Validated: parameters are checked without it, and with it the failure is a different exception the advice does not handle",
            ["Add @Validated to every method", "Change 500 to 400 in the page"],
            "Observed: 500, with a ConstraintViolationException in the terminal.",
          ),
        ),
        mission(
          "Patient 4. A student's handler for ResponseStatusException answers  e.getMessage().  A missing snack answers  404 NOT_FOUND \"No snack with id 99999\"  and every page shows that whole text.",
          "Which method gives only the sentence you wrote?",
          mc(
            "What should the handler answer?",
            "e.getReason(): only the sentence passed to new ResponseStatusException",
            ["e.getStatusCode()", "e.toString()"],
            "The five keys' message is the sentence, not the exception's description.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When an error's sentence reads oddly, I first check …'.",
          "Patients 2 and 4 give you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own rules for orders",
      intro: "Make the rules your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Keep every checkpoint passing. Ideas: (1) change the largest order from 20 to 10 in both records and both sentences, and read which task tells you, then put it back; (2) add a rule that sort may also be  id,  and see which checkpoint line you would need to add, then put it back; (3) read the reference page about validating controller method parameters and write the difference between a parameter's rule and a body's rule in your own words; (4) write down which of your pages still repeats a rule that the app now makes (look at the forms and at order.js).",
          hint: "Idea 4 is the start of Lesson 9: write what you find before you read on.",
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
    id: "boss-two-inputs",
    title: "⚔️ Boss battle: The Two Doors",
    intro: "The Two Doors are two places a value can come in, and each throws a different exception.",
    boss: { name: "the Two Doors", emoji: "🚪" },
    questions: [
      bq("An order of 0 answered 201 with qty 0 after you put @Min on the record. What was missing?", "@Valid on placeOrder's parameter", ["@Max", "A new table"], "A rule on a record needs a method that asks."),
      bq("Which exception does a failed @Valid on a request body throw?", "MethodArgumentNotValidException", ["HandlerMethodValidationException", "ConstraintViolationException"], "The advice class from Lesson 7 handles it."),
      bq("Which exception does a failed rule on a request parameter (no @Validated) throw?", "HandlerMethodValidationException", ["MethodArgumentNotValidException", "SQLException"], "Observed: it needed its own handler."),
      bq("Where does the sentence for sort come from now?", "From message = on @Pattern, passed on by the advice", ["From the controller's if", "From MySQL"], "The controller holds no check for it."),
      bq("@Validated on the class, with a bad sort, on this Spring Boot:", "Answers 500 with listSnacks.sort: sort must be price or name", ["Answers 400 with the sentence", "Is ignored"], "A ConstraintViolationException the advice does not handle."),
      bq("What does regexp = \"price|name\" allow?", "Exactly the words price and name", ["Any text containing price", "Only numbers"], "The bar means or."),
      bq("A bad quantity for an order that does not exist (PUT /api/orders/99999, qty 21) answers:", "400: the rules run before the lookup", ["404", "200"], "Observed in the checkpoint."),
      bq("Which part of the exception does the 404 handler answer as message?", "e.getReason(), the sentence you wrote", ["e.getMessage()", "The status code"], "getMessage() adds the status and quotes."),
      bq("How many keys does every error answer of your app have?", "Five: timestamp, status, error, message and path", ["Two", "Eight"], "The checkpoint's last-but-one task proved it for eight kinds."),
      bq("Which kinds of refusal are still built by Spring, not by your class?", "Unreadable JSON and a wrong method", ["A missing snack", "A bad quantity"], "They have the same five keys without any code of yours."),
      bq("Why does the advice class build 404 and 409 too?", "So every error your app makes is built in one place", ["Spring cannot", "Pages need it"], "A change to the shape is made once."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of the day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: which checks moved in this lesson, and where does each rule live now?",
      "Which two exceptions can a failed rule throw, and which kind of input does each belong to?",
      "What did @Validated do on your version, and what would you tell a student who read it in a video?",
      "Which kinds of error does your advice class build, and which does Spring build, and how do you know the shape is the same?",
      "Of this lesson's four patients, whose mistake would take you longest to find, and what would you look at first?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Every refusal your app makes now comes out in one shape. Part 2 showed two more pages, and the next lesson asks what happens when more than one thing is wrong.",
  },
};
