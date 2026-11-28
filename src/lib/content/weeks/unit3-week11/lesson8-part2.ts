// unit3-week11 · Lesson 8, Part 2 — the handoff folder: the jar, a settings template with no real secret in it, setup.sql and a README.txt written as numbered steps
//
// Starts from stage L8, ends at L8P2: canteen-handoff holds the jar, application.properties (HANDOFF_PROPERTIES: two placeholders, server.port=8081 and its own
// cookie name), setup.sql and README.txt as first written (README_TXT_A). L8D is the folder whose template forgot the cookie-name line; the folder whose
// setup.sql forgot the specials table is not a stage: it is made by setupSqlWithoutSpecials() in login-snippets.ts. Observed on a real build (macOS; Windows NOT run), 2026-11-21:
//  - a folder of those four files, copied to an empty place, the placeholders replaced and the jar started from it, runs against a schema made only by setup.sql;
//  - two copies on one computer share cookies (a cookie ignores the port): with both on the name JSESSIONID, signing in on the second made the first copy send the
//    person to login.html; with the template's CANTEEN_HANDOFF name both stay signed in, and Chrome shows both cookies (Lesson 9 does this on purpose);
//  - the folder's counts as the lab's commands show them: dir /b lists four names, the placeholder search finds two lines, the cookie-name search one line, the README
//    has seven numbered steps; the jar in it (the one built after Lesson 7's Part 2) has no line starting spring.datasource in BOOT-INF/classes/application.properties and one starting
//    server.servlet.session.timeout (read with tar on macOS, which is bsdtar like the tar.exe of Windows 10 1803 and later; the Windows commands themselves were NOT run), a jar copied from before
//    that part has the datasource lines inside; canteen-try (a jar and a settings file with real values) lists two names, finds no placeholder, one cookie-name line and has no README.

import type { DayGame } from "../../types";
import { EXH2, PREVH2 } from "./captured-handoff";
import { mc, mission, paste } from "../unit3-week10/helpers";
import { codeBlock } from "@/lib/task-text";
import {
  FINDSTR_COOKIE_NAME,
  FINDSTR_OTHER_PASSWORDS,
  FINDSTR_PLACEHOLDERS,
  FINDSTR_README_JAR,
  FINDSTR_README_STEPS,
  FINDSTR_STARTER_VALUE,
  FINDSTR_STORED_VALUES,
  HANDOFF_DIR_COMMAND,
  HANDOFF_PROPERTIES,
  JAR_NAME,
  README_TXT_A,
  SETUP_OWNER_HASH,
  SETUP_SQL,
  TAR_JAR_DATASOURCE,
  TAR_JAR_SESSION,
} from "./login-snippets";

const FOLDER_SOLUTION = [
  "# ---- application.properties in canteen-handoff; the template keeps its placeholders ----",
  HANDOFF_PROPERTIES,
  "# ---- README.txt (the first draft) ----",
  README_TXT_A,
  "# ---- the folder holds the jar (its name, as dir /b lists it, ends in .jar), application.properties, README.txt and setup.sql; check it from a terminal opened in the folder ----",
  [HANDOFF_DIR_COMMAND, FINDSTR_PLACEHOLDERS, FINDSTR_COOKIE_NAME, FINDSTR_README_STEPS, FINDSTR_README_JAR, FINDSTR_OTHER_PASSWORDS, FINDSTR_STARTER_VALUE, FINDSTR_STORED_VALUES].join("\n"),
  "# ---- the two jar commands (tar ships with Windows 10 version 1803 and later and with Windows 11); use your own jar's name. They read the settings file inside the jar and print only a number. If tar is not recognised, look inside with the extract-to-a-folder method of Lesson 7, count the same two kinds of lines yourself, and delete the copy and the folder afterwards ----",
  [TAR_JAR_DATASOURCE, TAR_JAR_SESSION].join("\n"),
  "-- setup.sql is the file of Part 1 (it starts: " + SETUP_SQL.split("\n")[0] + "). The one line that makes the starter account is the only line that holds a stored value, and it holds the published one:",
  SETUP_SQL.split("\n").filter((line) => line.includes(SETUP_OWNER_HASH)).join("\n"),
].join("\n\n");

export const lesson8Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-handoff-folder",
    inline: true,
    title: "🛠️ Part 2 · Lab: the handoff folder and its README",
    intro:
      "Part 1 made the database. Part 2 puts together the folder a stranger gets: the jar, a settings template, setup.sql and README.txt. Everything goes into canteen-handoff, in canteen-work. Nothing that holds your real MySQL password or any real sign-in word goes in.",
    missions: [
      mission(
        "Build the jar again only if you changed a file under src since you built it (the pages are in the jar too). If your class copy (the one that runs from your project, on localhost:8080) is running, stop it first: click the terminal that runs it, press Ctrl+C (if it asks  Terminate batch job (Y/N)?  type Y and press Enter) and wait until the prompt comes back. Then, in a terminal opened in your project folder, build with this command:\n\n.\\mvnw.cmd clean package\n\nStart your class copy again only when you need it. The copy in canteen-try keeps its own jar and does not need to stop.",
        "If you changed nothing since the build of the last lesson, skip this step.",
      ),
      mission(
        "The jar. Copy the jar from your project's target folder into canteen-handoff (the file ending in .jar, not .original). setup.sql is already in the folder from Part 1.",
        "The jar's name is your project's name with a version, for example  " + JAR_NAME + " . Use the name you see.",
        mc(
          "Why does the folder hold the jar and not your project?",
          "The jar is the whole program in one file: the other person needs no VS Code, no source and no Maven",
          ["The project is too big to copy", "The jar contains your database"],
          "That is what Lesson 7 built the jar for.",
        ),
      ),
      mission(
        "The settings template. In canteen-handoff make the file application.properties the way you made it in canteen-try: New → Text Document, rename it with the extension showing, and open it in VS Code with File → Open File… (a double-click asks which program to use). Copy this text with its Copy button and paste it, without changing it. Keep the words in capitals: they are placeholders, and the other person replaces them with their own user and password:\n\n" +
          codeBlock(HANDOFF_PROPERTIES) +
          "\n\nDo not put your own MySQL user or password in this file: this is the file that goes to the other person.",
        "Check the name: it must be application.properties, not application.properties.txt.",
        mc(
          "Why does the file have placeholders and no real values?",
          "The user and password are different on every computer, and a real password in a file you hand over is a leak",
          ["MySQL needs the capitals", "The jar replaces them by itself"],
          "The other person fills in their own values. Yours stays on your computer.",
        ),
      ),
      mission(
        "Look at the last line of the template. It gives this copy its own session cookie name. A cookie belongs to the address localhost and ignores the port, so two copies on one computer would use the same cookie name and overwrite each other's sign-in. Lesson 9 shows it happening. Write in your own words what the line is for.",
        "The class copy keeps the default cookie name. This copy gets another one, so both can stay signed in.",
        mc(
          "Two copies of the canteen run on localhost, on ports 8080 and 8081, with the same cookie name. What happens when you sign in on the second?",
          "Its cookie replaces the first copy's cookie, because the browser keeps one cookie per name for localhost and ignores the port: the first copy no longer knows you",
          ["Nothing: the port keeps cookies apart", "Both copies share one account"],
          "That is why the template names its cookie.",
        ),
      ),
      mission(
        "The README. In canteen-handoff make README.txt: copy this first draft with its Copy button and paste it. It is written for a person who was not in your class and has only this folder:\n\n" +
          codeBlock(README_TXT_A) +
          "\n\nRead it as that person. Each step is one thing to do, in order.",
        "Numbered steps beat paragraphs: a person following instructions needs to know where they are. If a step asks for more than one action, split it.",
        mc(
          "Who is the README for?",
          "A person who has the folder and nothing else: not your notes, not your lessons, not you",
          ["You, to remember what to do", "Your project's source code"],
          "Everything you know and the README does not say is a place where the other person gets stuck. You will find those places in the next lesson.",
        ),
      ),
      mission(
        "Put your jar's name in the README. Step 4 of the README (the java -jar line) names the jar of the example project. Your jar may have another name. Open a command window (cmd) in canteen-handoff: in File Explorer open the folder, click the address bar, type cmd and press Enter. You know it is cmd when the line you type on starts with the folder's path and has no  PS  in front, because VS Code's terminal starts PowerShell, where these commands do not work. Run this, read the name of the file that ends in .jar, and write that name in step 4 of the README instead:\n\n" +
          HANDOFF_DIR_COMMAND +
          "\n\nThe other person types exactly what the README says, so it must name the file that is in the folder.",
        "Use the name you see in the list, not the example's.",
      ),
      mission(
        "Read the folder with commands. Use a cmd window opened in canteen-handoff (in File Explorer open the folder, click the address bar, type cmd and press Enter; no  PS  in front of the line). In the black window run these one at a time and write what each prints (count the lines; for the java -jar search, read the jar's name in the line). If a command prints an error instead of a number or a line, check that the window is cmd (no  PS  in front of the line) and that you copied the command whole:\n\n" +
          HANDOFF_DIR_COMMAND +
          "\n\n" +
          FINDSTR_PLACEHOLDERS +
          "\n\n" +
          FINDSTR_COOKIE_NAME +
          "\n\n" +
          FINDSTR_README_STEPS +
          "\n\n" +
          FINDSTR_README_JAR,
        "The first lists the names in the folder, the second the template's placeholder lines, the third the cookie-name line, the fourth the numbered lines of the README, the fifth the line of the README that runs the jar. These commands never show a password.",
        mc(
          "Which command shows that the template still has its placeholders?",
          "The second one: it finds the lines that still say YOUR_MYSQL",
          ["dir /b", "The one that searches for the cookie name"],
          "If it finds nothing, you replaced the placeholders: put them back before you hand the folder over.",
        ),
      ),
      mission(
        "Check that no other password is in the folder. Run this in the same black window. It prints a number and nothing else. Write it:\n\n" +
          FINDSTR_OTHER_PASSWORDS,
        "It looks at the password line of the template and counts the lines that are not the placeholder. If it prints a number you did not expect, open the file and put the placeholder back.",
        mc(
          "Why does the command print only a number?",
          "So that, even when the answer is wrong, a real password is never shown on the screen or in a screenshot",
          ["Because numbers are shorter", "Because findstr cannot show text"],
          "Check without printing: that is how to look for a secret.",
        ),
      ),
      mission(
        "Check that setup.sql holds no stored value of yours. setup.sql goes to another person, so the only stored form of a word in it may be the starter account's published one. If you ever pasted the stored value of your own class account into it, it would go out with the folder. In the same black window (opened in canteen-handoff) run these two, one at a time. Each prints a number and nothing else. Write both:\n\n" +
          FINDSTR_STARTER_VALUE +
          "\n\n" +
          FINDSTR_STORED_VALUES,
        "The first counts the lines of setup.sql that hold the published starter value, the one the lab gave you. The second counts the lines that hold any stored value at all: every stored value begins with the same two characters, a dollar sign and a 2. A number you did not expect means another stored value is in the file, or the starter one was changed: open setup.sql and put the lab's INSERT line for staff back, letter for letter.",
        mc(
          "Why count the lines with the published value AND the lines with any stored value?",
          "The first shows that the starter account is the one the README describes; the second shows that no other stored value is in the file, whoever it belongs to",
          ["Because findstr cannot count only one", "Because the second one shows the password"],
          "Both commands print only a number, so even a wrong file shows no word and no stored value on the screen.",
        ),
      ),
      mission(
        "Check that the jar holds no database settings. The jar goes to the other person too, and a jar built before Part 2 of the last lesson still has your real settings inside it, in plain letters: the text files of the folder say nothing about that. In the same black window run these two, one at a time, with your own jar's name in place of the example's. Each prints a number and nothing else, never a line of settings. Write both:\n\n" +
          TAR_JAR_DATASOURCE +
          "\n\n" +
          TAR_JAR_SESSION,
        "tar comes with Windows 10 (version 1803 and later) and Windows 11. It reads the one file inside the jar and passes it on without saving it anywhere. The command with spring.datasource counts the lines of that file that start with spring.datasource. The command with the session timeout counts the lines that start with the session timeout setting, a line that stays in the jar: it shows that the spring.datasource command really read the file, because a tar that failed prints no line for either. If the number of the spring.datasource command is not the one a jar built after Part 2 of the last lesson gives, this is an older jar: stop your class copy if it is running (click the terminal that runs it, press Ctrl+C and wait for the prompt), build again in your project, copy the new jar into canteen-handoff in place of it, and run both again. If cmd says  tar  is not recognized, look inside the way you did in Lesson 7: copy the jar into canteen-work, rename the copy to .zip, extract it into a new folder, open BOOT-INF\\classes\\application.properties in Notepad and count the lines of those two kinds yourself, copying none of them. Then delete that copy and that folder: if the jar is an old one, they hold your password.",
        mc(
          "Why look inside the jar and not only at the text files of the folder?",
          "A jar built before the settings moved out still carries them inside, and it is the file that goes to the other person: the template and setup.sql say nothing about what is in the jar",
          ["The jar is checked by setup.sql", "The jar copies its settings from the template"],
          "Check the thing you hand over, not only the files beside it.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: what is in canteen-handoff and why each file is there, what each of the commands showed, why the template has placeholders and its own cookie name, and who the README is written for. Do not write any password.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-handoff-folder",
    title: "🧪 Part 2 · Checkpoint: the folder you would hand over",
    intro:
      "This task is nine numbers and two names you read from the folder, and from the jar inside it, with the commands of the lab. It reads files in canteen-handoff only, and never asks for a password.",
    tasks: [
      {
        goal:
          "Open a command window (cmd) in canteen-handoff: in File Explorer open the folder, click the address bar, type  cmd  and press Enter. You know it is cmd when the line you type on starts with the folder's path and has no  PS  in front. VS Code's terminal and its Open in Terminal start PowerShell instead, where these commands do not work. Run the ten commands of the lab in three groups: do one group, write its values, then do the next." +
          "\n\nGroup 1: the folder and the template.\nCommands: the list of names in the folder, the search for the placeholder lines, the search for the cookie-name line.\nValues: files_in_folder is how many names the list shows; placeholder_lines is how many lines the placeholder search printed; cookie_name_lines is how many lines the cookie-name search printed. jar_name is the name of the jar in the list." +
          "\n\nGroup 2: the README, the password check and setup.sql.\nCommands: the search for the numbered steps, the search for the java -jar line, the password check, the search that counts the published starter value, the search that counts any stored value.\nValues: readme_steps is how many lines the search for the numbered steps printed; other_password_lines, starter_value_lines and stored_value_lines are the numbers their commands printed. readme_jar_name is the word after java -jar in the line the java -jar search printed." +
          "\n\nGroup 3: the jar.\nCommands: the one that counts the database-settings lines inside the jar, the one that counts the session-timeout lines.\nValues: jar_settings_lines and jar_session_lines, each the number its command printed." +
          "\n\nThen paste ONE line of JSON with nine numbers and two names, in this form: {\"files_in_folder\":\"N\",\"placeholder_lines\":\"N\",\"cookie_name_lines\":\"N\",\"readme_steps\":\"N\",\"other_password_lines\":\"N\",\"starter_value_lines\":\"N\",\"stored_value_lines\":\"N\",\"jar_settings_lines\":\"N\",\"jar_session_lines\":\"N\",\"jar_name\":\"WRITE_THE_NAME\",\"readme_jar_name\":\"WRITE_IT\"}. Replace WRITE_THE_NAME and WRITE_IT with the two names, inside the quotes. Replace each \"N\", quotes and all, with a number. Never write a password, a stored value or a line of settings.",
        checks: [
          { is: "object", message: "This should be one JSON object with eleven values, like the form above." },
          { types: { files_in_folder: "number", placeholder_lines: "number", cookie_name_lines: "number", readme_steps: "number", other_password_lines: "number", starter_value_lines: "number", stored_value_lines: "number", jar_settings_lines: "number", jar_session_lines: "number" }, message: "Every N must be replaced with a number, written without quotes." },
          { path: "jar_name", endsWith: ".jar", message: "jar_name should be the name of the jar that dir /b lists in canteen-handoff, written as that list shows it. A jar's name ends in .jar: a name that goes on after that is the other, small file of target, which cannot run alone. Copy the other file into the folder." },
          { path: "readme_jar_name", endsWith: ".jar", message: "readme_jar_name should be the jar's name as the java -jar line of README.txt writes it: the word after java -jar, ending in .jar. Run the java -jar search in canteen-handoff and read that line." },
          { path: "readme_jar_name", sameAs: "jar_name", message: "The jar named in the java -jar line of README.txt is not the jar in the folder. The other person types what the README says, so the command would fail for them. Open README.txt and write the name that dir /b shows." },
          { path: "files_in_folder", equals: 4, message: "List the names with dir /b and count them. Every name in it should be a file the lab told you to put there, and no other: move any other file out, and add any you missed." },
          { path: "placeholder_lines", equals: 2, message: "The template must keep its placeholders: it is the file that goes to another person. A real MySQL user or password in it is what must never be handed over. Put YOUR_MYSQL_USERNAME and YOUR_MYSQL_PASSWORD back." },
          { path: "readme_steps", equals: 7, message: "The numbered-steps search prints a line for each numbered step of README.txt. Run it in canteen-handoff and count what it printed, then read README.txt: is every step typed, each on its own line that starts with its number and a dot?" },
          { path: "starter_value_lines", equals: 1, message: "The first of the two setup.sql commands counts the lines of setup.sql that hold the published starter value, and the line that makes the starter account must be one of them. A number that is not the right one means setup.sql carries another stored value, or the starter one was changed: open setup.sql and put the lab's INSERT line for staff back, letter for letter." },
          { path: "stored_value_lines", equals: 1, message: "The second of the two setup.sql commands counts every line of setup.sql that holds a stored value of any kind. Only the starter account's may be in the file you hand over: another one, even one of your own account, must be taken out, and the starter value put back." },
          { path: "other_password_lines", equals: 0, message: "The template holds a password line that is not the placeholder: your real MySQL password would go out with the folder. Put YOUR_MYSQL_PASSWORD back, and check the user line too." },
          { path: "jar_settings_lines", equals: 0, message: "The jar in canteen-handoff still has database settings inside it: it was built before they moved out of the jar (Lesson 7, Part 2), so your real password goes out with it. Stop your class copy if it is running (click the terminal that runs it, press Ctrl+C and wait for the prompt), then build again in your project, copy the new jar into canteen-handoff in place of this one, and delete the old one. If you extracted a copy of the old jar to look inside, delete that copy and its folder too." },
          { path: "jar_session_lines", equals: 1, message: "The second jar command counts a line that stays in the jar, so it shows whether the spring.datasource command really read the jar's settings file. If this number does not fit, tar could not read it: is the cmd window in canteen-handoff, is the name the one dir /b lists, and is it the .jar and not the .original? If cmd says tar is not recognized, look inside the way Lesson 7 did." },
          { path: "cookie_name_lines", equals: 1, message: "The template should have its own session cookie name line. Without it, two copies on one computer sign each other out. Count the lines that START with server.servlet.session.cookie.name=." },
        ],
        hint: "Run the commands in canteen-handoff itself and read what each one prints. Open the folder in File Explorer too, and compare it with the lab step by step.",
        solution: FOLDER_SOLUTION,
        example: EXH2.r8Folder,
        previousStage: PREVH2.r8Folder,
        explain: "A folder with its files, no real secret in it, a template that keeps two copies apart, and instructions.",
      },
    ],
  },
];
