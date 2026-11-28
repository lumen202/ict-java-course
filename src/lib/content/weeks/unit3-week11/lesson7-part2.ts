// unit3-week11 · Lesson 7, Part 2 — the settings move out of the jar and into a file beside it; run from that folder
//
// Starts from stage L7 (the jar holds the three spring.datasource lines), ends at L7P2: the jar's own application.properties keeps only the lines that
// are the same on every computer (PROPERTIES_JAR) and the three database lines live in a file named application.properties beside pom.xml
// (PROPERTIES_EXTERNAL, copied beside the jar). Observed on a real build (macOS; Windows and the VS Code Run button NOT run), 2026-11-21:
//  - `./mvnw clean package` passes with the file beside pom.xml (Tests run: 1, Failures: 0) and ends in BUILD FAILURE (Tests run: 1, Errors: 1,
//    CanteenWebApplicationTests.contextLoads, "Failed to determine a suitable driver class") without it: the build's own test starts the app;
//  - `./mvnw spring-boot:run` from the project folder with the file beside pom.xml: "Started CanteenWebApplication", /api/snacks 200;
//  - the rebuilt jar: its BOOT-INF/classes/application.properties has 0 lines starting spring.datasource and still 1 starting
//    server.servlet.session.timeout; the file beside the project has 3;
//  - `java -jar` from a folder holding the jar and the file: "Started CanteenWebApplication in 1.8 seconds", menu 200 (database reached), a wrong
//    sign-in 401 "Wrong username or password" (the staff table answers);
//  - the same jar started from a folder WITHOUT the file: "APPLICATION FAILED TO START" / "Failed to configure a DataSource: 'url' attribute is not
//    specified and no embedded datasource could be configured." / "Reason: Failed to determine a suitable driver class": the app does not start;
//  - it is the folder the command is started from that counts, not the folder the jar is in (the same folder started from elsewhere with the jar's
//    full path fails the same way): there is no zero-argument arrangement that reads a file beside the jar from any folder;
//  - the VS Code Run button: NOT verified. The way to tell: the terminal ends with Started CanteenWebApplication and localhost:8080/api/snacks answers;
//    if the terminal shows the Failed to configure a DataSource block, VS Code started from another folder.

import type { DayGame } from "../../types";
import { EXH, PREVH } from "./captured-handoff";
import { JAR_DATABASE_REACHED } from "./handoff-commands";
import { mc, mission, paste } from "../unit3-week10/helpers";
import { JAR_NAME, JAR_RUN_HERE_COMMAND, MVNW_PACKAGE_COMMAND, MVNW_RUN_COMMAND, PROPERTIES_EXTERNAL, PROPERTIES_JAR } from "./login-snippets";

const SETTINGS_SOLUTION = [
  "// ---- src/main/resources/application.properties (stays in the jar; inside the extracted folder it is BOOT-INF\\classes\\application.properties) ----",
  PROPERTIES_JAR,
  "// ---- application.properties next to pom.xml (and next to the jar): the shape; your lines have your own values ----",
  PROPERTIES_EXTERNAL,
  "// ---- build, then run from the folder that holds the file ----",
  MVNW_PACKAGE_COMMAND,
  JAR_RUN_HERE_COMMAND,
].join("\n\n");

export const lesson7Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-settings-outside",
    inline: true,
    title: "🛠️ Part 2 · Lab: the settings move out of the jar",
    intro:
      "Part 1 found your MySQL password inside the jar. Part 2 moves the database lines out, into a file that stays on your computer. The lines that are the same everywhere stay in the jar. Stop any running copy of the app before each start and before each build: click its terminal and press Ctrl+C. If the app was started with  .\\mvnw.cmd,  Windows asks  Terminate batch job (Y/N)?:  type Y and press Enter. It has stopped when the prompt comes back (a line that ends with >).",
    missions: [
      mission(
        "Tidy up. In canteen-work delete inside-before.zip and the folder inside-before for good: select both and press Shift+Delete, then confirm when Windows asks if you want to delete them permanently. They are copies of the jar that hold your password in plain letters, and you no longer need them.",
        "Delete both: the zip and the folder. Shift+Delete skips the Recycle Bin, so nothing else in the bin is touched.",
      ),
      mission(
        "Only if you deleted the two copies in the step Tidy up in another way (right-click → Delete) and they went to the Recycle Bin: open the Recycle Bin, select only inside-before.zip and inside-before, press Delete and confirm. Leave everything else in the bin alone. If you used Shift+Delete, skip this step and carry on with the step Cut the database lines.",
        "The bin shows the name of each item. Select just those two.",
      ),
      mission(
        "Cut the database lines. In VS Code open src/main/resources/application.properties and CUT the lines that start with spring.datasource (they hold your database address, user and password): select them and press Ctrl+X.",
        "The lines that start with spring.datasource disappear from this file. The other lines stay.",
      ),
      mission(
        "Make the outside file. In the Explorer panel right-click an empty place at the top level of your project, next to pom.xml (not inside src), choose New File and name it application.properties.",
        "The new file sits beside pom.xml. If it opens inside src, drag it up to the top level.",
      ),
      mission(
        "Open the new file and press Ctrl+V to put the lines in it.",
        "The new file now holds only the lines that start with spring.datasource.",
      ),
      mission(
        "Save both files: the new one and the one in src/main/resources.",
        "A dot on a tab means that file is not saved yet.",
      ),
      mission(
        "Cut and paste leaves your password on the clipboard, and Windows clipboard history can keep it. Copy a harmless word now: select a word of this lesson page (not of the file you just edited, which holds your password) and press Ctrl+C. The lines are then no longer the newest item.",
        "Any word will do: it only has to be the newest thing you copied.",
      ),
      mission(
        "If clipboard history is on (the Windows key + V shows it), clear it there. Then look at the two files: the file in src/main/resources keeps only the other lines. The lines you moved hold your password: this new file is now the one place it lives in your project. Every extra copy you make later in canteen-work is deleted when its job is done.",
        "Two files now have the same name. The one next to pom.xml is the new one and holds only the database lines. The one in src/main/resources has the rest. If you cannot tell which is which, hover the tab to see its path.",
        mc(
          "Why do the database lines move out and the others stay?",
          "The database address, user and password are different on every computer; the other lines are the same everywhere",
          ["The other lines are secret", "Spring only reads the first lines"],
          "A setting that changes from place to place does not belong inside a file that is copied to every place.",
        ),
      ),
      mission(
        "Stop the jar of Part 1 if it is still running on localhost:8080: click its terminal, press Ctrl+C (and Y and Enter if it asks  Terminate batch job (Y/N)?). It has stopped when the prompt comes back (a line that ends with >) and localhost:8080 no longer answers: two apps cannot share a port, and a terminal that says port 8080 was already in use means the first one is still running.",
        "If it does not stop, close the terminal with the bin icon.",
      ),
      mission(
        "Does the app still find the settings? Start the app from the terminal, from the project folder:\n\n" +
          MVNW_RUN_COMMAND +
          "\n\nWait for  Started CanteenWebApplication.  Open localhost:8080/api/snacks and write what you see. Stop it: click its terminal and press Ctrl+C. This is a batch file, so Windows asks  Terminate batch job (Y/N)?:  type Y and press Enter. It has stopped when the prompt comes back (a line that ends with >), and localhost:8080 no longer answers. If it does not stop, close the terminal with the bin icon.",
        "If the terminal prints  Failed to configure a DataSource,  the new file is not next to pom.xml, or its name is not exactly application.properties (check that Windows did not add .txt: turn on file name extensions, Windows 11: View → Show → File name extensions, Windows 10: the View tab → File name extensions).",
        mc(
          "Spring Boot read a file that is not in src/main/resources. Where did it find it?",
          "In the folder the app was started from: it reads application.properties from there too, on top of the one inside",
          ["In your Documents folder", "In MySQL"],
          "Settings from the outside file win over the same settings inside, and add to them. The start folder is the key.",
        ),
      ),
      mission(
        "The Run button. Press the Run button above main in CanteenWebApplication.java, as you always did. Look at the terminal and write how it ends. It should end with  Started CanteenWebApplication,  and localhost:8080/api/snacks should answer.",
        "How you tell it worked is the same every time: the last line of the terminal, and the menu answering. This part is the one thing in the lesson that depends on how your VS Code was set up.",
        mc(
          "How do you know whether a start used the outside file?",
          "The terminal ends with Started CanteenWebApplication and the menu answers; without the file it prints a DataSource failure instead",
          ["The browser tab changes colour", "MySQL sends an email"],
          "Always read the last lines of the terminal: it tells you whether the start worked.",
        ),
      ),
      mission(
        "Only if the Run button printed  Failed to configure a DataSource:  VS Code started the app from a different folder. Use the terminal start command of the settings check above for the rest of the lesson (and keep doing so in Lessons 8 to 10, wherever they say the Run button), or open the folder that holds pom.xml with File → Open Folder and try again. If the Run button worked, skip this step.",
        "The terminal command starts the app from the folder you are in, so it always finds the file next to pom.xml.",
      ),
      mission(
        "Stop the app that you started with the Run button: the red square in VS Code's bar, or Ctrl+C in its terminal (and Y and Enter if it asks  Terminate batch job (Y/N)?). Wait until localhost:8080 no longer answers: the jar is built again right afterwards.",
        "It has stopped when the browser can no longer reach localhost:8080.",
      ),
      mission(
        "Build again and look inside. Run this in the terminal and wait for BUILD SUCCESS:\n\n" +
          MVNW_PACKAGE_COMMAND +
          "\n\nCopy the new jar into canteen-work, rename the copy to  inside-after.zip  (a different name from the first one). Look inside it the same way as in Part 1: double-click it only to look, open no file from the zip window, then close it, right-click inside-after.zip → Extract All…, leave the suggested folder name (inside-after) and press Extract. In the folder inside-after open BOOT-INF\\classes\\application.properties. Count the lines that start with spring.datasource and the lines that start with server.servlet.session.timeout. Write both numbers. Do not copy any text from the file.",
        "Look at what the database lines are and whether the others are still there: the point is that your password is no longer inside the jar. If the build ends in BUILD FAILURE with  Errors: 1  and  contextLoads,  the build's own test could not start the app: the outside file is missing, is not next to pom.xml, or its name is not application.properties (and nothing more).",
        mc(
          "Where is your MySQL password now?",
          "Only in the file next to pom.xml, in your project: it is not in the jar",
          ["In both places", "Nowhere: the app does not need it"],
          "A jar you give away now holds no password. The person running it supplies their own settings file.",
        ),
      ),
      mission(
        "Run the jar from the project folder (use your jar's name):\n\n" +
          "java -jar target\\" + JAR_NAME +
          "\n\nIt should start. The jar found the settings in the folder you started from. Stop it (click its terminal, press Ctrl+C, wait for the prompt). Then do the experiment that matters: in canteen-work make a new folder named  jar-trial.  Copy ONLY the jar into it. Open a terminal in that folder (in File Explorer, click the address bar, type  cmd,  press Enter) and run:\n\n" +
          JAR_RUN_HERE_COMMAND +
          "\n\nWrite what the terminal says.",
        "It does not start. You should see  APPLICATION FAILED TO START  and  Failed to configure a DataSource: 'url' attribute is not specified.  The jar no longer carries the database settings, and the folder you started from has no file.",
        mc(
          "Why does the same jar start in one folder and fail in the other?",
          "The settings are not inside it any more: it reads the file from the folder it is started from, and the new folder has none",
          ["The jar broke when it was copied", "Windows blocks new folders"],
          "That is the price of keeping the password out of the jar, and the reason a handover needs a README.",
        ),
      ),
      mission(
        "Give the jar its settings. Copy the application.properties that is next to pom.xml into jar-trial, next to the jar. Run the same command in the same terminal again. Wait for Started CanteenWebApplication, then open localhost:8080/login.html. Then run this line in the console and write the answers. It only reads, signed out, and writes nothing:\n\n" +
          JAR_DATABASE_REACHED +
          "\n\nWhen you have finished, stop the app as the step  Stop the jar in jar-trial  says.",
        "Now it starts, the menu answers and a wrong sign-in is refused with the usual sentence. The one thing that changed is the file in the folder.",
        mc(
          "What does  staff_table_answers: true  tell you?",
          "The app reached MySQL with the settings from the outside file, and the staff table answered a sign-in with the usual 401 instead of a database error",
          ["That the password is correct for every account", "That the jar has no password"],
          "A 500 with a database message would mean the settings file was found but wrong.",
        ),
      ),
      mission(
        "Stop the jar in jar-trial. Click the title bar of its window (the bar at the top, not inside the window) and press Ctrl+C. If the prompt does not come back, press Esc and then Ctrl+C again. Clicking inside this window can start a text selection that pauses the app, and a window that seems frozen after such a click carries on when you press Esc. Keep the folder jar-trial for now: the checkpoint starts the jar from it again, and the lab called Tidy up after the checkpoint ends with deleting it, because it holds your real password.",
        "It has stopped when the prompt comes back (a line that ends with >) and localhost:8080 no longer answers.",
      ),
      paste(
        "Add Part 2 to notes.md: which lines moved and why, how you checked the jar no longer holds them, what happened when you ran the jar from a folder with no file, and what the folder you start from has to do with it. Do not write any password.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-settings-outside",
    title: "🧪 Part 2 · Checkpoint: the password is out of the jar",
    intro:
      "The first task is three numbers you counted in the folder inside-after and in your project. The second runs in the console of a jar you started from a folder that holds the file. It only reads, signed out, and writes nothing. When you have pasted both answers, do the lab called Tidy up after the checkpoint: it deletes every copy you made.",
    tasks: [
      {
        goal: "Open the folder inside-after again and look at the file you made next to pom.xml. Then paste ONE line of JSON with three numbers, in this form: {\"datasource_lines_inside\":\"N\",\"session_line_inside\":\"N\",\"datasource_lines_outside\":\"N\"}. datasource_lines_inside is how many lines START with spring.datasource in BOOT-INF\\classes\\application.properties in the folder inside-after. session_line_inside is how many lines START with server.servlet.session.timeout in that same file. datasource_lines_outside is how many lines start with spring.datasource in the application.properties next to pom.xml. Replace each \"N\", quotes and all, with the number you counted. Never write your password.",
        checks: [
          { is: "object", message: "This should be one JSON object with three numbers, like the form above." },
          { types: { datasource_lines_inside: "number", session_line_inside: "number", datasource_lines_outside: "number" }, message: "Every N must be replaced with a number, written without quotes." },
          { path: "datasource_lines_inside", equals: 0, message: "The jar still holds database lines. Cut every spring.datasource line out of src/main/resources/application.properties, build again, and count in the NEW jar." },
          { path: "session_line_inside", equals: 1, message: "The jar's file should keep the session timeout line: only the database lines move out. Count only lines that START with server.servlet.session.timeout." },
          { path: "datasource_lines_outside", atLeast: 3, message: "The file next to pom.xml should hold your database lines (at least the three that name the database, its user and its password): count only the lines that start with spring.datasource." },
        ],
        hint: "Inside the jar the database lines are gone and the other lines stay. Outside the jar, in your folder, only the database lines live.",
        solution: SETTINGS_SOLUTION,
        example: EXH.r7Settings,
        previousStage: PREVH.r7Settings,
        explain: "The jar is clean: nothing in it is yours alone. Your password lives in a file on your computer.",
      },
      {
        goal: "Start the jar from jar-trial, the folder that holds the jar AND your application.properties (stop the other copy first if one is running), open localhost:8080/login.html, press F12 → Console, and run this line. Paste what it copies.",
        command: JAR_DATABASE_REACHED,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "reached_the_app", equals: true, message: "The app did not answer this line. Did the jar start (look for Started CanteenWebApplication)? If the terminal shows a DataSource failure, the folder you started from has no application.properties." },
          { path: "menu_status", equals: 200, message: "The menu should answer 200: is the database address in your file right, and is MySQL running?" },
          { path: "info_status", equals: 200, message: "The canteen's info should answer 200 too: it is read from the same database, so a failing answer here means the settings from outside are not reaching it." },
          { path: "menu_has_rows", equals: true, message: "The menu should have rows: the file's address may point at a different, empty schema." },
          { path: "staff_table_answers", equals: true, message: "A sign-in with a made-up name should answer 401 with your app's wrong-sign-in sentence. Anything else means the staff table was not reached." },
          { path: "no_database_error", equals: true, message: "A request ended in a 500: the database settings in the file are wrong (address, username or password)." },
        ],
        hint: "If reached_the_app is false, read the last lines of the terminal: a missing file shows Failed to configure a DataSource.",
        solution: SETTINGS_SOLUTION,
        example: EXH.r7Database,
        explain: "The same jar, with its settings supplied from outside, reaches the same database.",
      },
    ],
  },
  {
    kind: "quest",
    id: "tidy-after-settings-outside",
    inline: true,
    title: "🧹 Part 2 · Tidy up after the checkpoint",
    intro:
      "The copies you made hold your real settings. Delete them all for good, then canteen-work holds none of the copies you made, and the file next to pom.xml in your project is the only file you know of that holds your password. Programs can keep their own hidden history of files they opened, which you cannot see: that is why the password must be one you use for nothing else. canteen-work itself stays: the next lesson uses it.",
    missions: [
      mission(
        "Stop the jar. Click the title bar of its window and press Ctrl+C. If the prompt does not come back, press Esc and then Ctrl+C again.",
        "It has stopped when the prompt comes back and localhost:8080 no longer answers.",
      ),
      mission(
        "Close every cmd window you opened in jar-trial: click the X of each window. Windows will not delete a folder while a window is still open in it, and says  Folder In Use.",
        "If Windows still says  Folder In Use,  a window is still open in that folder: close it and try again.",
      ),
      mission(
        "Delete every copy you made for good. In File Explorer go to canteen-work (address bar: %USERPROFILE%\\canteen-work). Delete the folder jar-trial (it holds a copy of your real settings), inside-after.zip and the folder inside-after, and inside-before.zip and the folder inside-before too if they are still there (they hold your database password in plain text). Select them and press Shift+Delete, then confirm.",
        "Shift+Delete skips the Recycle Bin. If one of them is already gone, skip it.",
      ),
      mission(
        "Only if any of them went to the Recycle Bin instead: open the bin and delete only those items there. If you used Shift+Delete, skip this step.",
        "The bin shows the name of each item. Select just those.",
      ),
    ],
  },
];
