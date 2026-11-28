// unit3-week11 · Lesson 7 — one program: build the jar, run it with java -jar, see what is inside it, and move the database settings out
//
// Starts from stage L6P2 (the final Java and pages); the lab builds L7 (the jar, settings inside) and Part 2 reaches L7P2 (settings in a file beside
// the project and beside the jar). Nothing in the Java changes. Observed on a real build (Spring Boot 4.1.1, Java 17.0.18, Maven 3.10.1, MySQL 8.0,
// macOS; the Windows commands, the Windows 10 and 11 menu wording and %USERPROFILE%\canteen-work (made inside the student's own profile, outside any synced folder) were NOT run or checked on Windows), 2026-11-21:
//  - `./mvnw clean package`: "Tests run: 1, Failures: 0, Errors: 0, Skipped: 0" (the generated test; it passes even with MySQL stopped: the data
//    source connects lazily), "Building jar: …/target/canteen-web-0.0.1-SNAPSHOT.jar", "BUILD SUCCESS", "Total time: 4.591 s" (warm);
//    target holds canteen-web-0.0.1-SNAPSHOT.jar (25571595 bytes, modified date 1 Feb 1980) and canteen-web-0.0.1-SNAPSHOT.jar.original (56292 bytes);
//  - the jar: META-INF/MANIFEST.MF has "Main-Class: org.springframework.boot.loader.launch.JarLauncher" and
//    "Start-Class: com.example.canteen.CanteenWebApplication"; BOOT-INF/classes/static/ holds the pages (8 .html files in the rig), BOOT-INF/classes/com/
//    example/canteen/ the classes, BOOT-INF/lib/ 49 libraries, BOOT-INF/classes/application.properties the settings (3 lines start with spring.datasource,
//    password included in plain text, 1 line starts with server.servlet.session.timeout);
//  - a jar started from the project folder runs the whole site (login.html 200, /api/info 200, menu 200, /api/staff/snacks 401 "Sign in first");
//  - the page files are copied into the jar when it is built: with the jar running, a changed <title> in the source file is not served; after a new
//    build and a restart it is;
//  - `java -jar target/…jar` before packaging, or from the wrong folder: "Error: Unable to access jarfile target/canteen-web-0.0.1-SNAPSHOT.jar";
//  - port taken: "Web server failed to start. Port 18311 was already in use." + "Action: Identify and stop the process that's listening on port 18311 or
//    configure this application to listen on another port."; Java 11: "Error: LinkageError occurred while loading main class
//    org.springframework.boot.loader.launch.JarLauncher" / "java.lang.UnsupportedClassVersionError: … class file version 61.0 … up to 55.0".
// No video: the only transcript that could be read adds the Maven plugin by hand in an IDE other than VS Code (see the log).

import type { DayPlan } from "../../types";
import { lesson7Part2 } from "./lesson7-part2";
import { EXH, PREVH } from "./captured-handoff";
import { JAR_SITE_RUNS } from "./handoff-commands";
import { mc, mission, paste, bq } from "../unit3-week10/helpers";
import { JAR_NAME, JAR_RUN_COMMAND, MVNW_PACKAGE_COMMAND } from "./login-snippets";

/** What a student sees when the checkpoint fails: the commands, and where in the extracted folder each value is read. */
const JAR_SOLUTION = [
  MVNW_PACKAGE_COMMAND,
  "dir target",
  JAR_RUN_COMMAND,
  "// In the folder you extracted from the zip (a copy of the jar renamed to .zip): META-INF\\MANIFEST.MF has the line  Main-Class: …  ; the folder BOOT-INF\\classes\\static holds the pages ; the file BOOT-INF\\classes\\application.properties is the settings file.",
].join("\n\n");

export const lesson7: DayPlan = {
  day: "Day 4",
  focus: "One program: build the jar, run it with java -jar, find the pages and your password inside it, and move the database settings out",
  warmupGame: {
    kind: "quest",
    id: "warmup-hand-it-over",
    title: "🔎 Warm-up: what would someone else need?",
    intro: "Your canteen runs on your computer, started by VS Code. Imagine giving it to someone who has never seen VS Code.",
    missions: [
      mission(
        "List what a person would need on their computer to run your canteen the way you do now. Write your list, then compare it with the three choices below.",
        "Think about how YOU start it, what it talks to, and what it needs installed.",
        mc(
          "Which list is the shortest that is still true for the way you run it now?",
          "VS Code with the Java extensions, Java 17, your whole project folder, and MySQL with your school database",
          ["Only a browser", "Only your project's .java files"],
          "Right now the app runs as source files, built on the fly by VS Code. This lesson shrinks that list.",
        ),
      ),
      mission(
        "Some of that list is the person's own computer and some is your project. Which of VS Code, Java, MySQL and the pages is the biggest thing you would rather not hand over?",
        "You cannot copy VS Code into a folder and give it away like a file.",
        mc(
          "What would you most like to NOT need on the other computer?",
          "VS Code: a person who only wants to run the canteen should not need an editor",
          ["The pages", "Java: the app is written in it"],
          "A jar file is the answer to that: the app and everything it uses, in one file Java can run by itself.",
        ),
      ),
      mission(
        "Your application.properties has a line with your MySQL password. If you handed over the whole project folder, who could read it?",
        "A folder is just files. What does a person do to read a text file?",
        mc(
          "Who can read your database password if they have your project?",
          "Anyone who opens the file: it is plain text",
          ["Nobody: Spring hides it", "Only people who have MySQL"],
          "Keep this question in mind. By the end of this lesson you will have found the password somewhere you did not expect, and moved it.",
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
      title: "🛠️ Part 1 · Real lab: build the jar and look inside",
      intro:
        "You will turn your project into one file, run it without the Run button, and open it to see what is inside. You use the terminal of VS Code. Commands that start with .\\ work the same in cmd and PowerShell. Nothing changes in your Java.",
      missions: [
        mission(
          "Stop your app (the red square) so it does not hold port 8080; it has stopped when localhost:8080 no longer answers. In VS Code open Terminal → New Terminal. The terminal must be IN your project folder, the one that holds pom.xml. Type this and press Enter:\n\n" +
            "dir pom.xml" +
            "\n\nWrite what it prints.",
          "If it says it cannot find the file, you are in the wrong folder. In the Explorer panel, right-click the project folder and choose Open in Integrated Terminal.",
          mc(
            "Why must the terminal be inside the project folder?",
            "The wrapper (mvnw.cmd) and pom.xml are found in the folder you are in: from another folder the command is not found",
            ["Windows only runs commands in one special folder", "VS Code needs it to save files"],
            "Every command of this lesson looks for files in the folder it was started from. Remember that: it comes back in Part 2.",
          ),
        ),
        mission(
          "Build the jar. In the same terminal run this command. The first time it may download things for a few minutes. Wait for it to end:\n\n" +
            MVNW_PACKAGE_COMMAND +
            "\n\nNear the end look for three things and write them: a line with  Tests run:  and  Failures: 0,  a line that starts with  [INFO] Building jar:,  and the last big word,  BUILD SUCCESS.",
          "If it says  mvnw.cmd  is not recognized, you are in the wrong folder, or you left out the  .\\  at the start. If it ends in BUILD FAILURE, read the first red line: it names the file and the line of your Java.",
          mc(
            "The build runs your project's test and says Failures: 0. Does that prove MySQL works?",
            "No: that test only starts the app's pieces, and the app connects to MySQL later, so the build passes even with MySQL switched off",
            ["Yes: it sends a real request", "Yes: it checks the password"],
            "A passing build says your code compiles and starts. It does not say the database is there.",
          ),
        ),
        mission(
          "Find the jar. Run this and look at the list:\n\n" +
            "dir target" +
            "\n\nYou should see two files whose names start the same way and end in .jar and .jar.original. Write their names and which is much bigger. (The date shown for the jar may look very old: that is normal.)",
          "Your jar's name is your project's name with a version, for example  " + JAR_NAME + " . Use the name you see, not this one.",
          mc(
            "Which file is the one you can run?",
            "The big one, ending in .jar: it holds your classes AND every library; the .original is only your own classes",
            ["The .original: it is the first copy", "Neither: you must extract them first"],
            "Spring Boot packages your classes together with all the libraries they need. That is why the jar is tens of megabytes.",
          ),
        ),
        mission(
          "Run the jar. Make sure nothing else is using port 8080, then run this in the terminal (use your own jar's name):\n\n" +
            JAR_RUN_COMMAND +
            "\n\nWait for a line with  Started CanteenWebApplication  and write it. Then open localhost:8080/login.html and sign in (forgot your word? see the step called  Only if you ever forget this word  in Lesson 6). The sign-in is new: every start begins with nobody signed in. Leave the jar running: the page-edit experiment below uses it, and says when to stop it.",
          "If it says  Unable to access jarfile,  the terminal is in the wrong folder or the build did not finish. If it says the port was already in use, something else is running on 8080: stop your VS Code run first.",
          mc(
            "You ran the app without the Run button and without VS Code's help. What did that prove?",
            "The jar holds everything the app needs to run: only Java and the database are needed on the computer",
            ["Nothing: VS Code was still running it", "That MySQL is not needed"],
            "This is the program you can hand to someone: one file and Java.",
          ),
        ),
        mission(
          "Are the pages inside? The jar you just started should still be running. In VS Code open src/main/resources/static/login.html and add the word  EDITED  at the start of the text between  <title>  and  </title> . Save. In the browser open localhost:8080/login.html and press Ctrl+Shift+R. Write what the browser tab says. Then stop the jar: click its terminal and press Ctrl+C. It has stopped when the prompt comes back (a line that ends with >) and localhost:8080 no longer answers; if it does not stop, close the terminal with the bin icon, then open a new one (Terminal → New Terminal) in your project folder: type  dir pom.xml  and check that it finds the file. Run the build command again, run the jar again, and look at the tab once more.",
          "The first time the tab still shows the old title: the running jar serves its own copy of the page. After a new build and a new start it shows EDITED. Take the word out again afterwards (you rebuild when you look inside the jar).",
          mc(
            "Why did the running jar not show your edit?",
            "The pages were copied INTO the jar when it was built: the running program never looks at your source folder",
            ["The browser cached it forever", "The edit was not saved"],
            "That is the difference from the Run button: the app run by VS Code reads your files as they are; the jar reads its own copy.",
          ),
        ),
        mission(
          "What the work folder is for. Your real database password lives in your project's settings file, application.properties (in src/main/resources), and in everything built from it: this lesson is about to show you that. Part 2 moves it. Every extra copy of it is made in one work folder, so that none is made anywhere else, and every extra copy is deleted when its job is done. So that folder must be only on this computer and only yours.",
          "A password lives in as few places as possible.",
        ),
        mission(
          "Where the work folder must not go. The Desktop is not always only on this computer: on many Windows 11 computers it is saved to the cloud (OneDrive), and deleting a file here does not always remove the saved copy. A folder at the top of the C: drive can be read by every account on a shared computer. So you make it in your own profile, the folder that holds Desktop, Documents and Downloads.",
          "Your own profile is not in OneDrive's Desktop or Documents, and it is the place for the work folder. On some school networks the whole profile is copied to a server: one more reason this password is used for nothing else.",
          mc(
            "Why does a copy of your jar, which holds your database password, not go on the Desktop?",
            "The Desktop may be synced to the cloud, and a synced copy can stay there after you delete the file",
            ["The Desktop is too small", "Windows hides files on the Desktop"],
            "A password lives in as few places as possible. It lives in your project; the work folder is where every extra copy is made and then deleted, so none is made anywhere else.",
          ),
        ),
        mission(
          "Make the work folder. Open File Explorer, click the address bar, type  %USERPROFILE%  and press Enter. You are now in the folder that holds Desktop, Documents and Downloads: stay in it, do not open any of those. Right-click an empty place, choose New → Folder and name it  canteen-work.  Open it and click the address bar. Write what the address bar says. One honest limit: your project folder was made in an earlier week, and if it sits in a synced folder such as Documents or OneDrive, that was a choice made then, and the file with your password is synced with it. That is why the MySQL password you use here should be one you use for nothing else.",
          "The address must read  C:\\Users\\your name\\canteen-work  and must NOT contain the words OneDrive, Desktop or Documents. If it does, you made the folder inside one of those: delete it, go up to the folder that holds Desktop, Documents and Downloads (type  %USERPROFILE%  in the address bar) and make it there. Wherever the lessons say canteen-work, this is the folder; to open it again, type  %USERPROFILE%\\canteen-work  in File Explorer's address bar and press Enter.",
        ),
        mission(
          "Stop the jar and build once more. First stop the jar: click its terminal, press Ctrl+C, and wait until the prompt comes back (a line that ends with >) and localhost:8080 no longer answers. A build cannot replace a jar that is still running. Take the word EDITED out of login.html again and build once more.",
          "Use the same build command as before and wait for BUILD SUCCESS.",
        ),
        mission(
          "Copy the jar and rename the copy. Copy the jar from target into canteen-work. In File Explorer turn on file name extensions (Windows 11: View → Show → File name extensions; Windows 10: the View tab → tick File name extensions), and rename the COPY to  inside-before.zip  (a jar is a zip file).",
          "Never rename the original in target, only the copy: the original must stay a .jar.",
        ),
        mission(
          "Look at the folders of the zip. Double-click inside-before.zip only to LOOK: write the names of the folders you see inside BOOT-INF, and the file inside META-INF. Do not open any file from inside the zip window: Windows would make a hidden temporary copy of it somewhere you cannot see.",
          "Inside BOOT-INF you should see classes and lib; META-INF holds MANIFEST.MF.",
          mc(
            "Which folder inside the jar holds your pages?",
            "BOOT-INF\\classes\\static: the same folder name as src/main/resources/static",
            ["BOOT-INF\\lib", "META-INF"],
            "classes holds your own work, lib holds the libraries. The static folder came along with your classes.",
          ),
        ),
        mission(
          "Extract it into a folder you can see. Close the zip window, right-click inside-before.zip → Extract All…, leave the name it suggests (the folder  inside-before,  next to the zip, inside canteen-work) and press Extract. Wait until the new folder opens. If Windows cannot open the zip, use 7-Zip: right-click the copy → 7-Zip → Extract to inside-before.",
          "The folder inside-before will hold your database password in plain letters, and so will the zip: you delete both in Part 2. From now on, open files only from the folder inside-before, never from the zip.",
        ),
        mission(
          "Read two things in the folder inside-before. Open META-INF\\MANIFEST.MF in Notepad and write the text after  Main-Class: . Then open the folder BOOT-INF\\classes\\static and count the files whose names end in .html.",
          "The Main-Class line names the small program that starts your app. It is not your own class: it is Spring Boot's launcher, which then starts your CanteenWebApplication (the line under it, Start-Class).",
          mc(
            "Why does Main-Class name Spring Boot's launcher and not your class?",
            "The jar has libraries inside it, and Java cannot read a jar inside a jar by itself: Spring Boot's launcher does that and then starts your class",
            ["Your class has no main method", "A jar has several main classes"],
            "Start-Class is your own class. The launcher is the door; yours is the room.",
          ),
        ),
        mission(
          "The surprise. In the folder inside-before open BOOT-INF\\classes\\application.properties in Notepad. It is the same file as in src/main/resources. Find the lines that start with spring.datasource and count them. Do not copy any of them anywhere, and do not write them down: one of them is your MySQL password. Close the file.",
          "Each line sets one thing, and one of them is a secret. It is there in plain letters, inside a file that anyone who has the jar can open with the same steps you just used.",
          mc(
            "What does that mean for a jar you hand to a friend?",
            "Your database password goes with it: anyone with the jar can read it by opening it as a zip",
            ["Nothing: a jar is encrypted", "Only people who run it can read it"],
            "That is what Part 2 fixes: the settings that differ from computer to computer move OUT of the jar.",
          ),
        ),
        paste(
          "Write Part 1 into notes.md: the two commands you used and what each made, what is in target, three things you found inside the jar, and why the jar is not safe to hand over yet. Do not write your password.",
          "Write it in your own words.",
          "Paste Part 1 of notes.md",
        ),
      ],
    },
    {
      kind: "json-check",
      id: "checkpoint-jar-built",
      title: "🧪 Part 1 · Checkpoint: the jar exists, runs, and holds your settings",
      intro:
        "The first task is what you found in the terminal and in the folder inside-before: you write four values. The second runs in the console of the running jar. It only reads, signed out, and writes nothing.",
      tasks: [
        {
          goal: "Open the folder inside-before again and look at target in the terminal. Then paste ONE line of JSON with four values, in this form: {\"jar_file\":\"WRITE_THE_NAME\",\"main_class\":\"WRITE_IT\",\"html_pages\":\"N\",\"datasource_lines_inside\":\"N\"}. Replace WRITE_THE_NAME with the name of your jar in target (the one that does not end in .original) and WRITE_IT with the text after Main-Class: in MANIFEST.MF, both inside the quotes. Replace each \"N\", quotes and all, with a number: html_pages is how many files ending in .html are in BOOT-INF\\classes\\static, and datasource_lines_inside is how many lines start with spring.datasource in BOOT-INF\\classes\\application.properties in the folder inside-before. Never write your password.",
          checks: [
            { is: "object", message: "This should be one JSON object with four values, like the form above." },
            { path: "jar_file", endsWith: ".jar", message: "jar_file should be the name of the jar in target, and its name must END in .jar: a name that goes on after .jar is the other, small file. Run  dir target  and copy the name of the big file." },
            { path: "main_class", equals: "org.springframework.boot.loader.launch.JarLauncher", trim: true, message: "main_class should be the text after Main-Class: in META-INF\\MANIFEST.MF in the folder inside-before. Is the jar built, and is the folder made from the copy you renamed to .zip?" },
            { types: { html_pages: "number", datasource_lines_inside: "number" }, message: "Every N must be replaced with a number, written without quotes." },
            { path: "html_pages", atLeast: 8, message: "Count every file whose name ends in .html in BOOT-INF\\classes\\static in the folder inside-before, not the other files. The pages of the earlier weeks and every page of this week are in the jar: if your number is small, you may be looking in the wrong folder." },
            { path: "datasource_lines_inside", atLeast: 3, message: "Open BOOT-INF\\classes\\application.properties in the folder inside-before and count the lines that START with spring.datasource (not the lines of another setting). Your file holds at least the three that name the database, its user and its password." },
          ],
          hint: "Three things come from three places: the name from  dir target,  the launcher from META-INF, the two numbers from BOOT-INF\\classes.",
          solution: JAR_SOLUTION,
          example: EXH.r7Jar,
          previousStage: PREVH.r7Jar,
          explain: "You built the jar, found the launcher that starts it, and saw the password inside. That last one is what Part 2 fixes.",
        },
        {
          goal: "Start the jar again (java -jar … in the terminal, VS Code's Run stopped), open localhost:8080/login.html, press F12 → Console, and run this line. Paste what it copies.",
          command: JAR_SITE_RUNS,
          checks: [
            { is: "object", message: "This should be one small object." },
            { path: "reached_the_app", equals: true, message: "The app did not answer this line. Is the jar running (look for Started CanteenWebApplication in the terminal), and are you on a page of localhost:8080?" },
            { path: "info_status", equals: 200, message: "The canteen's info should answer 200." },
            { path: "menu_status", equals: 200, message: "The menu should answer 200 for anyone: it is public." },
            { path: "menu_is_a_list", equals: true, message: "The menu should be a list." },
            { path: "wall_status", equals: 401, message: "A signed-out request for the staff list should answer 401: the wall is inside the jar too." },
            { path: "wall_sentence", equals: "Sign in first", message: "The wall's sentence should be  Sign in first." },
            { path: "wall_keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the five keys." },
            { path: "login_page_status", equals: 200, message: "The sign-in page should be served from the jar." },
            { path: "login_page_has_the_form", equals: true, message: "The sign-in page should hold the sign-in form." },
            { path: "staff_page_status", equals: 200, message: "The staff page file is public (the page sends a signed-out person to sign in by itself): it should answer 200." },
          ],
          hint: "If reached_the_app is false, the jar is not running. Start it from the project folder with the command of the lab.",
          solution: JAR_SOLUTION,
          example: EXH.r7Site,
          explain: "Pages, API and the sign-in wall all come out of one file.",
        },
      ],
    },
    ...lesson7Part2,
    {
      kind: "quest",
      id: "error-clinic",
      inline: true,
      title: "🩺 Error clinic: four students, four problems",
      intro: "Each patient is a real failure of this lesson, reproduced on a real build. Say what is wrong and what you would change.",
      missions: [
        mission(
          "Patient 1. A student types  java -jar target\\canteen-web-0.0.1-SNAPSHOT.jar  and the terminal answers  Error: Unable to access jarfile target\\canteen-web-0.0.1-SNAPSHOT.jar.",
          "Which folder is the terminal in, and does that folder have a folder named target with the jar inside?",
          mc(
            "What are the two likely causes?",
            "The jar was never built (or the build failed), or the terminal is not in the project folder, so there is no target folder in it",
            ["Java is too new", "MySQL is stopped"],
            "Run  dir target  in the same terminal. If that finds nothing, the problem is the folder or the build.",
          ),
        ),
        mission(
          "Patient 2. A student starts the jar and the terminal says  Web server failed to start. Port 8080 was already in use.",
          "What else might be using port 8080 right now?",
          mc(
            "What should she do?",
            "Stop the other copy of the app (the VS Code run, or an older terminal): two programs cannot listen on one port",
            ["Delete the jar", "Reinstall Java"],
            "The message even tells her: identify and stop the process that is listening on the port, or configure the app to listen on another port.",
          ),
        ),
        mission(
          "Patient 3. A student's terminal says  Error: LinkageError occurred while loading main class org.springframework.boot.loader.launch.JarLauncher  and then  UnsupportedClassVersionError … class file version 61.0 … this version of the Java Runtime only recognizes class file versions up to 55.0.",
          "Version 61 is Java 17. Version 55 is Java 11.",
          mc(
            "What is wrong?",
            "The java command on this computer is Java 11, older than the 17 the app was built for: run  java -version  and install Java 17",
            ["The jar is damaged", "The pages are missing"],
            "The jar was built by Java 17. An older Java cannot read it, and says so with these two numbers.",
          ),
        ),
        mission(
          "Patient 4. A student finished Part 2, then ran the jar from a new folder. The terminal printed  APPLICATION FAILED TO START  and  Failed to configure a DataSource: 'url' attribute is not specified.",
          "Part 2 moved the database settings out of the jar. Where must the file with them be now?",
          mc(
            "What is missing?",
            "The application.properties file in the folder the app is started from: the jar no longer carries the database settings",
            ["A bigger jar", "A different port"],
            "The folder you start from is where Spring Boot looks for the file. The lab showed you this.",
          ),
        ),
        paste(
          "Write your discharge notes: one line per patient with the first thing you would check, and then one line that starts: 'When java -jar does not start, I first read …'.",
          "Patients 1, 2 and 3 all show the first useful line of the message.",
          "Paste your four notes and your rule",
        ),
      ],
    },
    {
      kind: "quest",
      id: "make-your-own",
      inline: true,
      title: "✨ Your own look inside the jar",
      intro: "Make it your own. Do at least one idea; if you have time, do more. Keep both checkpoints of this lesson passing.",
      missions: [
        {
          task:
            "Pick one idea, or invent your own. Ideas: (1) compare the size of the .jar and the .jar.original in target and write why they differ so much; (2) in a fresh look-inside folder (see below), open BOOT-INF\\lib and find the library whose name starts with spring-security-crypto: write its version and why it is there; (3) in that folder find the class file of your own SnackController and write its path; (4) write which of your files are NOT inside the jar (look at your project folder and at that folder) and why.",
          hint: "Idea 2 is the library that hashes words. Idea 4: think about what lives beside src, not in it.",
        },
        {
          task:
            "Only if you picked idea 2, 3 or 4: make the look-inside folder first. Copy the jar from target into canteen-work, rename the copy to  look-inside.zip,  right-click it → Extract All…, leave the suggested name and press Extract. Do your idea in that folder. When you have finished, delete look-inside.zip and the folder look-inside for good: select both and press Shift+Delete, then confirm. Nothing else you made may stay in canteen-work. If you picked idea 1 or your own, skip this step and carry on with the next one.",
          hint: "Open files only from the folder, never from the zip window.",
        },
        paste("Paste what you tried: what you did, what you saw, and what it taught you.", "A few sentences is enough.", "Paste what you tried and what it taught you"),
      ],
    },
  ],
  game: {
    kind: "boss-battle",
    id: "boss-one-program",
    title: "⚔️ Boss battle: The Missing Editor",
    intro: "The Missing Editor is a computer with no VS Code. Run your canteen on it with one file.",
    boss: { name: "the Missing Editor", emoji: "📦" },
    questions: [
      bq("What does  .\\mvnw.cmd clean package  make?", "A jar in the target folder", ["A second copy of your source", "A new database"], "package is the step that puts everything into one file."),
      bq("What does clean do?", "It deletes the target folder first, so nothing old is left in it", ["It cleans the database", "It formats the code"], "Without it, a file you deleted from your project could stay in the build."),
      bq("Why is the jar tens of megabytes?", "It holds your classes and every library they need", ["It holds the database", "It holds VS Code"], "The .original is only your own classes, and is tiny."),
      bq("Which command runs the jar?", "java -jar target\\your-jar-name.jar", [".\\mvnw.cmd run", "start target"], "The jar is a program Java can start by itself."),
      bq("Where are your pages inside the jar?", "BOOT-INF\\classes\\static", ["META-INF", "BOOT-INF\\lib"], "classes holds your work, lib the libraries."),
      bq("You edit a page in VS Code while the jar runs. The browser shows the old page. Why?", "The jar has its own copy, made when it was built", ["The browser is slow", "The edit was lost"], "Rebuild and restart to see the change."),
      bq("What does Main-Class in the manifest name?", "Spring Boot's launcher, which starts your own class", ["Your SnackController", "Java itself"], "Your class is on the line under it, Start-Class."),
      bq("A jar is a zip file. What does that let anyone do?", "Open it and read the files inside, settings included", ["Nothing: it is locked", "Change it without a tool"], "Never put a password where a zip can show it."),
      bq("The build says Failures: 0 and MySQL is off. What does that mean?", "The app's pieces start, and the database is only used later", ["The database works", "The password is right"], "A passing build does not test your database."),
      bq("Which Java does the jar of this lesson need?", "Java 17 or newer: an older Java refuses it", ["Any version, even Java 8", "Exactly Java 17: a newer one refuses it too"], "Java 11 refuses it with class file version 61.0 and 55.0."),
      bq("Two programs both start on port 8080. What happens to the second?", "It fails to start and says the port is already in use", ["It takes over", "Both work"], "One port, one listener."),
    ],
  },
  practice: {
    intro: "Exit ticket: write your answers to these in notes.md. You will paste them into the turn-in box at the end of this Day, together with the exit ticket of the next lesson.",
    steps: [
      "In your own words: what is a jar, and what does it hold?",
      "What are the two commands you used, in order, and what does each make or do?",
      "How did you prove the pages are inside the jar?",
      "What did you find in the jar that you did not expect, and why is it a problem to hand it over like that?",
      "What does the folder you start a command from change?",
      "Which of the four patients' problems could you most easily meet, and how would you notice?",
      "What surprised you or broke in this lesson, and why it happened.",
      "One question you still have.",
    ],
    note: "Never write your password in notes.md. In the next lesson you write setup.sql, the file that builds a database from nothing, and put together the folder you hand over.",
  },
};
