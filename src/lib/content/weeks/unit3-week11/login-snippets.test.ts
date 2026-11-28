import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as L from "./login-snippets";

/**
 * Guards for the Week 11 code constants (the lessons are written later). Every stage in `STAGES` must name
 * constants that exist and are text, the chain of `from` must reach the Week 10 end state, and nothing in
 * the file may be a real password or a hash that is not the published setup hash.
 */

const constants = L as unknown as Record<string, unknown>;
const stageNames = Object.keys(L.STAGES);

const namesOf = (s: L.Stage) => [
  ...Object.values(s.files ?? {}),
  ...(s.deps ?? []),
  ...(s.props ? [s.props] : []),
  ...(s.external ? [s.external] : []),
  ...Object.values(s.handoff ?? {}),
  ...(s.sql ?? []),
];

describe("STAGES", () => {
  test("every stage's chain reaches W10", () => {
    for (const name of stageNames) {
      const seen = new Set<string>();
      let at: string | null = name;
      while (at && at !== "W10") {
        assert.ok(!seen.has(at), `${name}: a loop in the chain at ${at}`);
        seen.add(at);
        assert.ok(L.STAGES[at], `${name}: unknown stage ${at}`);
        at = L.STAGES[at].from;
      }
      assert.equal(at, "W10", `${name} does not reach W10`);
    }
  });

  test("every constant a stage names is exported text", () => {
    for (const name of stageNames) {
      for (const c of namesOf(L.STAGES[name])) {
        assert.equal(typeof constants[c], "string", `${name} names ${c}, which is not an exported string`);
        assert.ok((constants[c] as string).length > 0, `${c} is empty`);
      }
    }
  });

  test("a stage's file names look like Java files or pages", () => {
    for (const name of stageNames) {
      for (const f of Object.keys(L.STAGES[name].files ?? {})) {
        assert.match(f, /^[A-Za-z0-9-]+\.(java|html|js)$/, `${name}: ${f}`);
      }
    }
  });
});

describe("the Java and pages", () => {
  test("no controller or page answers or logs a hash or a password", () => {
    for (const c of ["LOGIN_CONTROLLER_V2", "LOGIN_CONTROLLER_V6", "ACCOUNT_CONTROLLER_V5", "SIGNED_IN_FILE", "AUTH_WALL_V5", "STAFF_INFO_FILE"]) {
      const text = constants[c] as string;
      assert.ok(!/System\.out|log\.|logger/i.test(text), `${c} prints something`);
    }
    // the one trap that returns the hash is the only constant that answers a StaffAccount
    const answers = (text: string) => /public StaffAccount (login|me)\(/.test(text);
    assert.ok(answers(L.LOGIN_CONTROLLER_V2B));
    assert.ok(!answers(L.LOGIN_CONTROLLER_V2));
    assert.ok(!answers(L.LOGIN_CONTROLLER_V6));
    assert.ok(!/password_hash/.test(L.STAFF_INFO_FILE));
  });

  test("login says one sentence for both failures (the first version does not)", () => {
    assert.ok(/No staff member with that username/.test(L.LOGIN_CONTROLLER_V2A));
    assert.ok(!/No staff member with that username/.test(L.LOGIN_CONTROLLER_V2));
    assert.equal(L.LOGIN_CONTROLLER_V2.split("Wrong username or password").length - 1, 1);
  });

  test("the wall throws the same exception type the advice already handles, and reads the decoded path", () => {
    for (const c of ["AUTH_WALL_V3", "AUTH_WALL_V4", "AUTH_WALL_V5", "AUTH_WALL_V6"]) {
      const text = constants[c] as string;
      assert.ok(text.includes("throw new ResponseStatusException(HttpStatus.UNAUTHORIZED"), c);
      assert.ok(text.includes("request.getServletPath()"), `${c} must read the decoded path`);
      assert.ok(!text.includes("getRequestURI"), `${c} reads the raw address`);
    }
    assert.ok(L.AUTH_WALL_V3C.includes("getRequestURI"), "the raw-address trap must differ");
    assert.ok(L.AUTH_WALL_V5.includes("HttpStatus.FORBIDDEN"));
  });

  test("the last line of the rule table refuses by default: a read nobody named is open, any other method nobody named needs a sign-in", () => {
    const last = '        return read ? "anyone" : "signed in";\n    }\n}';
    for (const c of ["AUTH_WALL_V4", "AUTH_WALL_V5", "AUTH_WALL_V6"]) {
      const text = constants[c] as string;
      assert.ok(text.endsWith(last), `${c} must end with the refuse-by-default line`);
      assert.ok(text.includes('boolean read = method.equals("GET") || method.equals("HEAD") || method.equals("OPTIONS");'), `${c}: HEAD and OPTIONS follow GET`);
      assert.ok(!text.includes('!method.equals("GET")') && !text.includes('method.equals("GET") ?'), `${c} still treats HEAD or OPTIONS as a write`);
      assert.ok(text.includes('path.equals("/api/orders") || path.equals("/api/login") || path.equals("/api/logout")'), `${c}: the course's own open writes must be named`);
    }
    // the wrong version differs from the right one in the last line only
    assert.equal(L.AUTH_WALL_V4B, L.AUTH_WALL_V4.replace(last, '        return "anyone";\n    }\n}'));
    assert.ok(L.AUTH_WALL_V4B.endsWith('return "anyone";\n    }\n}'));
    assert.equal(L.STAGES.L4B.files?.["AuthWall.java"], "AUTH_WALL_V4B");
  });

  test("password rules are counted in keyboard characters, so BCrypt's 72-byte limit can never throw", () => {
    assert.ok(L.ACCOUNT_CONTROLLER_V5.includes('regexp = "[ -~]{8,72}"'));
    assert.ok(L.PASSWORD_CHANGE_RECORD.includes('regexp = "[ -~]{8,72}"'));
  });

  test("api.js stays what Week 10 left, plus the one redirect", () => {
    assert.ok(L.API_JS_V3.includes('location.href = "login.html?next="'));
    assert.ok(L.API_JS_V3.includes("throw new Error(data.message)"));
  });
});

describe("secrets", () => {
  const all = Object.entries(constants).filter(([, v]) => typeof v === "string") as [string, string][];

  test("the only hash anywhere is the published setup word's", () => {
    const hashes = new Set<string>();
    for (const [name, text] of all) if (/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/.test(text)) hashes.add(name);
    assert.deepEqual([...hashes].sort(), ["FINDSTR_STARTER_VALUE", "PRACTICE_WORD_STORED", "SETUP_OWNER_HASH", "SETUP_SQL", "SQL_INSERT_OWNER_PRACTICE", "SQL_RESET_MANAGER", "SQL_RESET_OWNER_PRACTICE"], "only the two published values (the setup word's and the practice word's), and the commands built from them, hold a hash");
  });

  test("the recovery statement names the class schema and the manager row and carries exactly the published value (once, built from it)", () => {
    const s = L.SQL_RESET_MANAGER;
    assert.equal(s, `UPDATE school.staff SET password_hash = '${L.SETUP_OWNER_HASH}' WHERE username = 'owner';`);
    assert.ok(s.startsWith("UPDATE school.staff SET password_hash = "), "the schema is named");
    assert.ok(s.endsWith(" WHERE username = 'owner';"), "it touches the manager row only");
    assert.equal(s.split("'").length - 1, 4, "two quoted values: the stored value and the name");
    assert.deepEqual(s.match(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g), [L.SETUP_OWNER_HASH]);
    assert.equal(s.split(";").length - 1, 1, "one statement");
    assert.ok(L.SETUP_SQL.includes(`'owner', '${L.SETUP_OWNER_HASH}', 'manager'`), "setup.sql makes the same manager row with the same value");
  });

  test("the repair statements name the class schema and the one row; the practice-word one carries exactly the published practice value (60 characters, starts like the others), once, built from it", () => {
    // Lesson 1: a placeholder, no value at all
    const p = L.SQL_STAFF_REPAIR_OWNER;
    assert.equal(p, "UPDATE school.staff SET password_hash = 'PASTE_THE_VALUE_HERE' WHERE username = 'owner';");
    assert.ok(!/\$2[aby]\$/.test(p), "the placeholder holds no value");
    // Lessons 2 to 5
    const s = L.SQL_RESET_OWNER_PRACTICE;
    assert.equal(s, `UPDATE school.staff SET password_hash = '${L.PRACTICE_WORD_STORED}' WHERE username = 'owner';`);
    assert.equal(L.PRACTICE_WORD_STORED.length, 60);
    assert.match(L.PRACTICE_WORD_STORED, /^\$2a\$10\$[./A-Za-z0-9]{53}$/);
    assert.notEqual(L.PRACTICE_WORD_STORED, L.SETUP_OWNER_HASH, "the practice word's stored form is not the setup word's");
    assert.deepEqual(s.match(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g), [L.PRACTICE_WORD_STORED]);
    for (const [name, st] of [["SQL_STAFF_REPAIR_OWNER", p], ["SQL_RESET_OWNER_PRACTICE", s]]) {
      assert.ok(st.startsWith("UPDATE school.staff SET password_hash = "), `${name}: the schema is named`);
      assert.ok(st.endsWith(" WHERE username = 'owner';"), `${name}: it touches the one row`);
      assert.equal(st.split("'").length - 1, 4, `${name}: two quoted values`);
      assert.equal(st.split(";").length - 1, 1, `${name}: one statement`);
    }
    // the practice value is in no other constant than the statement built from it
    const holders = Object.entries(constants).filter(([, v]) => typeof v === "string" && (v as string).includes(L.PRACTICE_WORD_STORED)).map(([k]) => k).sort();
    assert.deepEqual(holders, ["PRACTICE_WORD_STORED", "SQL_INSERT_OWNER_PRACTICE", "SQL_RESET_OWNER_PRACTICE"]);
    // the way out when the owner row is missing: one INSERT into the class schema, the manager role, the published value once
    const ins = L.SQL_INSERT_OWNER_PRACTICE;
    assert.equal(ins, `INSERT INTO school.staff (username, password_hash, role) VALUES ('owner', '${L.PRACTICE_WORD_STORED}', 'manager');`);
    assert.deepEqual(ins.match(/\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}/g), [L.PRACTICE_WORD_STORED]);
    assert.equal(ins.split(";").length - 1, 1, "one statement");
  });

  test("no real-looking password: only the documented fake words are written next to the word password", () => {
    const allowed = new Set([L.PRACTICE_WORD, L.SETUP_WORD, "YOUR_MYSQL_PASSWORD", "YOUR_MYSQL_USERNAME"]);
    for (const [name, text] of all) {
      for (const m of text.matchAll(/spring\.datasource\.password=(\S+)/g)) assert.ok(allowed.has(m[1]), `${name}: ${m[1]}`);
    }
    assert.match(L.PRACTICE_WORD, /practice/);
    assert.match(L.SETUP_WORD, /change-me/);
  });

  test("the handoff folder has no password and no hash of a real one", () => {
    assert.ok(L.HANDOFF_PROPERTIES.includes("YOUR_MYSQL_PASSWORD"));
    assert.ok(!/\$2[aby]\$/.test(L.HANDOFF_PROPERTIES + L.README_TXT));
    assert.ok(L.README_TXT.includes(L.SETUP_WORD), "the README names the published setup word and says to change it");
    assert.ok(/Change password/.test(L.README_TXT));
  });

  test("the jar's own properties keep no database setting once the settings move out", () => {
    assert.ok(!/datasource/.test(L.PROPERTIES_JAR));
    assert.ok(/datasource/.test(L.PROPERTIES_INSIDE));
    assert.ok(/datasource/.test(L.PROPERTIES_EXTERNAL));
  });

  test("setup.sql builds every table the app reads", () => {
    for (const t of ["snacks", "sales", "specials", "canteen_info", "staff"]) assert.ok(L.SETUP_SQL.includes(`CREATE TABLE ${t} (`), t);
    assert.equal(L.SETUP_SQL.split("INSERT INTO staff").length - 1, 1, "exactly one starter account");
  });

  test("the README as first written is missing the step the rehearsal finds", () => {
    assert.notEqual(L.README_TXT_A, L.README_TXT);
    assert.ok(!/Open a terminal in THIS folder/.test(L.README_TXT_A));
  });
});

describe("Lessons 1 to 5 statements on the staff table name the schema", () => {
  const bare = /\b(?:FROM|INTO|UPDATE|TABLE|DESCRIBE|JOIN)\s+staff\b/i;
  test("every one says school.staff, so it works whichever SQLTools connection is active", () => {
    assert.ok(bare.test("DESCRIBE staff;") && !bare.test("DESCRIBE school.staff;"), "the guard cannot fail");
    for (const name of ["SQL_STAFF_CREATE", "SQL_STAFF_INSERT_OWNER", "SQL_STAFF_SELECT", "SQL_STAFF_DESCRIBE", "SQL_STAFF_SHAPE", "SQL_STAFF_INSERT_TWIN", "SQL_STAFF_TWIN_COMPARE", "SQL_STAFF_DELETE_TWIN", "SQL_STAFF_HASH_START"]) {
      const text = constants[name] as string;
      assert.ok(text.includes("school.staff"), `${name} does not name the schema`);
      assert.equal(bare.test(text), false, `${name} has a bare staff table name`);
    }
    assert.ok(L.SQL_STAFF_CREATE.startsWith("CREATE TABLE school.staff ("));
    assert.ok(L.SQL_STAFF_INSERT_OWNER.startsWith("INSERT INTO school.staff (username, password_hash, role) VALUES ('owner', 'PASTE_THE_HASH_HERE'"));
  });
});
