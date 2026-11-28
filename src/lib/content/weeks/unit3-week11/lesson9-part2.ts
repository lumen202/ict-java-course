// unit3-week11 · Lesson 9, Part 2 — an error clinic of handoffs: break the rehearsal copy on purpose, six ways, and read what each one says
// NOT run: Windows console behaviour (the classic console's text selection pausing a window's output so that the first Ctrl+C only copies the selection; the
// title-bar click, Esc and Ctrl+C advice, and the order stop / replace the locked jar / start again, follow from documented Windows behaviour, not from a run).
//
// Starts from stage L9 (the README after the rehearsal); nothing in the files that are handed over changes. Observed on a real build (macOS; Windows NOT run), 2026-11-21:
//  - a second java -jar on a port that a copy already uses: "Web server failed to start. Port 18342 was already in use." / "Action:" / "Identify and stop the process
//    that's listening on port 18342 or configure this application to listen on another port." (the lessons show the README's own port, 8081);
//  - java -jar run in a folder with no jar: "Error: Unable to access jarfile canteen-web-0.0.1-SNAPSHOT.jar";
//  - the jar started with its full path from a folder without application.properties: "APPLICATION FAILED TO START" / "Failed to configure a DataSource: 'url' attribute is not
//    specified and no embedded datasource could be configured." / "Reason: Failed to determine a suitable driver class";
//  - a wrong password in the file, or a wrong port in the database address: the app STARTS ("Started CanteenWebApplication"); the menu, the info and a sign-in all answer 500
//    "Failed to obtain JDBC Connection"; the terminal says "java.sql.SQLException: Access denied for user 'root'@'…' (using password: YES)" (placeholder user: Access denied
//    for user 'YOUR_MYSQL_USERNAME'@…) or "java.net.ConnectException: Connection refused" (wrong port);
//  - the cookie-name line removed: both copies use JSESSIONID; signing in on the handoff copy makes the class copy's GET /api/me answer 401 and its pages send the person
//    to login.html (Part 1's checkpoint reads the names in Chrome);
//  - a Java older than 17 cannot be rehearsed on a student's computer: it is a patient in the clinic (observed in a Java 11 container: the LinkageError text).

import type { DayGame } from "../../types";
import { EXH2, PREVH2 } from "./captured-handoff";
import { DATABASE_TROUBLE } from "./handoff-commands";
import { mc, mission, paste } from "../unit3-week10/helpers";
import { HANDOFF_PROPERTIES, JAR_NAME, JAR_RUN_HERE_COMMAND } from "./login-snippets";

const BREAK_SOLUTION = [
  "# ---- the template: the database address, user and password are the lines a wrong value breaks (your own file has your own values) ----",
  HANDOFF_PROPERTIES,
  "# ---- start it from a terminal opened in the folder that holds the jar and application.properties; one wrong value is enough to break it ----",
  JAR_RUN_HERE_COMMAND,
].join("\n\n");

/** The four-texts task: where each message appears and what the student copies from it (never the text itself: it is read off the student's own screen). */
const MESSAGES_SOLUTION = [
  "# ---- port_in_use_says: with the rehearsal copy running, run the start command a second time in a second terminal opened in the same folder ----",
  JAR_RUN_HERE_COMMAND,
  "# the second terminal stops. Copy the line under the word Description: (the one that starts with Web server failed to start), the whole line. The banner above it is not the one.",
  "# ---- wrong_settings_say: add one letter to the end of the value on the spring.datasource.password line of the rehearsal's application.properties, start the copy, run the lab's request line once ----",
  "# in the terminal find the line that has java.sql.SQLException: in it (it may start with Caused by:). Copy the words after java.sql.SQLException: up to the first quote mark, and nothing after it.",
  "# ---- jar_missing_says: run the start command in a new empty folder that has no jar ----",
  "# copy the words after Error: including the jar's file name, the way the terminal wrote it.",
  "# ---- settings_missing_says: copy only the jar into a folder named nosettings, open cmd in canteen-work and run the jar by its path from there ----",
  "java -jar nosettings\\" + JAR_NAME,
  "# under the word Description: find the line that starts with Failed to configure a, and copy it up to its colon. It appears because the spring.datasource.url= line (with the user and password lines) lives in application.properties, and this folder has none.",
].join("\n\n");

export const lesson9Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-break-it",
    inline: true,
    title: "🛠️ Part 2 · Lab: break your handoff on purpose",
    intro:
      "A handoff goes wrong in a few ways, and each one says so in the terminal. You break your rehearsal copy six ways, write the first useful words of each message, and put everything back. Work only in the rehearsal folder (these lessons write 8081: if your copy uses another port, use that number). Stop the copy before each edit and start it again after. Never copy a whole message that contains your user name or your password: write only the words the lab names.",
    missions: [
      mission(
        "The port is taken. The rehearsal copy of Part 1 should still be running (its cmd window is open and shows no prompt); if you closed it, start it again with this command, in a cmd window opened in the rehearsal folder:\n\n" + JAR_RUN_HERE_COMMAND + "\n\nNow open a second terminal in the same folder (File Explorer address bar → cmd → Enter) and run the same command in it:\n\n" +
          JAR_RUN_HERE_COMMAND +
          "\n\nWrite the line that comes under the word  Description:  in what it says (the lines above it are a banner and the words APPLICATION FAILED TO START: they are not the one). Then close the second terminal and leave the first one running.",
        "Two programs cannot listen on one port. The second one stops and says which port it wanted.",
        mc(
          "Which copy is the one that failed?",
          "The second one: the first already holds the port, so only the new start stops",
          ["The first one", "Both"],
          "The message names the port and gives two ways out: stop the other program, or choose another port.",
        ),
      ),
      mission(
        "The jar is not here. Make a new, empty folder in canteen-work named nojar. In File Explorer open it, click the address bar, type cmd and press Enter, and run the same command there. Write the words after  Error:  including the name of the file. Then close that window and delete the folder nojar.",
        "This is what the first README draft produced. The terminal looks for the jar in the folder it is in.",
        mc(
          "What does the message tell you?",
          "The terminal is not in the folder that holds the jar",
          ["Java is too old", "The port is taken"],
          "Which folder a terminal is in is the first thing to check when a command cannot find a file.",
        ),
      ),
      mission(
        "A wrong value in the settings. Stop the rehearsal copy. Open application.properties in the rehearsal folder and add one letter to the end of the value on the spring.datasource.password line. Save. Start the copy again with the same command. It starts. Then open localhost:8081/login.html, press F12 → Console and run this line. It only reads. Write what it says. Then look at the terminal and write the words after  java.sql.SQLException:  in the line that has it (it may start with  Caused by:), up to the first quote mark. Selecting text pauses the window: press Esc when you have read it, so the copy carries on:\n\n" +
          DATABASE_TROUBLE +
          "\n\nWhen you are done, stop the copy and take the letter off again (or put the old letter back).",
        "The app starts without the database: it is the first request that needs it that fails. Every request answers 500 with the same sentence.",
        mc(
          "The terminal said Started. Why does every request to the app answer 500?",
          "Starting does not need the database; each request that does need it fails when it cannot log in to MySQL",
          ["The jar broke", "The page is cached"],
          "This is why a start-up that looks fine is not proof: always make a request.",
        ),
      ),
      mission(
        "No database to reach. The copy was stopped when the wrong-value experiment ended: if it is running, stop it. In application.properties change the 3306 in the database address to 3399. Save, start the copy with the same command, open localhost:8081/login.html and run the same line again. Look at the terminal: find a line with  java.net.ConnectException:  in it (it is below a long line that starts with the date and the word ERROR, and it may start with  Caused by:)  and write the words after the colon. Selecting text pauses the window: press Esc when you have read it, so the copy carries on. Then stop the copy and put 3306 back.",
        "The line starts with  Connection refused  (on Windows it usually goes on with a colon and a few more words): nothing listens at that address. This is also what a person sees when MySQL is switched off.",
        mc(
          "What is the difference from the wrong password?",
          "A wrong password reaches MySQL and is refused; a wrong address never reaches it at all",
          ["No difference", "The port is right and the user is wrong"],
          "Both end in 500 for every request. Only the first useful line of the terminal tells you which one it is.",
        ),
      ),
      mission(
        "The settings are not here. Make a folder in canteen-work named nosettings and copy ONLY the jar into it. Then open cmd in canteen-work itself, not inside nosettings (in File Explorer type  %USERPROFILE%\\canteen-work  in the address bar and press Enter, click the address bar, type cmd and press Enter), and run this, with your own jar's name:\n\n" +
          "java -jar nosettings\\" + JAR_NAME +
          "\n\nThe path starts from the folder you are in (canteen-work), so it has no long folder names to type. Under the word  Description:  find the line that starts with  Failed to configure a  and write it up to the colon. Then close the window and delete the folder nosettings.",
        "The jar does not carry the database settings any more. The folder the command started in has no application.properties.",
        mc(
          "Why does this fail even though the jar is the same one?",
          "Spring Boot reads application.properties from the folder the command starts in, and this folder has none",
          ["The jar is damaged", "The port is taken"],
          "This is the failure the README's first step prevents.",
        ),
      ),
      mission(
        "Two copies, one cookie name. The rehearsal copy is stopped (if it is running, stop it). Delete the last line of its application.properties (the one that starts with server.servlet.session.cookie.name). Start it with the same command, sign in on localhost:8080 (class copy) and then on localhost:8081 (forgot the word of the rehearsal copy? see the step called  Only if you forgot the word you chose for the handoff copy  in Lesson 8), and reload the class copy's tab. Write what happened to the class copy. Then stop the copy (click its window's title bar, press Ctrl+C, and wait for the prompt), put the line back (type server.servlet.session.cookie.name=CANTEEN_HANDOFF at the end), save, start the copy again, and sign in on both again.",
        "The two copies now use the same cookie name, and a cookie ignores the port: the second sign-in replaced the first one's cookie.",
        mc(
          "Who signed whom out?",
          "Signing in on the second copy overwrote the class copy's cookie, so the class copy no longer knew you",
          ["MySQL ended the session", "The timeout ran out"],
          "Nothing broke inside either app. The browser kept one cookie for two programs.",
        ),
      ),
      paste(
        "Write Part 2 into notes.md: for each of the six breaks, the first useful words of the message and what it means, and the one habit that tells a wrong password from a wrong address. Do not write your user name, your password or any part of application.properties.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-breakage",
    title: "🧪 Part 2 · Checkpoint: you can read a failed handoff",
    intro:
      "The first task runs in the console of a copy whose settings you broke on purpose. It only reads and writes nothing. The line always answers, but if the copy does not answer within a minute the answer says that the app did not answer in time: the copy's window may be paused by a click inside it, so click its title bar, press Esc, then run the line again. The second is four short texts you found in the terminal. Do not include a user name or a login. When you have pasted both answers, do the lab called Tidy up after the breakage checkpoint.",
    tasks: [
      {
        goal: "Stop the rehearsal copy if it is running. Break the settings of the rehearsal as in the lab (add one letter to the end of the database password, or put 3399 in the address), start it, open localhost:8081/login.html, press F12 → Console and run this line. Paste what it copies. Afterwards put your file back.",
        command: DATABASE_TROUBLE,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "reached_the_app", equals: true, message: "The copy did not answer at all. It must START with the wrong settings: is it running (look for Started CanteenWebApplication) and are you on a page of localhost:8081?" },
          { path: "menu_status", equals: 500, message: "The menu still answers: the copy has working database settings. Add a letter to the end of the password (or change the port of the address) in the rehearsal folder's file and start it again." },
          { path: "sign_in_status", equals: 500, message: "A sign-in answered something else than 500: the database settings still work." },
          { path: "menu_sentence", equals: "Failed to obtain JDBC Connection", message: "The sentence should be  Failed to obtain JDBC Connection.  Another sentence means another kind of failure." },
          { path: "every_request_failed_on_the_database", equals: true, message: "Not every request failed on the database. Check that you broke the settings of the copy on localhost:8081 and not another copy." },
        ],
        hint: "The copy must start and be unable to reach MySQL: a letter added to the password does exactly that.",
        solution: BREAK_SOLUTION,
        example: EXH2.r9Trouble,
        previousStage: PREVH2.r9Trouble,
        explain: "The app is up and the database is out of reach: every request that needs it says so in one sentence.",
      },
      {
        goal: "Search the terminal lines of the lab for four short texts. Then paste ONE line of JSON with them, in this form: {\"port_in_use_says\":\"WRITE_IT\",\"wrong_settings_say\":\"WRITE_IT\",\"jar_missing_says\":\"WRITE_IT\",\"settings_missing_says\":\"WRITE_IT\"}. Replace each WRITE_IT, inside the quotes, with the words you wrote in the lab: the line under Description: in the port message (it starts with Web server failed to start), the words after java.sql.SQLException: up to the first quote mark, the words after Error: including the jar's file name, and the line under Description: in the settings message, up to its colon (it starts with Failed to configure a). Never write a user name, a password or a path.",
        checks: [
          { is: "object", message: "This should be one JSON object with four texts, like the form above." },
          { path: "port_in_use_says", contains: "was already in use", message: "Write the line from your own second terminal: it says that the port was already in use. Start the copy twice from the same folder and copy the whole line under Description: in the second terminal." },
          { path: "port_in_use_says", contains: "Port ", message: "The line should name the port that was already in use, and it starts with Web server failed to start. Copy the whole line from your own second terminal." },
          { path: "wrong_settings_say", contains: "Access denied", message: "Write the words MySQL said in your terminal after a wrong password. Add a letter to the password, start the copy, make a request, and read the terminal." },
          { path: "jar_missing_says", contains: "Unable to access jarfile", message: "Run the jar command in a folder that has no jar in it and copy the words after Error:, with the jar's file name." },
          { path: "jar_missing_says", contains: ".jar", message: "Include the jar's file name, the way your terminal wrote it." },
          { path: "settings_missing_says", contains: "Failed to configure a DataSource", message: "Write the words your terminal showed. Start the jar from a folder that has no application.properties and copy the line under Description: of its message, up to the colon." },
        ],
        hint: "Each text comes from one break of the lab: the port, the missing jar, the wrong password and the missing settings. Run that break again and read the terminal.",
        solution: MESSAGES_SOLUTION,
        example: EXH2.r9Messages,
        previousStage: PREVH2.r9Messages,
        explain: "Four different failures, four different first lines: you can tell what is wrong from the terminal alone.",
      },
    ],
  },
  {
    kind: "quest",
    id: "tidy-after-breakage",
    inline: true,
    title: "🧹 Part 2 · Tidy up after the breakage checkpoint",
    intro:
      "Leave things the way you found them. Only your class copy stays running, on localhost:8080. The next lesson starts the rehearsal copy again in a new window.",
    missions: [
      mission(
        "Put your file in the rehearsal folder back as it was: the right password, 3306 in the address, and the cookie line. Save it.",
        "Open the file next to pom.xml in your project: the MySQL user and password lines match it. The address is not the same: in the rehearsal folder it uses the same port as your project's address (normally 3306) and ends in /canteen_handoff, while your project's address ends in /school.",
      ),
      mission(
        "Stop the rehearsal copy. Click its window's title bar and press Ctrl+C.",
        "It has stopped when the prompt comes back and localhost:8081 no longer answers.",
      ),
      mission(
        "Close every cmd window you opened in the rehearsal folder: click the X of each window.",
        "A window that is still open in the folder is easy to forget: close it now, so the next lesson starts clean.",
      ),
    ],
  },
];
