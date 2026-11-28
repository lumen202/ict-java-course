// unit3-week11 · Lesson 4 (no video) — The writes: which requests are public, which need a sign-in, the rule table in the wall
//
// Stages (login-snippets.ts): L4A = trap (every POST, PUT and DELETE needs a sign-in except login and logout, so a customer cannot order), L4 = the rule table
// (`whoMay(method, path)`: "anyone" or "signed in"; a read is GET, HEAD or OPTIONS; the last line: a read nobody named is open, any other method nobody named needs a sign-in; the course's own
// POST /api/orders, /api/login and /api/logout are named and stay open), L4B = trap (the last line is `return "anyone";`: a write nobody named stays open). Part 2 is in lesson4-part2.ts. Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (rig):
//  - L4A: a signed-out POST /api/orders -> 401 "Sign in first" (menu still readable);
//  - L4: signed out, the reads (menu, one snack, special, info, sales, orders) are all open, a deliberate first cut: of these only GET /api/orders (and /{id}) is read by orders.html/orders.js and GET /api/sales by ledger.html/ledger.js (checked in Week 8 and 10's page constants), not by a customer page; POST /api/orders is open (qty 0 reaches Week 10's own 400);
//    POST /api/snacks, PUT/DELETE /api/snacks/{id}, PUT /api/snacks/{id}/available, PUT /api/special, PUT/DELETE /api/orders/{id} -> 401 "Sign in first" in the five keys;
//  - the wall answers before validation and before a lookup: a signed-out PUT /api/snacks/90 with {} is 401 (not 400), DELETE /api/snacks/99999 is 401 (not 404);
//  - a customer's order, then a signed-in cancel: 201, then 204;
//  - GET /api/orders, /api/sales and every other read stay public (a deliberate first cut, not a claim that a customer page needs them: orders.js reads GET /api/orders and GET /api/orders/{id}, ledger.js reads GET /api/sales; the checkpoint line reads GET /api/orders, never /api/sales); only the writes need a sign-in;
//  - L4: a signed-out PUT/POST/DELETE to an address nobody built (PUT /api/nothing-here) is 401, before Spring's 404 (the static resource handler counts as a handler); HEAD and OPTIONS follow GET for the same path
//    (HEAD /api/snacks 200, HEAD /api/summary 401); L4B answers that PUT with a non-401 status;
//  - the wall does not see an address Spring did not map as a handler: DELETE /api/snacks (no id) and POST /api/info are 405 signed out, exactly as before.

import type { DayPlan } from "../../types";
import { lesson4Part2 } from "./lesson4-part2";
import { EXL, PREVL } from "./captured-login";
import { CUSTOMER_ORDERS, RESTART_NOTE, RULES_SIGNED_OUT, SIGN_IN_REFUSED_NOTE } from "./login-commands";
import { bq, mc, mission, paste } from "./helpers";
import { codeBlock } from "@/lib/task-text";
import { AUTH_WALL_V4, AUTH_WALL_V4A } from "./login-snippets";

export const lesson4: DayPlan = {
  day: "Day 2",
  focus: "The writes: a customer can still read the menu and order, only staff can add, change and remove, and the rule table lives in the wall",
  warmupGame: {
    kind: "quest",
    id: "warmup-who-may-write",
    title: "🔎 Warm-up: who may change the canteen?",
    intro: "A wall that only guards the staff reads leaves every write open: anybody who finds POST /api/snacks can add a snack. Decide who may do what before you code.",
    missions: [
      mission(
        "A customer orders two snacks. A cashier changes the quantity of an order. The owner adds a new snack and changes the price of another. Think about which of those three a stranger must be able to do.",
        "Think about who each of the three is, and which of them could have an account.",
        mc(
          "Which of these must a stranger (nobody signed in) be able to do?",
          "Place an order: that is what a customer does",
          ["Add a snack", "Change a snack's price"],
          "Reading the menu and ordering are for everybody. Changing the canteen is for staff.",
        ),
      ),
      mission(
        "A simple rule comes to mind: every POST, PUT and DELETE needs a sign-in, because they write. Think about POST /api/orders.",
        "Look at POST /api/orders: who sends it, and could that person have signed in?",
        mc(
          "What is wrong with the rule 'every write needs a sign-in'?",
          "Ordering is a write too, so customers could not order",
          ["Nothing, it is a good rule", "It would block the menu"],
          "You will build that rule first and watch a customer fail.",
        ),
      ),
      mission(
        "Where should the rules be written down: one table of 'who may do what', or an if in every method?",
        "Lesson 3 already put one wall in front of the controllers.",
        mc(
          "Why a single table of rules in the wall?",
          "You can read all of it in one place and see at a glance what is open, which is exactly what you check before you hand the app over",
          ["Spring needs it", "It is shorter than anything else"],
          "A rule hidden in forty methods can only be found by reading forty methods.",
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
      title: "🛠️ Part 1 · Real lab: the rule table, built twice",
      intro:
        "You will change AuthWall.java twice. The first version is a simple rule that locks the customers out; the second is a table. Restart after every change to a .java file. The lines you run send their requests WITHOUT your cookie (except for cleaning up), so you can stay signed in. Anything they send that a wrong app could write is an empty body.",
      missions: [
        mission(
          "Predict. Write your rule table in notes.md before you read on: for each of these write 'anyone' or 'signed in': GET /api/snacks, GET /api/special, POST /api/orders, PUT /api/orders/5, DELETE /api/orders/5, POST /api/snacks, PUT /api/snacks/90, DELETE /api/snacks/90, PUT /api/snacks/90/available, PUT /api/special, DELETE /api/special. Then add one more line: a PUT to an address that nobody has built yet (for example PUT /api/nothing-here). Who should be able to use it?",
          "For each address ask who sends it: a customer, or someone who runs the canteen. For the last line, think about what you would want to happen on the day you add a new write and forget to tell the wall about it.",
          mc(
            "Which of these are open to anyone?",
            "GET /api/snacks, GET /api/special and POST /api/orders",
            ["PUT /api/orders/5 and DELETE /api/orders/5", "POST /api/snacks and PUT /api/special"],
            "Everything else on the list changes the canteen or an order that already exists: it needs a sign-in, DELETE /api/special too. A write to an address nobody has named should need a sign-in as well: it is safer to refuse by default and open on purpose. The next lesson tells staff apart from managers.",
          ),
        ),
        mission(
          "The first rule. Replace AuthWall.java with this version and restart. It keeps the staff reads walled and adds the simple rule: every method that is not a GET needs a sign-in, except login and logout:\n\n" +
            codeBlock(AUTH_WALL_V4A) +
            "\n\nRead whoMay(method, path). It answers a plain word, \"signed in\" or \"anyone\", and preHandle only checks the people who are not allowed to be strangers.",
          "WebConfig stays as it was. Only AuthWall.java changes.",
          mc(
            "In this first version, what does a stranger get for POST /api/orders?",
            "A 401: whoMay says 'signed in' for it, because it is a POST and POST is not login or logout",
            ["Through: orders are special, so whoMay says 'anyone'", "It depends on the quantity"],
            "The function has no idea what an order is. It only knows methods and paths.",
          ),
        ),
        mission(
          "Find the mistake. The restart signed you out, so open localhost:8080/login.html and sign in as owner first (the first rule leaves the sign-in itself open). Then, on any page of your app, press F12 → Console and run this line. It orders one Kutsinta as a customer (with no cookie) and cancels the order again as you, so nothing is left behind:\n\n" +
            CUSTOMER_ORDERS +
            "\n\nWrite customer_order_status.",
          "Read customer_order_status. If the line says to sign in on login.html first, sign in at localhost:8080/login.html, come back to this page and run it again.",
          mc(
            "What did the customer get?",
            "401: the first rule treats an order as staff work, so customers cannot order",
            ["201, the order was made", "404"],
            "That is exactly the mistake from the warm-up. The canteen would be closed to customers.",
          ),
        ),
        mission(
          "The rule table. Replace AuthWall.java with this version and restart. whoMay now says, path by path and method by method, who may do what:\n\n" +
            codeBlock(AUTH_WALL_V4),
          "Keep your own package line at the top.",
        ),
        mission(
          "Read whoMay. The first line asks whether the method is a read: GET, HEAD and OPTIONS only look, they never change anything. A read of the snacks and the special is open, every other method on them needs a sign-in, the orders have their own lines, and login, logout and a customer's order are open by name.",
          "Look at the first line of whoMay first, then at the order of the lines below it.",
        ),
        mission(
          "Read the line  path.startsWith(\"/api/orders/\") && !read.  It has a slash at the end of /api/orders/. That is what keeps POST /api/orders (no slash) open and walls PUT and DELETE on one order. POST /api/orders is also named in the line after it, so it stays open on purpose.",
          "If an order is refused for a customer, check the slash after orders in that line.",
          mc(
            "Why does POST /api/orders stay open while PUT /api/orders/5 needs a sign-in?",
            "The rule asks for /api/orders/ with a slash, which only addresses one existing order; placing a new one has no slash",
            ["POST is always open", "Orders are numbered"],
            "A customer places an order. Changing or cancelling an order that already exists is staff work.",
          ),
        ),
        mission(
          "The last line. Read the very last line of whoMay:  return read ? \"anyone\" : \"signed in\";.  It answers for every address that no line above names: a read of it is open, and any other method (POST, PUT, DELETE and the rest) needs a sign-in. So a write address that you built yourself in an earlier idea, for example a PUT under /api/info or /api/sales, is already walled the moment you restart, without a line of its own. If you ever want a stranger to be able to use one of them, you must name it above that line.",
          "Read the last line out loud: it has two words in it. Which one is for a read, and which one is for everything else?",
        ),
        mission(
          "Now answer for two addresses: one you built yourself, such as a PUT under /api/info, and one nobody built at all.",
          "Look at the last line of whoMay: which word does a write get when no line above names it? Think about a table that ended in  return \"anyone\";  instead: which writes would stay open?",
          mc(
            "What does a stranger get for a PUT to an address that no line of the table names?",
            "A 401: the last line says a write nobody named needs a sign-in, so your own extra write addresses are walled too",
            ["It is open, because nobody named it", "It is open until you add a line for it"],
            "The table refuses by default and opens on purpose. The wall is asked even when no controller has the address, so a stranger gets 401 for a write to an address that does not exist. A method that an address does not support at all (a DELETE on /api/snacks with no number, say) never reaches the wall: Spring itself answers 405.",
          ),
        ),
        mission(
          "Prove the table. Run this line. It sends, with no cookie, four reads, a customer's order with quantity 0, one request for each write, and one write to an address nobody built, PUT /api/nothing-here. The ones that could write carry an empty body or point at something that does not exist:\n\n" +
            RULES_SIGNED_OUT +
            "\n\nWrite which answers are true and which are false.\n\nOne request is deliberately not sent: DELETE /api/special. On a wrong app it would remove the real special, so no line sends it. Read the rule instead: the line for /api/special says that every method but a read needs a sign-in, and DELETE is one of them.",
          "Read each key's name: it says what it expects. If one is false, find the line of whoMay that decides that address; the last line decides every address that no other line names.",
          mc(
            "Why is a signed-out PUT /api/snacks/90 with an empty body a 401 and not a 400?",
            "The wall answers before the controller's rules: a stranger is refused before anything is checked",
            ["Because the snack is missing", "Because the body is valid"],
            "That order is useful: a refused write tells a stranger nothing about what exists. 401 comes before 400 and before 404.",
          ),
        ),
        mission(
          "A real customer. The restart signed you out again: sign in as owner at localhost:8080/login.html, then run the order line again:\n\n" +
            CUSTOMER_ORDERS +
            "\n\nWrite customer_order_status and customer_order_cleaned_up.",
          "The line orders the way a customer would, with no cookie, and then cancels that order with yours. If your app answers a 400 here because of a rule of its own from an earlier week, for example orders outside opening hours, ask yourself whether the wall can be the reason.",
          mc(
            "What did the customer get this time?",
            "201: the order was made, and the signed-in cancel then removed it",
            ["401", "404"],
            "The wall now knows the difference between a customer's order and staff work.",
          ),
        ),
        mission(
          "Two reads stay open on purpose: GET /api/orders (orders.html reads it through orders.js, and one order by number too) and GET /api/sales (ledger.html reads it through ledger.js). Lesson 3 walled GET /api/summary because the totals are for staff, yet anybody who types /api/orders in the address bar can read every order and add them up. The table walls the address, not the numbers behind it. (orders.html already sends a signed-out visitor to the sign-in page, because its script also asks for the walled summary: a page that hides itself is still not the wall.)",
          "Read the lines of whoMay again and look for /api/orders and /api/sales in them: which lines name them, and which line decides the rest?",
        ),
        mission(
          "This first cut is honest about that: you decide, as the owner, whether the orders should be hidden too. The activity called Your own rule table, near the end of this lesson, lets you wall one of them and see what each page shows a visitor.",
          "The table is code you wrote, so you can change what it says: the owner of the shop decides which reads are open. Nothing is broken until the table says something you did not mean.",
          mc(
            "Why can a stranger still read GET /api/orders?",
            "This lesson's table leaves it open on purpose, as a first cut: the wall does what the table says, and the owner can change the table",
            ["The wall is broken", "Orders are not data"],
            "Decide for each address: who may do it? Then the table says it.",
          ),
        ),
        mission(
          "Compare. After Part 1 your AuthWall.java should look like this (line 1 is your own package line; blank lines and the order of the imports do not matter). WebConfig.java did not change:\n\n" +
            codeBlock(AUTH_WALL_V4),
          "Common differences: the slash after /api/orders/ missing, a prefix cut short (/api/snack with no s: it still matches every /api/snacks address, but it also catches any other address that begins that way), or the staff reads forgotten.",
        ),
        paste(
          "Write Part 1 into notes.md: your predicted rule table and where it differed from the real one, why the first rule locked customers out, how the table is read, and why 401 comes before 400.",
          "Write one line for each thing in the list. The table you predicted and the lines you ran in the lab are where the answers are.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-the-rules",
      title: "🧪 Part 1 · Checkpoint: who may do what",
      intro:
        "Each task runs one line in the console of a page of YOUR app. The first sends its requests without your cookie. The second needs you signed in only to cancel the test order it makes. Nothing in them can write on a wrong app except one customer order, which the second line cancels.",
      tasks: [
        {
          goal: "Open localhost:8080/login.html (the sign-in page stays where it is when you are signed out, and staff.html would send you away), press F12 → Console, and run this line. It asks, as a stranger, for four reads, a customer's order with quantity 0, one request for each write that belongs to staff, and one write to an address nobody built. Paste what it copies.",
          command: RULES_SIGNED_OUT,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reads_stay_open", equals: true, message: "A stranger must be able to read the menu, the special, the info and the orders. One of them answered 401: the wall guards a read it should leave open." + RESTART_NOTE },
            { path: "customer_order_reaches_its_own_check", equals: true, message: "A customer's order with quantity 0 should reach Week 10's own 400, not be stopped by the wall: POST /api/orders is open to everybody. Check the slash after /api/orders/ in the rule." + RESTART_NOTE },
            { path: "add_refused", equals: true, message: "A stranger's POST /api/snacks should be 401. The wall is not guarding adding a snack." + RESTART_NOTE },
            { path: "edit_refused", equals: true, message: "A stranger's PUT /api/snacks/90 should be 401, before any rule about the body. The wall is not guarding editing a snack." + RESTART_NOTE },
            { path: "remove_refused", equals: true, message: "A stranger's DELETE /api/snacks/99999 should be 401, not 404: the wall answers before the controller looks anything up." + RESTART_NOTE },
            { path: "available_refused", equals: true, message: "A stranger's PUT /api/snacks/90/available should be 401: it is under /api/snacks, and only the GET is open." + RESTART_NOTE },
            { path: "special_refused", equals: true, message: "A stranger's PUT /api/special should be 401." + RESTART_NOTE },
            { path: "order_change_refused", equals: true, message: "A stranger's PUT /api/orders/99999 should be 401: changing an existing order is staff work." + RESTART_NOTE },
            { path: "order_cancel_refused", equals: true, message: "A stranger's DELETE /api/orders/99999 should be 401: cancelling an order is staff work." + RESTART_NOTE },
            { path: "unknown_write_refused", equals: true, message: "A stranger's PUT /api/nothing-here (an address nobody built) should be 401. The last line of whoMay lets a write that no line names go through: it should be  return read ? \"anyone\" : \"signed in\";." + RESTART_NOTE },
            { path: "refusal_keys", equals: "timestamp,status,error,message,path", message: "The refusals should have the five keys of every error of your app." + RESTART_NOTE },
          ],
          hint: "Compare your whoMay with the table you made in the lab, line by line: which methods and addresses get anyone, and which get signed in? Look hard at the last line, and at the slash in /api/orders/.",
          solution: AUTH_WALL_V4,
          example: EXL.r4Rules,
          previousStage: PREVL.r4Rules,
          explain: "Strangers read and order; every write that belongs to staff, and every write nobody named at an address the app can reach, is a 401 before anything else is asked.",
        },
        {
          goal: "Sign in, then run this line on a page of your app. It places an order for Kutsinta as a stranger (no cookie), then cancels it as you, so nothing is left. Paste what it copies.",
          command: CUSTOMER_ORDERS,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "signed_in", equals: true, message: "Sign in on localhost:8080/login.html first: the line needs you only to cancel its test order. Then run it again." + SIGN_IN_REFUSED_NOTE },
            { path: "customer_order_passed_the_wall", equals: true, message: "The wall stopped a customer's order (401 or 403). It must not: POST /api/orders stays open. Any other answer, for example a 400 from a rule of your own such as opening hours, is not the wall's doing and is fine here." + RESTART_NOTE },
            { path: "customer_order_cleaned_up", equals: true, message: "The line could not cancel its test order. Remove the newest order of Kutsinta from the orders board." },
          ],
          hint: "Read your rule for orders character by character and compare it with the address a customer posts an order to: does that address reach the rule?",
          solution: AUTH_WALL_V4,
          example: EXL.r4Customer,
          explain: "A customer can still order. This is the check that stays true in every later lesson.",
        },
      ],
    },
    ...lesson4Part2,
    {
      kind: "quest",
      id: "error-clinic-2",
      inline: true,
      title: "🩺 Error clinic: four students, four rule tables",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student's rule says every method that is not a GET needs a sign-in. A friend who is not signed in tries to order and gets 401 Sign in first.",
          "Which POST is a customer's?",
          mc(
            "What is wrong?",
            "The rule locks every write, ordering included: POST /api/orders must be open and only the staff writes walled",
            ["The friend is not a customer", "The menu is private"],
            "The first version of this lab did exactly that, and the order line showed it.",
          ),
        ),
        mission(
          "Patient 2. A student wrote  path.startsWith(\"/api/orders\") && !method.equals(\"GET\")  without the slash. Staff can cancel orders, but customers can no longer place one.",
          "Does /api/orders start with /api/orders?",
          mc(
            "What is wrong?",
            "Without the slash the rule also matches POST /api/orders itself: add the slash so it only matches an address of one order",
            ["Nothing: staff can cancel", "The method should be PUT"],
            "One character in a rule can lock out every customer. Your order line catches it.",
          ),
        ),
        mission(
          "Patient 3. A student added staff-bar.js to the CUSTOMER's order page as well, so every visitor sees who is signed in. Every customer who opens it is sent to the sign-in page.",
          "What does the bar ask the app when it opens, and what does a stranger get?",
          mc(
            "Why are customers sent to the sign-in page?",
            "The bar asks GET /api/me, a stranger gets 401, and api.js sends every 401 to login.html: the bar belongs on staff pages only",
            ["The bar locks the order button", "The customer's browser blocked it"],
            "Only the staff pages load staff-bar.js. A page for strangers must not.",
          ),
        ),
        mission(
          "Patient 4. A student sees that a stranger can open /api/orders in the address bar and read every order. She says the wall is broken.",
          "What does this lesson's rule table say about reads?",
          mc(
            "Is the wall broken?",
            "No: this lesson's table leaves GET /api/orders open on purpose, as a first cut. The wall does what the table says. The page that reads it is orders.html, and the table can be changed if the shop wants the orders hidden",
            ["Yes: orders must never be read", "Yes: the wall has no rule at all"],
            "Decide for each address: who may do it? Then the table says it. That decision is yours as the owner of the shop.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'Before I wall a method, I ask …'.",
          "Patients 1 and 2 give you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own-2",
      inline: true,
      title: "✨ Your own rule table",
      intro: "Make the table your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) wall ONE of GET /api/orders or GET /api/sales in whoMay and restart. Then open orders.html and ledger.html while signed out (a private window is signed out too), and write what each page shows a visitor and why. Put it back afterwards: take your extra rule out again, for each address you walled, and restart, because the table must end exactly as in the step called \"Compare\" of the Part 1 lab (the checkpoint reads GET /api/orders as open, and later lessons need both reads open); (2) add your own endpoint from an earlier make-your-own idea to the table, and write which of the two words it gets; (3) draw your rule table on a page of notes.md as three columns: the method, the path, who; (4) write what happens to the table if you add a new controller later and forget to add it to whoMay: what does a stranger get for its reads, and what for its writes?",
          hint: "Idea 1: the table leaves both reads open as a first cut. Look in orders.js and ledger.js for which page reads which address, and add your rule as a new line of whoMay, answering \"signed in\" for a read of that address. The lines are read from the top and the first one that matches decides, so where the new line goes matters. For GET /api/orders, put it BEFORE the line that names /api/orders (the one that answers \"anyone\" for the orders, sign-in and sign-out addresses): a line below that one is never reached for that address, and the read stays open. For GET /api/sales no line names it, so just above the last line is right. When you are done, take your own rule out again, as the idea says. Idea 4: look at the last line of whoMay. What does it return for a read of a path no rule mentions, and what for any other method? For idea 1, look at how each of orders.js and ledger.js asks for its list: through api.js, or with fetch itself, and what api.js does with a 401 that fetch does not. In the course's version ledger.js calls fetch itself; if you moved it onto api.js in Week 10, it now behaves like the other staff pages and is sent to the sign-in page. Notice which of the two pages loads the bar.",
        },
        paste(
          "Paste what you tried: what you did, and what you saw.",
          "Start with the idea you picked and what you changed, then what you saw when you tried it: the page, the console answer or the terminal is where you saw it.",
          "Paste what you tried and what you saw",
        ),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-the-rules",
    title: "⚔️ Boss battle: The Locked Shop",
    intro: "The Locked Shop is a wall that keeps out the customers too. Open the right doors.",
    boss: { name: "the Locked Shop", emoji: "🏪" },
    questions: [
      bq("Which of these must a stranger be able to do?", "Read the menu and place an order", ["Add a snack", "Cancel any order"], "That is what a customer does."),
      bq("What did the first rule of this lesson do wrong?", "It walled every write, so ordering needed a sign-in too", ["It walled nothing", "It walled the menu"], "The order line showed 401 for a customer."),
      bq("What does whoMay return?", "A word for the path and method: anyone or signed in", ["A number", "The user's name"], "preHandle then decides what to do with the word."),
      bq("Why does the orders rule ask for /api/orders/ with a slash?", "So it matches one order's address and not POST /api/orders", ["Because Java needs a slash", "To make the list longer"], "One character separates a customer's order from staff work."),
      bq("A stranger sends PUT /api/snacks/90 with an empty body. The answer is:", "401: the wall answers before any rule about the body", ["400", "404"], "401 comes before 400 and before 404."),
      bq("A stranger sends a write to a snack that does not exist. Why does the answer tell them nothing about your snacks?", "The wall refuses first, with the same 401 for every write: it never looks anything up", ["It encrypts the snacks", "It hides the table"], "A 404 would have told them a snack does not exist. The reads you left public (the menu, the special) show only what a customer may see."),
      bq("The wall guards GET /api/summary and GET /api/staff/snacks. Which later rule keeps that?", "path.startsWith(\"/api/staff/\") || path.equals(\"/api/summary\") returns signed in", ["Nothing: they became open", "They moved to /api/snacks"], "The rule table keeps every rule of Lesson 3."),
      bq("A customer's order is placed, then cancelled by staff. What are the statuses?", "201, then 204", ["200, then 200", "401, then 204"], "Both steps happened in the line you ran: it printed the status of the order (201), and its customer_order_cleaned_up key said true because the cancel answered 204."),
      bq("Who decides which reads are public?", "You, the owner of the shop, and the table says it", ["Spring", "The browser"], "A decision about the shop, written as code."),
      bq("A stranger sends a PUT to an address that nobody named in the table. What does the last line of whoMay do?", "It asks for a sign-in: a write nobody named is refused by default", ["It lets it through", "It answers 404 without asking"], "Refuse by default, open on purpose: a forgotten write address stays closed."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these, and to the exit ticket of the first lesson of this Day (from your notes.md), into the turn-in box below.",
    steps: [
      "In your own words: what is the rule table, and which requests does a stranger get through?",
      "Who did the first rule keep out of the shop, and which line showed it?",
      "Why is a stranger's PUT with an empty body a 401 and not a 400?",
      "Which writes need a sign-in, and which stay open?",
      "Which rule of the table could you break by one character, and what would your checkpoint say?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Every write now needs a sign-in, except placing an order and the sign-in and sign-out requests themselves, which stay open: a customer can still order. The next lesson tells staff apart: a cashier and a manager are not the same, and the wall learns a second refusal.",
  },
};
