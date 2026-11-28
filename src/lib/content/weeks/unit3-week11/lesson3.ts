// unit3-week11 · Lesson 3 (no video) — The wall: one interceptor, 401 from the same ApiErrors, built twice
//
// Stages (login-snippets.ts): L3A = first version (every /api address needs a sign-in, so the login address is walled too), L3 = the wall guards everything
// under /api/staff/ and /api/summary, L3C = the trap that reads the raw address (shown inside the lab as a one-line change), L3B = a wall that guards one
// path (a clinic patient). Part 2 is in lesson3-part2.ts. Observed on a real Spring Boot 4.1.1 + MySQL 8.0 build (rig):
//  - the wall is a HandlerInterceptor registered by a WebMvcConfigurer for /api/**; a refusal is thrown as ResponseStatusException(UNAUTHORIZED, "Sign in first") and comes
//    out of Week 10's ApiErrors with exactly the keys timestamp,status,error,message,path (nothing new in ApiErrors);
//  - L3A: POST /api/login -> 401 "Sign in first" (nobody can sign in), and the menu and an order are 401 too;
//  - L3B: GET /api/staff/snacks -> 401 but GET /api/summary -> 200;
//  - L3C (wall reads request.getRequestURI()): /api/staff;x=1/snacks, /api/%73taff/snacks and /api/summary;x=1 -> 200 signed out; with request.getServletPath() all answer 401;
//  - L3: signed out GET /api/staff/snacks and GET /api/summary -> 401 "Sign in first", menu/one snack/special/info stay 200, POST /api/login {} -> 400, GET /api/me -> 401 "Not signed in";
//    a path nobody built under /api/staff/ (for example /api/staff/nothing) is 401 signed out; //api/staff/snacks, /api/summary/ and /API/staff/snacks are 404 (nothing is mapped);
//  - a Chrome address bar (Accept: text/html,…,*/*) gets the five-key JSON for the 401; a request that asks ONLY for text/html gets Spring's Whitelabel page for a 401 and for Week 10's own 404 (not new);
//  - the wall guards a whole prefix, built or not: a signed-out GET /api/staff/nothing is 401, not 404. At THIS stage the wall guards only /api/staff/ and /api/summary, so a signed-out
//    PUT /api/snacks/99999 with {} is NOT stopped here: it reaches the controller and answers 400 (the writes are Lesson 4's work);
//  - AuthWall without @Component: APPLICATION FAILED TO START … "Parameter 0 of constructor in com.example.canteen.WebConfig required a bean of type 'com.example.canteen.AuthWall' that could not be found.";
//  - response.sendError(...) in preHandle without `throws`: "unreported exception java.io.IOException; must be caught or declared to be thrown".

import type { DayPlan } from "../../types";
import { lesson3Part2 } from "./lesson3-part2";
import { EXL, PREVL } from "./captured-login";
import { RESTART_NOTE, WALL_SIGNED_OUT, WALL_TRICKS } from "./login-commands";
import { bq, mc, mission, paste } from "./helpers";
import { codeBlock } from "@/lib/task-text";
import { AUTH_WALL_V3, AUTH_WALL_V3A, WEB_CONFIG } from "./login-snippets";

export const lesson3: DayPlan = {
  day: "Day 2",
  focus: "The wall: one interceptor that asks for a sign-in before the staff addresses answer, and refuses in the same shape as every other error",
  warmupGame: {
    kind: "quest",
    id: "warmup-what-needs-a-wall",
    title: "🔎 Warm-up: what needs a wall?",
    intro: "Your app now knows who is signed in. Nothing asks yet. Before any code, decide which addresses should.",
    missions: [
      mission(
        "Think about two people. A customer opens the menu and orders a snack. The owner opens the staff list, which shows every snack including retired ones, and the summary of every sale.",
        "Who would be upset if the first address needed a sign-in? Who would be upset if the second did not?",
        mc(
          "Which of these should be open to anybody?",
          "The menu: a customer must be able to read it without an account",
          ["The summary of every sale", "The staff list with retired snacks"],
          "A wall goes in front of what only staff should see. The menu is for everybody.",
        ),
      ),
      mission(
        "Now the sign-in itself. A person who is not signed in has to be able to reach POST /api/login, or nobody could ever sign in.",
        "Think about a person who has never signed in.",
        mc(
          "Should POST /api/login need a sign-in?",
          "No: it is how a person signs in, so it must stay open",
          ["Yes: everything needs one", "Yes, but only for managers"],
          "You will see a wall that forgets this, and what it does.",
        ),
      ),
      mission(
        "Where should the check live? You could add a few lines to the start of every method that needs it, or write it once.",
        "Week 10 solved the same question for refusals: one class that sees every request.",
        mc(
          "Why write the check once, in front of the controllers?",
          "A check copied into every method will be forgotten in one of them, and that method will be open",
          ["Spring forbids checks in methods", "It makes the app faster"],
          "That one class is called an interceptor. Spring runs it before a controller's method.",
        ),
      ),
    ],
  },
  videos: [],
  activities: [
    {
      kind: "quest",
      id: "real-lab",
      inline: true,
      title: "🛠️ Part 1 · Real lab: the wall, built twice",
      intro:
        "You will build an interceptor, see its first version lock everybody out, and fix it. Restart after every change to a .java file. The lines you run send their requests WITHOUT your cookie, so they ask what a stranger gets, and you can stay signed in. They send nothing that could write.",
      missions: [
        mission(
          "Decide first. Write down, before you read on, which of these addresses should need a sign-in: GET /api/snacks, GET /api/snacks/90, GET /api/special, GET /api/staff/snacks, GET /api/summary, POST /api/login, GET /api/me.",
          "Ask of each address: would a customer need it to order, or would only the people who run the canteen use it? Sign-in and /api/me must answer anybody (/api/me says 401 in its own words).",
          mc(
            "Which two of them need a sign-in in this lesson?",
            "GET /api/staff/snacks and GET /api/summary",
            ["GET /api/snacks and GET /api/special", "POST /api/login and GET /api/me"],
            "The next lesson decides the writes (add, edit, remove). This lesson walls the two staff reads.",
          ),
        ),
        mission(
          "The wall's door. Make WebConfig.java in the same folder as SnackController.java (keep your package line). It tells Spring to run the wall before every /api request:\n\n" +
            codeBlock(WEB_CONFIG) +
            "\n\nThe wall does not exist yet, so the app will not start. That is fine: the step called The first wall makes it.",
          "WebConfig lists AuthWall in its constructor. Spring will look for an AuthWall bean.",
          mc(
            "What does registry.addInterceptor(wall).addPathPatterns(\"/api/**\") say?",
            "Run the wall before every request whose address starts with /api/",
            ["Run the wall once at start-up", "Run the wall on every page file"],
            "Pages like login.html are not under /api/, so the wall never sees them.",
          ),
        ),
        mission(
          "The first wall. Make AuthWall.java (keep your package line) with this FIRST version, then restart:\n\n" +
            codeBlock(AUTH_WALL_V3A) +
            "\n\nRead preHandle(). It runs before the controller. If the address starts with /api/ and nobody is signed in, it throws a 401 with the sentence Sign in first. Otherwise it returns true: carry on.",
          "If the app does not start with 'required a bean of type AuthWall', the class is missing @Component.",
          mc(
            "Why does it throw a ResponseStatusException and not write the answer itself?",
            "Week 10's one advice class already turns it into the five-key answer, so no new answer code is needed",
            ["Because throw is faster", "Because response.sendError does not exist"],
            "A new kind of refusal that comes out of the same class in the same shape: no page changes.",
          ),
        ),
        mission(
          "Find the first mistake. Open a page of your app, press F12 → Console and run this line. Read menu_status and login_status:\n\n" +
            WALL_SIGNED_OUT,
          "Read menu_status and login_status. A customer must still reach the menu and a stranger must still be able to sign in: what would each status have to be for that to be true?",
          mc(
            "What is wrong with the first wall?",
            "Every /api address is walled, so a customer cannot read the menu and nobody can reach the sign-in",
            ["Nothing: that is what a wall is", "It only walls the menu"],
            "A wall must say which addresses it guards. The first version guards everything, itself included.",
          ),
        ),
        mission(
          "The second wall. Replace AuthWall.java with this one and restart. It asks a small question, needsSignIn(path), and only walls what the question says:\n\n" +
            codeBlock(AUTH_WALL_V3) +
            "\n\nRun the same line as before. Write the five numbers: staff_snacks_status, summary_status, menu_status, one_snack_status and login_status.",
          "Ask who answers what: the wall says 401. Which other part of the app could answer a request with an empty body?",
          mc(
            "Why is login_status 400 and not 401 now?",
            "The wall let the request through, and the sign-in's own rules refused the empty body",
            ["Sign-in is walled", "400 means signed in"],
            "A request that passes the wall is judged by the controller as before. The wall comes first.",
          ),
        ),
        mission(
          "See it as a browser does. Open a private window (Ctrl+Shift+N), go to localhost:8080/api/staff/snacks and write what you see. Then, in your normal window, open localhost:8080/login.html and sign in as owner (every restart signs everybody out, so you are not signed in now). Open the same address there and write what you see.",
          "If the normal window still shows the refusal, you are not signed in: sign in at localhost:8080/login.html first, then open the address again.",
          mc(
            "What does the private window show?",
            "The app's own refusal: JSON with timestamp, status, error, message Sign in first and path",
            ["A login page", "An empty page"],
            "A 401 says: I do not know who you are. The normal window sends your cookie and gets the list.",
          ),
        ),
        mission(
          "The trap. A wall that reads the address a different way can be walked around. In AuthWall.java change the line  String path = request.getServletPath();  to  String path = request.getRequestURI();  and restart. Run this line and write the statuses it lists:\n\n" +
            WALL_TRICKS +
            "\n\nThen change the line back to getServletPath(), restart, and run it again. The restarts signed you out again; the lines of this part send no cookie, so it makes no difference to them.",
          "Run the line once with each spelling and compare the two lists address by address. Ask which spelling is the text exactly as it was typed and which is the address after Spring has cleaned it up, then think about which of them the odd addresses can fool.",
          mc(
            "Why did the odd addresses get through the first time?",
            "getRequestURI() is the raw text, so '/api/staff;x=1/snacks' did not start with '/api/staff/', but Spring still found the staff handler; getServletPath() is the cleaned address Spring itself uses",
            ["The wall was switched off", "A signed-in cookie was sent"],
            "Observed on a real build: all three odd spellings answered 200 signed out. A wall must read the same address the router reads.",
          ),
        ),
        mission(
          "Compare. After Part 1 your WebConfig.java and AuthWall.java should look like this (line 1 of each is your own package line; blank lines and the order of the imports do not matter). getServletPath() is back in the wall:\n\n" +
            "WebConfig.java:\n\n" +
            codeBlock(WEB_CONFIG) +
            "\n\nAuthWall.java:\n\n" +
            codeBlock(AUTH_WALL_V3),
          "Common differences: @Component missing, getRequestURI() instead of getServletPath(), or a different list of paths.",
        ),
        paste(
          "Write Part 1 into notes.md: what an interceptor is, what the first wall did wrong, what the second guards, why the wall throws instead of writing the answer, and the trap of the raw address.",
          "Write one line per wall: the first wall's mistake, then the second's. The lines you ran in the lab showed what each one let through or locked out.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-the-wall",
      title: "🧪 Part 1 · Checkpoint: the wall guards the staff addresses",
      intro:
        "Each task runs one line in the console of a page of YOUR app. Both send their requests without your cookie, so they ask what a stranger gets, whether you are signed in or not. They only read, or send an empty body that nothing would write.",
      tasks: [
        {
          goal: "Open localhost:8080/staff.html, press F12 → Console, and run this line. It asks as a stranger for the staff list, the summary, the menu, one snack, the sign-in and /api/me. Paste what it copies.",
          command: WALL_SIGNED_OUT,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "staff_snacks_status", equals: 401, message: "A stranger should get 401 for GET /api/staff/snacks. If you got 200 the wall is not guarding it (is WebConfig there, and AuthWall a @Component?)." + RESTART_NOTE },
            { path: "summary_status", equals: 401, message: "A stranger should get 401 for GET /api/summary too: the wall guards both staff addresses, not only one." + RESTART_NOTE },
            { path: "refusal_sentence", equals: "Sign in first", message: "The refusal's sentence should be exactly: Sign in first." + RESTART_NOTE },
            { path: "refusal_keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the five keys of every error of your app: throw a ResponseStatusException from the wall and let ApiErrors answer it." + RESTART_NOTE },
            { path: "refusal_to_a_browser_is_json", equals: true, message: "A browser that opens the address got something other than the app's JSON with the five keys. Throw a ResponseStatusException from the wall: response.sendError or response.setStatus leave the answer to the server's own page." + RESTART_NOTE },
            { path: "menu_status", equals: 200, message: "A stranger must still be able to read the menu: GET /api/snacks should be 200. A wall that guards every /api address locks the customers out." + RESTART_NOTE },
            { path: "one_snack_status", equals: 200, message: "GET /api/snacks/90 should stay open: it is a customer's address." + RESTART_NOTE },
            { path: "login_status", equals: 400, message: "POST /api/login with an empty body should reach the sign-in's own rules and answer 400. A 401 means the wall guards the sign-in too: nobody could ever sign in." + RESTART_NOTE },
            { path: "me_sentence", equals: "Not signed in", message: "GET /api/me should answer its own sentence, Not signed in: the wall must not answer it." + RESTART_NOTE },
          ],
          hint: "Compare what needsSignIn returns for the menu and the sign-in addresses with what it returns for the staff addresses and the summary: the first group has to reach the app.",
          solution: AUTH_WALL_V3 + "\n\n" + WEB_CONFIG,
          example: EXL.r3Wall,
          previousStage: PREVL.r3Wall,
          explain: "Strangers get the menu, the sign-in and their own 401 at /api/me; the staff addresses answer 401 in the same five keys as every other error.",
        },
        {
          goal: "Run this line on a page of your app. It asks as a stranger for the staff list with odd spellings of the address: a ;x=1 inside, a %73 for an s, a summary with ;x=1, and an address nobody built under /api/staff/. Paste what it copies.",
          command: WALL_TRICKS,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "plain_address_refused", equals: true, message: "The plain address /api/staff/snacks should be refused with 401 first of all: the wall is not guarding the staff list." + RESTART_NOTE },
            { path: "semicolon_refused", equals: true, message: "/api/staff;x=1/snacks got through the wall. Read the address with request.getServletPath(), not request.getRequestURI()." + RESTART_NOTE },
            { path: "percent_refused", equals: true, message: "/api/%73taff/snacks got through the wall. Read the address with request.getServletPath(): it is the decoded one Spring itself uses." + RESTART_NOTE },
            { path: "summary_semicolon_refused", equals: true, message: "/api/summary;x=1 got through the wall. Read the address with request.getServletPath()." + RESTART_NOTE },
            { path: "unbuilt_address_refused", equals: true, message: "An address nobody built under /api/staff/ should be 401 for a stranger too: the wall guards the whole prefix /api/staff/." + RESTART_NOTE },
          ],
          hint: "Two places in the wall decide this. For the three odd spellings, look at which method gives the wall the address. For the address nobody built, look at how the wall compares that address with the /api/staff/ part: is it the whole address that has to be a match, or only how the address begins?",
          solution: AUTH_WALL_V3,
          example: EXL.r3Tricks,
          previousStage: PREVL.r3Tricks,
          explain: "A wall must read the address the way the router reads it. Then no spelling of the address gets around it.",
        },
      ],
    },
    ...lesson3Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four walls",
      intro: "Each patient is a real failure of this lab, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student wrote AuthWall.java but forgot @Component. The app does not start: APPLICATION FAILED TO START … Parameter 0 of constructor in WebConfig required a bean of type 'com.example.canteen.AuthWall' that could not be found.",
          "Who is supposed to make the AuthWall that WebConfig asks for?",
          mc(
            "What is missing?",
            "@Component on AuthWall: without it Spring does not make one and WebConfig has nothing to receive",
            ["A third restart", "A staff table"],
            "A class that Spring should make for others needs a mark: @Component, @Repository, @RestController or @Configuration.",
          ),
        ),
        mission(
          "Patient 2. A student wrote a perfect AuthWall.java but no WebConfig.java. The app starts. A stranger gets the staff list: 200.",
          "Who tells Spring to run the wall at all?",
          mc(
            "What is missing?",
            "WebConfig, which registers the wall: a wall that nothing runs guards nothing",
            ["@Valid", "A bigger wall"],
            "This is the dangerous kind of mistake: nothing fails, everything is open. Your checkpoint line is how you notice.",
          ),
        ),
        mission(
          "Patient 3. A student wrote response.sendError(401) in preHandle. The Problems panel (and the terminal, when the app starts) says: unreported exception java.io.IOException; must be caught or declared to be thrown. She adds throws IOException and it compiles, but a browser that opens the address now shows a grey Whitelabel error page for a stranger, not the app's JSON.",
          "What did Week 10 teach about where refusals come from?",
          mc(
            "What should she write instead?",
            "throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, \"Sign in first\"): the same advice class answers it in the same five keys",
            ["More throws clauses", "response.setStatus(200)"],
            "sendError hands the problem to the container, which answers in its own way. Throwing keeps every refusal in one shape.",
          ),
        ),
        mission(
          "Patient 4. A student's wall says  path.equals(\"/api/staff/snacks\")  and nothing else. A stranger gets 401 for the staff list but 200 for /api/summary.",
          "Which addresses does an equals on one path cover?",
          mc(
            "What is wrong?",
            "The wall guards exactly one address: the summary and everything else under /api/staff/ is open. Ask for the prefix and add the summary",
            ["The summary is not an address", "The cookie is wrong"],
            "Your checkpoint's second answer, summary_status, is what catches this one.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When a wall seems not to work, I first check …'.",
          "Patient 2 gives you the line.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own wall",
      intro: "Make the wall your own. Do at least one idea; if you have time, do more.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) walk through your pages and write which of them call an address the wall now guards; (2) write in notes.md, for each of the two guarded places, one thing a stranger could do if it had no guard, and who it would hurt; (3) write in notes.md what a stranger sees when they open localhost:8080/api/staff/snacks in the address bar, and what a page would show for the same answer; (4) find out what a HEAD request to /api/staff/snacks gets from your wall, and compare it with a GET to the same address: this wall looks only at the address and not at the method, so write why it answers the same, and what a wall that also looks at the method (Lesson 4) must decide about HEAD.",
          hint: "Idea 2 is about people, not code: think of the owner, a cashier and a stranger, and what each could see or change.",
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
    id: "boss-the-wall",
    title: "⚔️ Boss battle: The Open Door",
    intro: "The Open Door is an address that should have been guarded. Close it, and only it.",
    boss: { name: "the Open Door", emoji: "🚪" },
    questions: [
      bq("What is an interceptor?", "Code that Spring runs before a controller's method, for every request that matches", ["A kind of table", "A page"], "That is why one check can guard many addresses."),
      bq("Which class registers the wall for the /api addresses?", "WebConfig, with addInterceptors", ["AuthWall itself", "api.js"], "AuthWall is the wall; WebConfig is the door that puts it in front."),
      bq("Why does the wall throw a ResponseStatusException?", "So the advice class from Week 10 answers it in the five keys", ["Because it is shorter", "Because Java needs it"], "No new answer code and no page changes."),
      bq("What status does a stranger get at a guarded address?", "401, with the sentence Sign in first", ["403", "404"], "401 means: I do not know who you are."),
      bq("What did the first wall guard?", "Every /api address, even the sign-in", ["Only the staff list", "Nothing"], "So nobody could sign in and no customer could read the menu."),
      bq("Which method should the wall use to read the address?", "request.getServletPath()", ["request.getRequestURI()", "request.getQueryString()"], "It is the cleaned address Spring's router uses."),
      bq("A wall that guards only /api/staff/snacks:", "Leaves /api/summary open", ["Guards the whole site", "Is fine"], "Ask for the prefix, and add the summary."),
      bq("A stranger asks for /api/staff/nothing, an address nobody built. What status does the wall give?", "401 Sign in first: for a GET it guards the whole /api/staff/ prefix, built or not", ["404, because nothing is there", "200"], "Observed on a real build, and your checkpoint's last check shows it: asked with GET, a stranger gets the same 401 for an address nobody built as for one that exists, so a GET does not say which staff addresses exist."),
      bq("Where must you look when a stranger gets 200 at a guarded address?", "At the registration (WebConfig) and at the paths the wall guards", ["In the staff table", "In the page"], "A wall that is not registered guards nothing."),
      bq("Which addresses must stay open to a stranger?", "The menu, one snack, the special, the sign-in and /api/me", ["The staff list and the summary", "Nothing"], "Customers and the sign-in need them."),
      bq("Can a page hide an address from a stranger?", "No: only the app's wall can; a page can only decide what it shows", ["Yes, with a hidden button", "Yes, with a colour"], "Anybody can send a request from the console."),
    ],
  },
  practice: {
    intro: "Exit tickets: type your answers to these in notes.md. You will paste them into the turn-in box at the end of this Day, together with the exit ticket of Lesson 4.",
    steps: [
      "In your own words: what is the wall, where is it registered, and what does it do to a request?",
      "What did the first wall do wrong, and how did you find it?",
      "Why does the wall throw its refusal instead of writing it, and why must it read the address with getServletPath()?",
      "Which addresses does the wall guard, and which stay open to a stranger?",
      "Which of the four patients' mistakes could you most easily make, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "The two staff reads now need a sign-in. The writes (add, edit, remove) are still open: the next lesson decides who may do which.",
  },
};
