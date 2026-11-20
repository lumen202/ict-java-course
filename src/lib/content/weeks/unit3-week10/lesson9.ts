// unit3-week10 · Lesson 9 — Several bad fields at once, and pages that stop repeating the app's rules
//
// With one handler that answers the FIRST failed field, a request with several bad fields gets a different answer from one request to the
// next (V8). The old hand-written app always answered snack_id, then name, then price. Part 1 makes the answer every failed sentence,
// sorted, joined with "; " (V9). Part 2 removes the rules the pages repeat (the min, max and required attributes of five forms, the quantity
// limits of order.js and orders.js), so a person sees the app's own sentences. Stages are named in validation-snippets.ts. Observed on a
// real Spring Boot 4.1.1 + MySQL 8.0 build (2026-11-18):
//  - V8: snack_id 0 + blank name + price 5000, sent ten times in a row: three different answers in one run (price …, name …, snack_id …, in
//    no fixed order; 5 + 4 + 1 in one run, 5/4/1 shape in the next); a name of 60 spaces answers "name must not be blank" or "name must be at
//    most 50 characters" from one request to the next;
//  - V9: the same request answers "name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more" ten times out of ten; two bad
//    fields answer two sentences; one bad field answers its one sentence, unchanged; the update with two bad fields answers both and leaves
//    Kutsinta alone; a name of 60 spaces answers "name must be at most 50 characters; name must not be blank";
//  - V9 without .sorted(): the joined sentences come in five different orders in ten requests;
//  - the pages: five pages have 10 lines with min, max or required (add-snack 3, edit-snack 2, staff 3, special 1, order.html's qty box 1; orders.html's find box keeps its min and required: not a rule of the app); with them,
//    form.requestSubmit() with blank boxes fires no submit event and the line under the form stays empty; order.js's buttons stop at 20
//    and 1 (a script's plus click from 20 stays at 20 and the order is placed for 20); after the edits every page writes the app's
//    sentences (all three on the add and staff pages, both on the edit page, "Sorry: qty must be from 1 to 20" on the order page after
//    plus goes to 21).
// Video (transcript read with yt-dlp 2026-11-18): Shaaban Ebrahim, "Java Tutorial 67: Validation and error handling" (alrhrlOBTmc, 3:48):
// watch 0:41 to 1:55.

import type { DayPlan } from "../../types";
import { lesson9Part2 } from "./lesson9-part2";
import { EXV, PREVV } from "./captured-validation";
import { SEVERAL_BAD, SPACES_TRY, THREE_BAD_FIELDS_TEN_TIMES, THREE_BAD_LIST } from "./validation-commands";
import { mc, mission, paste, bq } from "./helpers";
import { ADVICE_SENTENCES, ADVICE_V9 } from "./validation-snippets";

export const lesson9: DayPlan = {
  day: "Day 5",
  focus: "Several bad fields at once, answered together in a fixed order, and pages that stop repeating the app's rules",
  warmupGame: {
    kind: "quest",
    id: "warmup-which-first",
    title: "🔎 Warm-up: three mistakes in one request",
    intro: "A person can get more than one thing wrong at once. What should the app say?",
    missions: [
      mission(
        "Think about add-snack.html. A person types snack number 0, leaves the name empty and types a price of 5000. Three rules are broken. Your advice class answers the first failed field it is given. Write which sentence you expect, and why you cannot be sure.",
        "Your handler takes get(0) from a list Spring builds. Who decides the order of that list?",
        mc(
          "Should the answer name only the first mistake, or all of them?",
          "All of them: the person would otherwise fix one, send again, and meet the next, one at a time",
          ["Only the first, to keep it short", "None: a 400 is enough"],
          "Telling someone everything that is wrong at once saves them several trips.",
        ),
      ),
      mission(
        "Before Lesson 6 your hand-written checks were in a fixed order in the method: snack_id, then name, then price, so the answer to that request was always the same. After Lessons 6 to 8 the answer comes from a list. A request that answers differently each time it is sent is awkward for a page and for a checkpoint. Which is worse for a person?",
        "Imagine pressing Add twice with the same boxes and reading two different sentences.",
        mc(
          "Why is an answer that changes between identical requests a problem?",
          "Nobody can learn from it or test it: the same input should give the same output",
          ["It makes the app slower", "It is against the law of Spring"],
          "A fixed order, or all the sentences together in a fixed order, makes the answer a fact you can check.",
        ),
      ),
      mission(
        "The pages repeat some rules too. Open localhost:8080/add-snack.html and try to press Add snack with the Name box empty. Write what happens. Then think: if the page stops a blank name, will the person ever read the app's sentence for it?",
        "The browser stops the form before any request is sent.",
        mc(
          "If a page already refuses a blank name, what happens to the app's sentence for it?",
          "Nobody reads it, and the page and the app now each hold a copy of the rule that can drift apart",
          ["Nothing, and that is fine", "The page shows it twice"],
          "A rule in two places can be changed in one and forgotten in the other. Part 2 removes the page's copies.",
        ),
      ),
    ],
  },
  videos: [
    {
      title: "Java Tutorial 67: Validation and error handling (Shaaban Ebrahim)",
      youtubeId: "alrhrlOBTmc",
      length: "3:48",
      practice: {
        intro:
          "Watch 0:41 to 1:55: a request record with annotations, @Valid on the request body, and then the answer, which says bad request and nothing else, and a handler that lists every field that is wrong with a message. Stop at 1:55. Skip the rest: he turns every error into a ProblemDetail (a standard format with a title and a map of fields), which is not the shape your pages read, and the part about custom exceptions and a safety net comes later in this course if at all. His answer is a map of field to message; yours keeps the five keys and puts all the sentences in message.",
        steps: [
          "Write in notes.md: he says the answer should tell the client which field and what is wrong. Which one of his two ideas does your answer do: a list of fields, or all the sentences in one message?",
          "Write: why would a web form like to know which sentence belongs to which box, and what do your sentences already tell you?",
        ],
        note: "His answer has a different shape (a map). Yours must keep the shape every page already reads. Both tell the person everything that is wrong.",
      },
    },
  ],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: all the sentences, in a fixed order",
      intro:
        "You will see the problem with your own eyes, fix it in the advice class, and prove the answers that were fine have not changed. Restart after every change to a .java file. Every console line removes what it makes.",
      missions: [
        mission(
          "See it. Open localhost:8080/menu.html, press F12 → Console and run this line. It sends the same bad snack (number 0, a blank name, price 5000) ten times and prints each answer on its own line:\n\n" +
            THREE_BAD_LIST +
            "\n\nWrite how many different sentences came back, and which ones.",
          "More than one: the sentences are the three rules' (name, price and snack_id), in no fixed order, and a different one comes back from one request to the next. Your handler takes the first one Spring lists, and Spring does not promise an order.",
          mc(
            "Why does the same request get different answers?",
            "get(0) takes the first failed field of a list whose order Spring does not fix",
            ["MySQL answers differently each time", "The page changes the request"],
            "The old hand-written checks were in a fixed order in the method. A list from Spring is not.",
          ),
        ),
        mission(
          "A name that breaks two rules. Run this line twice and write both answers. A name of sixty spaces is blank and is also longer than 50:\n\n" +
            SPACES_TRY,
          "The two answers can differ: name must not be blank in one and name must be at most 50 characters in the other. Both rules on one field fail, and only one is reported.",
          mc(
            "A name of sixty spaces breaks two rules of one field. What does the handler report?",
            "Only one of them, and not always the same one",
            ["Both, sorted", "Neither"],
            "That is the same problem in a smaller place: a list read at position 0.",
          ),
        ),
        mission(
          "Fix it in ApiErrors.java. Add the four imports  java.util.stream.Collectors,  java.util.stream.Stream,  org.springframework.context.MessageSourceResolvable  and  org.springframework.validation.FieldError,  this helper under reply():\n\n" +
            ADVICE_SENTENCES +
            "\n\nand change the two lines that took get(0) so that they hand every sentence to the helper:\n\n" +
            "String message = together(e.getBindingResult().getFieldErrors().stream().map(FieldError::getDefaultMessage));\n\n" +
            "String message = together(e.getAllErrors().stream().map(MessageSourceResolvable::getDefaultMessage));\n\n" +
            "The first is in the handler for a body, the second in the handler for a parameter. .sorted() puts the sentences in alphabetical order, so the answer is always the same, and Collectors.joining(\"; \") puts them in one text. Restart and run the ten-times line again. Write what you see.",
          "All ten lines are now the same:  name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more.  The sentences start with the name of their field, so they come in alphabetical order of the field name, the same every time.",
          mc(
            "What does .sorted() do here?",
            "It puts the sentences in a fixed order, so the same request always gets the same answer",
            ["It makes the answer shorter", "It checks the rules again"],
            "Without it the joined sentences came in five different orders in ten requests when we tried it.",
          ),
        ),
        mission(
          "The answers that were fine must not change. Run the line from the sixty-spaces mission again, then run this line, which sends three bad snacks (three, two and one bad fields) and a bad update. Write each answer:\n\n" +
            SPACES_TRY +
            "\n\n" +
            SEVERAL_BAD,
          "Three bad fields: all three sentences. Two: two. One: just its sentence, as before. The update with two bad fields gives both and leaves Kutsinta alone. A name of sixty spaces now gives  name must be at most 50 characters; name must not be blank.",
          mc(
            "What happens to a request with ONE bad field?",
            "Nothing new: its one sentence, exactly as before",
            ["It gets a semicolon at the end", "It becomes a 500"],
            "joining with one sentence is that sentence. From Lesson 7 on, every earlier checkpoint reads single sentences, so none of them changes.",
          ),
        ),
        mission(
          "Compare. After Part 1 your ApiErrors.java should look like this (line 1 is your own package line; blank lines and the order of the imports do not matter):\n\n" + ADVICE_V9,
          "Common differences: .sorted() missing (the order changes from request to request); the parameter's handler left on get(0); a missing import (a red method name).",
        ),
        paste(
          "Write Part 1 into notes.md: what the same request answered before the fix and why, what it answers now, what .sorted() is for, and what a request with one bad field answers.",
          "In your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-several-bad",
      title: "🧪 Part 1 · Checkpoint: everything that is wrong, always the same",
      intro:
        "Each task runs one line in the console of a page of YOUR app (localhost:8080). They send bad snacks and change nothing. Before Part 1 the same request gets a different sentence from one request to the next.",
      tasks: [
        {
          goal: "Open localhost:8080/menu.html, press F12 → Console, and run this line. It sends the same snack with three bad fields ten times and compares the answers. Paste what it copies.",
          command: THREE_BAD_FIELDS_TEN_TIMES,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "asked", equals: 10, message: "The line should have asked ten times." },
            { path: "has_all_three", equals: true, message: "The answer should contain all three sentences: name, price and snack_id. If it holds only one, the handler still answers just the first error Spring lists: make it answer every one." },
            { path: "distinct_answers", equals: 1, message: "The same request gets different answers. Once every sentence is joined, sort them first: .sorted()." },
            { path: "always_the_same", equals: true, message: "The ten answers should be identical." },
            { path: "answer", equals: "name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more", message: "The answer should be the three sentences, sorted, joined with a semicolon and a space." },
          ],
          hint: "Collectors.joining(\"; \") joins with a semicolon and a space. .sorted() before it.",
          solution: ADVICE_SENTENCES + "\n\n" + "String message = together(e.getBindingResult().getFieldErrors().stream().map(FieldError::getDefaultMessage));\n\nString message = together(e.getAllErrors().stream().map(MessageSourceResolvable::getDefaultMessage));",
          example: EXV.r9Ten,
          previousStage: PREVV.r9Ten,
          explain: "Three mistakes, one answer, the same every time.",
        },
        {
          goal: "Run this line on a localhost:8080 page. It sends snacks with three, two and one bad fields and a bad update to Kutsinta. Paste what it copies.",
          command: SEVERAL_BAD,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "three_bad", equals: "name must not be blank; price must be from 1 to 1000; snack_id must be 1 or more", message: "Three bad fields should answer all three sentences, sorted." },
            { path: "two_bad", equals: "name must not be blank; price must be from 1 to 1000", message: "Two bad fields should answer both sentences, sorted." },
            { path: "one_bad", equals: "price must be from 1 to 1000", message: "One bad field should answer just its sentence, as before." },
            { path: "update_two_bad", equals: "name must not be blank; price must be from 1 to 1000", message: "An update with two bad fields should answer both sentences, sorted." },
            { path: "update_status", equals: 400, message: "A refused update should answer 400." },
            { path: "kutsinta_left_alone", equals: true, message: "A refused update changed Kutsinta. Nothing should be written when a rule fails." },
            { path: "cleaned_up", equals: true, message: "The line couldn't remove a snack it made. Remove snack 0 and snack 20999 in SQLTools." },
          ],
          hint: "The handler for a body and the handler for a parameter both hand their sentences to the helper.",
          solution: ADVICE_V9,
          example: EXV.r9Several,
          previousStage: PREVV.r9Several,
          explain: "The more that is wrong, the more the answer says, and a single mistake is exactly what it always was.",
        },
      ],
    },
    ...lesson9Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lesson, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student joined the sentences with \"; \" but did not sort them. His page shows the three sentences, but in a different order each time the form is sent.",
          "Which order does Spring give the list in?",
          mc(
            "What is missing?",
            ".sorted() before the join: without it the order is whatever Spring happened to build",
            ["A bigger separator", "A second @NotBlank"],
            "We saw five different orders in ten requests.",
          ),
        ),
        mission(
          "Patient 2. A student's name rule has two annotations, @NotBlank and @Size(max = 50). A name of sixty spaces breaks both. Before the fix her app said either one, and now it says  name must be at most 50 characters; name must not be blank.  She says the app used to say only blank.",
          "What did the hand-written checks do with a name that was both?",
          mc(
            "Is the new answer wrong?",
            "No: it names both rules a sixty-space name breaks; the old app named only the first it tried",
            ["Yes: it must say blank only", "Yes: the semicolon is wrong"],
            "A real difference, and a better answer. Notice it, write it down, and decide it on purpose.",
          ),
        ),
        mission(
          "Patient 3. A student removed the rules from the add page, but forgot  required  on the Name box. Pressing Add snack with an empty name shows nothing at all under the form.",
          "Who refused the request, and did the app ever get it?",
          mc(
            "Why is the line under the form empty?",
            "The browser's own check stopped the form, so no request was sent and the app never answered",
            ["The app answered with an empty message", "The sentence is hidden by CSS"],
            "Observed: the form's submit never fired. A leftover required keeps a rule in the page.",
          ),
        ),
        mission(
          "Patient 4. A student removed the limits from the order page's HTML but not from order.js. Pressing the plus button at 20 does nothing, so a quantity of 21 is never sent and a person never reads the app's sentence.",
          "Look for the lines in order.js that stop the button.",
          mc(
            "What is wrong?",
            "order.js still stops the plus button at 20: a second copy of the app's rule, in a script",
            ["The app is stopping it", "The number box has a maximum"],
            "Observed: from 20 the plus click leaves 20 and the order is placed for 20.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a person never sees the app's sentence, I first check whether the page …'.",
          "Patients 3 and 4 give you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own sentences",
      intro: "Make the answer your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Keep every checkpoint passing. Ideas: (1) change the separator from \"; \" to \", \" and read which checkpoint line tells you; then put it back; (2) write in notes which sentence a web form could put next to each box if the answer had a separate key for every field, and which of your five keys you would have to give up to add one; (3) make a name of sixty spaces answer only one sentence on purpose, and write why you would or would not; (4) read the page of the reference about MethodArgumentNotValidException and list three things it gives you besides the field errors.",
          hint: "Idea 2 is about the shape every page reads: adding a key is safe, renaming one is not.",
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
    id: "boss-many-wrong",
    title: "⚔️ Boss battle: The Many Mistakes",
    intro: "The Many Mistakes arrive together. Answer them all, always in the same order.",
    boss: { name: "the Many Mistakes", emoji: "🌀" },
    questions: [
      bq("Why did the same bad request get different answers with get(0)?", "Spring does not fix the order of the failed fields it lists", ["MySQL changed", "The page changed the request"], "Observed: three different sentences in ten requests."),
      bq("What does .sorted() do to the sentences?", "Puts them in alphabetical order, so the answer is always the same", ["Removes duplicates", "Makes them shorter"], "The sentences start with the name of their field."),
      bq("What does Collectors.joining(\"; \") do?", "Puts all the sentences into one text, separated by a semicolon and a space", ["Sorts them", "Counts them"], "One message, several sentences."),
      bq("A request with ONE bad field answers:", "Its one sentence, exactly as before", ["Its sentence with a semicolon", "A 500"], "Joining one sentence is that sentence."),
      bq("Which answer does a name of sixty spaces get now?", "name must be at most 50 characters; name must not be blank", ["name must not be blank", "No answer"], "Two rules of one field, both reported."),
      bq("Why must the answer keep the five keys even with several sentences?", "Every page reads message from the usual shape", ["JSON needs five keys", "Spring checks"], "Several sentences go into the one message."),
      bq("A form with required on the Name box and a blank name:", "The browser stops the form and the app never sees the request", ["The app answers 400", "The page writes the sentence"], "Observed: the line under the form stays empty."),
      bq("Why take min, max and required out of the pages?", "So the rule exists once, in the app, and the person reads its sentence", ["They are slow", "HTML forbids them"], "Anything can send a request, so the app must hold the rule; a page's copy can drift."),
      bq("What stops order.js's plus button at 20 before the fix?", "Lines in order.js that check the number", ["The app", "The CSS"], "A second copy of the app's rule."),
      bq("After the edits, what does the order page write for a quantity of 21?", "Sorry: qty must be from 1 to 20, the app's own sentence", ["Nothing", "Order 21: …"], "Observed on the order page."),
      bq("A rule is now written where?", "Once, on the record or the parameter it checks, with its sentence", ["In every page", "In the table"], "The pages pass on what the app says."),
    ],
  },
  practice: {
    intro: "Exit ticket: write your answers to these in notes.md. You will paste them into the turn-in box at the end of the day, together with the exit ticket of Lesson 10.",
    steps: [
      "In your own words: what was the problem with get(0), and what does the answer look like now?",
      "What did you see on the pages before and after removing their rules, and why does it matter that the app is the only place the rule lives?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What did a name of sixty spaces answer before and after, and is the new answer better or just different?",
      "What would you tell a classmate who says the page should check the price too, because it is faster?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "The app tells a person everything that is wrong, in a fixed order, and no page repeats a rule. The last lesson audits the whole site.",
  },
};
