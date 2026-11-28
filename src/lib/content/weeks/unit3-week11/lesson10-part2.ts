// unit3-week11 · Lesson 10, Part 2 — the hand-in: your own cashier account on the handed-over copy, a 403 from the role rule and a 401 for a stranger, and one last look
// at the folder
// NOT run: Windows console behaviour (the classic console's text selection pausing a window's output so that the first Ctrl+C only copies the selection; the
// title-bar click, Esc and Ctrl+C advice, and the order stop / replace the locked jar / start again, follow from documented Windows behaviour, not from a run).
//
// Starts from stage L9 (the folder after the rehearsal); nothing changes in the files. The rehearsal copy runs from the jar in the rehearsal folder on port 8081. Observed
// on a real build (macOS; Windows NOT run), 2026-11-21: see lesson10.ts for the answers of HANDIN_COPY_PROOF (cashier: staff snacks 200, GET /api/staff/accounts 403
// "Only a manager can do this" with the five keys, a stranger 401 "Sign in first", this_is_the_handed_over_copy true; the starter manager: the same address 200; the class
// copy: this_is_the_handed_over_copy false) and of the folder audit (canteen-handoff: its files, two placeholder lines, no other password line).

import type { DayGame } from "../../types";
import { EXH2, PREVH2 } from "./captured-handoff";
import { HANDIN_COPY_PROOF } from "./handoff-commands";
import { mc, mission, paste } from "../unit3-week10/helpers";
import {
  AUTH_WALL_V6,
  FINDSTR_OTHER_PASSWORDS,
  FINDSTR_PLACEHOLDERS,
  FINDSTR_STARTER_VALUE,
  FINDSTR_STORED_VALUES,
  HANDOFF_DIR_COMMAND,
  HANDOFF_PROPERTIES,
  JAR_RUN_HERE_COMMAND,
  README_TXT,
  SETUP_OWNER_HASH,
  SETUP_SQL,
  TAR_JAR_DATASOURCE,
  TAR_JAR_SESSION,
} from "./login-snippets";

/** A fix of the project reaches the running rehearsal copy only through a new jar: the steps are in Part 1 of this lesson, by name. */
const AFTER_FIX_RUNNING = "  If you change a file under src to fix this, the running copy does not change: do the steps called  Only if you changed any file under src in this lesson  and  Only if you built the jar again in this lesson  in Part 1 of this lesson, start the rehearsal copy again, and run this line again.";

const HANDIN_SOLUTION = [
  "# ---- the copy runs from a terminal opened in the rehearsal folder; wait for Started CanteenWebApplication ----",
  JAR_RUN_HERE_COMMAND,
  "// ---- AuthWall.java: the rule table that gives a stranger the 401 and your cashier the 403 on the accounts list (the account is made on localhost:8081/accounts.html as owner) ----",
  AUTH_WALL_V6,
  "# ---- the folder you hand over keeps the template and the README ----",
  HANDOFF_PROPERTIES,
  README_TXT,
].join("\n\n");

const FOLDER_SOLUTION = [
  "# ---- in a terminal opened in canteen-handoff; dir /b lists the jar too (its name ends in .jar); the last command prints only a number ----",
  [HANDOFF_DIR_COMMAND, FINDSTR_PLACEHOLDERS, FINDSTR_OTHER_PASSWORDS, FINDSTR_STARTER_VALUE, FINDSTR_STORED_VALUES].join("\n"),
  "# ---- the two jar commands (tar ships with Windows 10 version 1803 and later and with Windows 11); use your own jar's name. They read the settings file inside the jar and print only a number. If tar is not recognised, look inside with the extract-to-a-folder method of Lesson 7, count the same two kinds of lines yourself, and delete the copy and the folder afterwards ----",
  [TAR_JAR_DATASOURCE, TAR_JAR_SESSION].join("\n"),
  "# ---- the one line of setup.sql that holds a stored value: the published starter one ----",
  SETUP_SQL.split("\n").filter((line) => line.includes(SETUP_OWNER_HASH)).join("\n"),
  "# ---- the template that must stay as it is ----",
  HANDOFF_PROPERTIES,
].join("\n\n");

export const lesson10Part2: DayGame[] = [
  {
    kind: "quest",
    id: "p2-lab-hand-in",
    inline: true,
    title: "🛠️ Part 2 · Lab: your own account on the copy you handed over",
    intro:
      "Part 1 audited the class copy. Part 2 uses the copy that runs from the jar in the rehearsal folder: you make an account of your own on it and show what a cashier and a stranger get from it. You need the rehearsal folder from the last lesson (these lessons write 8081: if your copy uses another port, use that number). If you deleted it, rehearse again from canteen-handoff first. The handoff schema is still there, so skip the README's setup.sql step this time (if you dropped it, run it once).",
    missions: [
      mission(
        "Start the copy. Open a terminal in the rehearsal folder (File Explorer address bar → cmd → Enter) and run this (use your own jar's name):\n\n" +
          JAR_RUN_HERE_COMMAND +
          "\n\nWait for  Started CanteenWebApplication.  Open localhost:8081/login.html and sign in as owner with the word you chose in the last lesson (forgot it? see the step called  Only if you forgot the word you chose for the handoff copy  in Lesson 8).",
        "If it says the port is in use, stop the other copy. If it says it cannot find a DataSource, the terminal is not in the rehearsal folder.",
        mc(
          "Why is this the copy you hand in, and not your class copy?",
          "It was built from the folder alone: a jar, its own settings and a database made only by setup.sql",
          ["It is newer", "It has your real ledger"],
          "It is the proof that the folder works.",
        ),
      ),
      mission(
        "Only if you forgot the word you chose for the handoff copy: do what the step of that name in Lesson 8 says (it is one repair, from stopping the copy to changing the starter word). The copy to stop and start again is the rehearsal copy, from its own window and the rehearsal folder. Then carry on with the step that makes your own account. If you remembered your word, skip this step.",
        "Dropping the schema is safe: canteen_handoff holds only what setup.sql put there. Never write another name in that statement.",
      ),
      mission(
        "Make your own account on this copy. Open localhost:8081/accounts.html (signed in as owner). Make an account named after your first name, in lowercase. The page accepts only the letters a to z and digits, 3 to 30 of them, no spaces: if your name is shorter than 3 characters, add digits after it (jo becomes jo12); if it has an accent or another character, leave that character out (josé becomes jose). Give it the role cashier, and a word that only you know (8 to 72 keyboard characters, no accents). Never write that word anywhere. The page confirms with  Added:.  Remember the exact name you made.",
        "If the page says  Sorry:,  read the sentence: it names the rule. The role must be cashier, spelled that way. If you ever forget this cashier's word on this copy: sign in as the starter account, remove that cashier on the accounts page, and make it again.",
        mc(
          "Why a cashier and not a manager?",
          "The hand-in shows a refusal. A manager is allowed everything, so it would show no 403",
          ["Cashiers can do more", "A manager cannot sign in on a handed-over copy"],
          "The wall's role rule is the thing you prove.",
        ),
      ),
      mission(
        "Sign in as yourself. Press Sign out in the bar, then sign in on localhost:8081/login.html with your own account. The bar should read  Signed in as … (cashier)  with your name, and no Staff accounts link.",
        "If the bar still says owner, the sign out did not go through: press it once more.",
        mc(
          "Why does a cashier not see the Staff accounts link?",
          "The page hides it, but the hiding is only a courtesy: the wall in the app is what refuses",
          ["The page is the wall", "Cashiers have no bar"],
          "You will send the request yourself in a moment and see the refusal.",
        ),
      ),
      mission(
        "The proof. Open localhost:8081/staff.html, press F12 → Console and run this line. It asks the copy a few questions, some signed in as you and some without your cookie as a stranger would, and it changes nothing. Write signed_in_as, manager_only_status and signed_out_status, and the two sentences:\n\n" +
          HANDIN_COPY_PROOF,
        "manager_only_status should be 403 and signed_out_status 401. If signed_in_as says owner, sign out and sign in as your own account.",
        mc(
          "The line asks for the accounts list as you and gets 403, and asks for the staff snacks as a stranger and gets 401. What is the difference between the two numbers?",
          "401 means the app does not know who is asking; 403 means it knows, and that person may not do this",
          ["They are the same", "403 means the page is missing"],
          "That is Lesson 5 in one line, and you have just proved it on a copy that started from a folder.",
        ),
      ),
      mission(
        "One last look at the folder. In File Explorer open canteen-handoff (the clean one, not rehearsal), click the address bar, type cmd, press Enter (you know it is cmd when the line you type on starts with the folder's path and has no  PS  in front; VS Code's terminal starts PowerShell, where these commands do not work), and run these seven, with your own jar's name in the two jar commands. The password check, the two setup.sql commands and the two jar commands print only a number, never a line of settings. Write what each shows:\n\n" +
          HANDOFF_DIR_COMMAND +
          "\n\n" +
          FINDSTR_PLACEHOLDERS +
          "\n\n" +
          FINDSTR_OTHER_PASSWORDS +
          "\n\n" +
          FINDSTR_STARTER_VALUE +
          "\n\n" +
          FINDSTR_STORED_VALUES +
          "\n\n" +
          TAR_JAR_DATASOURCE +
          "\n\n" +
          TAR_JAR_SESSION,
        "The folder you hand over still has its placeholders and no password of yours, its setup.sql holds one stored value only (the published starter one), and its jar holds no database settings. tar comes with Windows 10 (version 1803 and later) and Windows 11; if cmd says  tar  is not recognized, look inside the jar the way you did in Lesson 7 (copy the jar into canteen-work, never inside canteen-handoff, rename the copy to .zip, extract it into a new folder, count the lines that start with spring.datasource and with server.servlet.session.timeout without copying them) and delete the copy and the folder afterwards. If a number is not what you expected, open application.properties (or setup.sql) there and put the placeholders (or the lab's INSERT line for staff) back; if it is the jar, stop your class copy first (the red square in VS Code's bar, or Ctrl+C in its terminal, and wait for the prompt), build again in your project and copy the new jar into canteen-handoff in place of the old one. The rehearsal copy still runs the old jar, so replace it there too, in this order: stop the rehearsal copy (click its window's title bar, press Ctrl+C, wait for the prompt), copy the new jar over the old one in the rehearsal folder, and start it again with its java -jar command.",
        mc(
          "Why look at canteen-handoff and not at rehearsal?",
          "rehearsal holds your real MySQL password; canteen-handoff is the folder that goes to the other person",
          ["They are the same folder", "rehearsal is the one that goes"],
          "Two folders, two jobs. Only one of them may leave your computer.",
        ),
      ),
      paste(
        "Add Part 2 to notes.md: how you made your account and why it is a cashier, what the proof line said (the two numbers and the two sentences), and what the last look at canteen-handoff showed. Do not write a sign-in word or your MySQL password.",
        "Write it in your own words.",
        "Paste Part 2 of notes.md",
      ),
    ],
  },
  {
    kind: "json-check",
    id: "checkpoint-hand-in",
    title: "🧪 Part 2 · Checkpoint: the handed-over copy and its folder",
    intro:
      "The first task runs in the console of the copy on localhost:8081, signed in as your own cashier account. It only reads. The second is seven numbers and a name you read from canteen-handoff and from the jar inside it. Neither asks for a word.",
    tasks: [
      {
        goal: "The copy from the rehearsal folder should still be running (its cmd window is open and shows no prompt). Sign in on localhost:8081/login.html with your own cashier account, open localhost:8081/staff.html, press F12 → Console and run the line in the box below. Paste what it copies.\n\nOnly if you closed the copy: start it again in a cmd window opened in the rehearsal folder, with this command (use your own jar's name):\n\n" + JAR_RUN_HERE_COMMAND,
        command: HANDIN_COPY_PROOF,
        checks: [
          { is: "object", message: "This should be one small object." },
          { path: "signed_in", equals: true, message: "Sign in on localhost:8081/login.html with your own account first, then run the line again. If you forgot its word, the hint of the step Make your own account on this copy (Part 2 of this lesson) says how to make the account again. If the answer instead says the app did not answer in time, read its say line: you are not being asked to sign in again." },
          { path: "this_is_the_handed_over_copy", equals: true, message: "This is the class copy. Run the line on localhost:8081, the copy that runs from the jar in the rehearsal folder." },
          { path: "not_the_starter_account", equals: true, message: "You are signed in as owner. Make an account of your own on accounts.html and sign in as it." },
          { path: "role", equals: "cashier", message: "Your own account should be a cashier: a manager is not refused, so no 403 would show." },
          { path: "staff_snacks_status", equals: 200, message: "A cashier may read the staff snacks: it should answer 200. Is the wall's rule table the one from Lesson 5?" + AFTER_FIX_RUNNING },
          { path: "manager_only_status", equals: 403, message: "The accounts list asked as a cashier should answer 403. Anything else means the role rule is missing or you are a manager." + AFTER_FIX_RUNNING },
          { path: "manager_only_sentence", equals: "Only a manager can do this", message: "The refusal's sentence should be  Only a manager can do this." + AFTER_FIX_RUNNING },
          { path: "manager_only_keys", equals: "timestamp,status,error,message,path", message: "The refusal should have the five keys, from your one advice class." + AFTER_FIX_RUNNING },
          { path: "signed_out_status", equals: 401, message: "A request without your cookie should answer 401." + AFTER_FIX_RUNNING },
          { path: "signed_out_sentence", equals: "Sign in first", message: "The stranger's refusal should say  Sign in first." + AFTER_FIX_RUNNING },
          { path: "signed_out_keys", equals: "timestamp,status,error,message,path", message: "The stranger's refusal should have the five keys." + AFTER_FIX_RUNNING },
        ],
        hint: "Every line of the answer is one thing the screenshot must show. If the roles are wrong, sign out and sign in as your own cashier.",
        solution: HANDIN_SOLUTION,
        example: EXH2.r10Handin,
        previousStage: PREVH2.r10Handin,
        explain: "A copy that started from a folder, an account that only you chose, a 403 for the role and a 401 for a stranger.",
      },
      {
        goal:
          "Open a command window (cmd) in canteen-handoff (the folder you hand over): in File Explorer open the folder, click the address bar, type  cmd  and press Enter. In cmd the line you type on starts with the folder's path and has no  PS  in front; VS Code's terminal and its Open in Terminal start PowerShell, where these commands do not work. Run the seven commands of the lab in three groups, and write each group's values before the next." +
          "\n\nGroup 1: the folder and the template.\nCommands: the list of names in the folder, the search for the placeholder lines, the password check.\nValues: folder_files is how many names the list shows; placeholder_lines is how many lines the placeholder search printed; other_password_lines is the number the password check printed. jar_name is the name of the jar in the list." +
          "\n\nGroup 2: setup.sql.\nCommands: the search that counts the published starter value, the search that counts any stored value.\nValues: starter_value_lines and stored_value_lines, each the number its command printed." +
          "\n\nGroup 3: the jar.\nCommands: the one that counts the database-settings lines inside the jar, the one that counts the session-timeout lines.\nValues: jar_settings_lines and jar_session_lines, each the number its command printed." +
          "\n\nThen paste ONE line of JSON with seven numbers and one name, in this form: {\"folder_files\":\"N\",\"placeholder_lines\":\"N\",\"other_password_lines\":\"N\",\"starter_value_lines\":\"N\",\"stored_value_lines\":\"N\",\"jar_settings_lines\":\"N\",\"jar_session_lines\":\"N\",\"jar_name\":\"WRITE_THE_NAME\"}. Replace WRITE_THE_NAME with the name of the jar, inside the quotes. Replace each \"N\", quotes and all, with a number. Never write a password, a stored value or a line of settings.",
        checks: [
          { is: "object", message: "This should be one JSON object with seven numbers and a name, like the form above." },
          { types: { folder_files: "number", placeholder_lines: "number", other_password_lines: "number", starter_value_lines: "number", stored_value_lines: "number", jar_settings_lines: "number", jar_session_lines: "number" }, message: "Every N must be replaced with a number, written without quotes." },
          { path: "jar_name", endsWith: ".jar", message: "jar_name should be the name of the jar that dir /b lists in canteen-handoff, written as that list shows it. A jar's name ends in .jar: a name that goes on after that is the other, small file of target, which cannot run alone. Copy the other file into the folder." },
          { path: "folder_files", equals: 4, message: "List the names with dir /b and count them. Every name in it should be a file you put there for the other person, and no other: move any other file out, and add any you missed." },
          { path: "placeholder_lines", equals: 2, message: "The template must keep its placeholders: it is the file that goes to another person." },
          { path: "starter_value_lines", equals: 1, message: "The first of the two setup.sql commands counts the lines of setup.sql that hold the published starter value, and the line that makes the starter account must be one of them. A number that is not the right one means setup.sql carries another stored value, or the starter one was changed: put the INSERT line for staff of Lesson 8 back, letter for letter." },
          { path: "stored_value_lines", equals: 1, message: "The second of the two setup.sql commands counts every line of setup.sql that holds a stored value of any kind. Only the starter account's may be in the file you hand over: another one, even one of your own account, must be taken out." },
          { path: "jar_settings_lines", equals: 0, message: "The jar in canteen-handoff still has database settings inside it: it was built before they moved out of the jar (Lesson 7, Part 2), so your real password would go out with it. Stop your class copy first (the red square in VS Code's bar, or Ctrl+C in its terminal, and wait for the prompt). Then build again in your project, copy the new jar into canteen-handoff in place of this one, and delete the old one. Then replace the jar in the rehearsal folder too: stop the rehearsal copy (click its window's title bar, press Ctrl+C, wait for the prompt), copy the new jar over the old one there, and start it again with its java -jar command. If you extracted a copy of the old jar to look inside, delete that copy and its folder too." },
          { path: "jar_session_lines", equals: 1, message: "The second jar command counts a line that stays in the jar, so it shows whether the first jar command (the spring.datasource one) really read the jar's settings file. If this number does not fit, tar could not read it: is the cmd window in canteen-handoff, is the name the one dir /b lists, and is it the .jar and not the .original? If cmd says tar is not recognized, look inside the way Lesson 7 did." },
          { path: "other_password_lines", equals: 0, message: "The template holds a password that is not the placeholder: your real MySQL password is in the folder you would hand over. Put YOUR_MYSQL_PASSWORD back, and check the user line too." },
        ],
        hint: "Look in canteen-handoff, not in rehearsal. The password check only prints a number, so it cannot show a password. Compare the folder in File Explorer with what the commands printed.",
        solution: FOLDER_SOLUTION,
        example: EXH2.r10Folder,
        previousStage: PREVH2.r10Folder,
        explain: "The folder that leaves your computer holds a program, a template, a file and a README, and none of your secrets.",
      },
    ],
  },
];
