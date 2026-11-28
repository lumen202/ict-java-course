// unit3-week11 · Lessons 1 to 10 — the Java, SQL, page and handoff-file code the login labs type, as constants.
//
// Start state: Week 10's final app (`CONTROLLER_V9`, `ADVICE_V9` in ../unit3-week10/validation-snippets.ts, the four
// repositories, the pages of Lesson 9). Nothing in this file changes one of those Java files: every sign-in answer
// comes out of the SAME `ApiErrors` advice, as a `ResponseStatusException`. Every stage below was written to a real
// Spring Boot 4.1.1 + MySQL 8.0 build from these constants by the rig, compiled, started and probed.
//
// Stage names (see `STAGES` at the bottom for the files each one is made of). `LN` is Lesson N's Part 1 end, `LNP2`
// its Part 2 end (only where Part 2 changes a file), a letter is a first version or a trap:
//   L1    the crypto dependency + a scratch controller that hashes a word twice
//   L1P2  the scratch controller can also check a word against a row of `staff`
//   L2A   StaffRepository + LoginController, first version: unknown user and wrong password get different sentences
//   L2B   one sentence now, but `login` and `/api/me` answer the whole StaffAccount (the hash goes out)
//   L2    LoginController final (login, me, logout); the scratch controller is gone
//   L2P2  + login.html / login.js
//   L3A   the wall blocks every /api address (the login endpoint too)
//   L3B   the wall guards exactly one path
//   L3C   the wall reads the raw address (trap: `;x=1` and `%73` slip past it)
//   L3    the wall guards everything under /api/staff/ and /api/summary
//   L3P2  + api.js sends a 401 to login.html, staff-bar.js (who is signed in, Sign out), staff.html on it
//   L4A   the wall guards every POST, PUT and DELETE (a customer cannot order)
//   L4B   the rule table whose last line lets every request nobody named through (an unlisted write stays open)
//   L4    the rule table: who may call which method and path (signed in or anyone); a read nobody named is open, any other method nobody named needs a sign-in
//   L4P2  the bar on add-snack, edit-snack, special and orders pages
//   L5    + roles: "manager" in the rule table, AccountController (create, list, delete accounts)
//   L5P2  pages hide what a cashier cannot do; accounts.html
//   L6    + PUT /api/me/password, the session timeout line
//   L6P2  change-password.html, a link to it in the bar (the final app)
//   L7    the jar: the datasource settings are INSIDE it (the password too)
//   L7P2  the settings are in a file beside the project and beside the jar; the jar has none
//   L8    setup.sql builds an empty schema; the app is pointed at it from outside
//   L8P2  the handoff folder's files: application.properties template and README.txt
//   L9A   README.txt with one step missing (the rehearsal finds it)
//   L9    README.txt after the rehearsal (the final handoff folder)
//
// Rules for every constant: no real password and no real hash. Every password in an example is an obviously fake practice
// word; the hash inside SETUP_SQL is the hash of the published setup word `change-me-first`, which the README says to change.

import { API_JS, ORDERS_HTML_D2B, STAFF_JS_D4, replaceExactly } from "../unit3-week10/snippets";
import { ADD_SNACK_HTML_V9, EDIT_SNACK_HTML_V9, STAFF_HTML_V9, SPECIAL_HTML_V9 } from "../unit3-week10/validation-snippets";
import { DATASOURCE_LINES } from "../unit3-week8/snippets";

export { DATASOURCE_LINES };

/** The practice word the class copy's first manager row is made from in Lesson 1 (changed in Lesson 6). */
export const PRACTICE_WORD = "practice-only-1";
/** The published setup word of the handed-over copy's starter manager (the README says: change it). */
export const SETUP_WORD = "change-me-first";

// ---- the dependency ------------------------------------------------------------------------------

export const POM_CRYPTO_DEP = `<dependency>
	<groupId>org.springframework.security</groupId>
	<artifactId>spring-security-crypto</artifactId>
</dependency>`;

// ---- Lesson 1: a word, hashed twice ---------------------------------------------------------------

export const PASSWORD_CONFIG = `import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class PasswordConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}`;

/** The scratch controller of Lesson 1, Part 1: hashes the same word twice. Removed again in Lesson 2. */
export const HASH_SCRATCH_V1 = `import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HashScratchController {

    private final PasswordEncoder encoder;

    public HashScratchController(PasswordEncoder encoder) {
        this.encoder = encoder;
    }

    record Hashed(String hash, String again, boolean first_matches, boolean again_matches, boolean same_text) {
    }

    @GetMapping("/api/scratch/hash")
    public Hashed hash(@RequestParam String word) {
        String first = encoder.encode(word);
        String second = encoder.encode(word);
        return new Hashed(first, second, encoder.matches(word, first), encoder.matches(word, second), first.equals(second));
    }
}`;

export const SQL_STAFF_CREATE = `CREATE TABLE school.staff (
  username VARCHAR(30) PRIMARY KEY,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(10) NOT NULL
);`;
/** The student pastes the hash their own app printed where PASTE_THE_HASH_HERE is. */
export const SQL_STAFF_INSERT_OWNER = "INSERT INTO school.staff (username, password_hash, role) VALUES ('owner', 'PASTE_THE_HASH_HERE', 'manager');";
export const SQL_STAFF_SELECT = "SELECT username, role, LENGTH(password_hash) AS hash_length FROM school.staff;";
export const SQL_STAFF_DESCRIBE = "DESCRIBE school.staff;";

/** Part 2: the scratch controller also checks a word against the hash stored in `staff`. */
export const HASH_SCRATCH_V2 = `import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HashScratchController {

    private final PasswordEncoder encoder;
    private final JdbcClient jdbc;

    public HashScratchController(PasswordEncoder encoder, JdbcClient jdbc) {
        this.encoder = encoder;
        this.jdbc = jdbc;
    }

    record Hashed(String hash, String again, boolean first_matches, boolean again_matches, boolean same_text) {
    }

    record Checked(boolean found, boolean matches) {
    }

    @GetMapping("/api/scratch/hash")
    public Hashed hash(@RequestParam String word) {
        String first = encoder.encode(word);
        String second = encoder.encode(word);
        return new Hashed(first, second, encoder.matches(word, first), encoder.matches(word, second), first.equals(second));
    }

    @GetMapping("/api/scratch/check")
    public Checked check(@RequestParam String username, @RequestParam String word) {
        String stored = jdbc.sql("SELECT password_hash FROM staff WHERE username = ?")
            .param(username)
            .query(String.class)
            .optional()
            .orElse(null);
        if (stored == null) {
            return new Checked(false, false);
        }
        return new Checked(true, encoder.matches(word, stored));
    }
}`;

// ---- Lesson 2: records, repository, session, login ---------------------------------------------------

export const STAFF_ACCOUNT_FILE = "public record StaffAccount(String username, String password_hash, String role) {\n}";
export const STAFF_INFO_FILE = "public record StaffInfo(String username, String role) {\n}";

export const STAFF_REPOSITORY_V2 = `import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class StaffRepository {

    private final JdbcClient jdbc;

    public StaffRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<StaffAccount> find(String username) {
        return jdbc.sql("SELECT username, password_hash, role FROM staff WHERE username = ?")
            .param(username)
            .query(StaffAccount.class)
            .optional();
    }

    public Optional<StaffInfo> info(String username) {
        return jdbc.sql("SELECT username, role FROM staff WHERE username = ?")
            .param(username)
            .query(StaffInfo.class)
            .optional();
    }

    public List<StaffInfo> list() {
        return jdbc.sql("SELECT username, role FROM staff ORDER BY username")
            .query(StaffInfo.class)
            .list();
    }

    public void add(String username, String passwordHash, String role) {
        jdbc.sql("INSERT INTO staff (username, password_hash, role) VALUES (?, ?, ?)")
            .params(username, passwordHash, role)
            .update();
    }
}`;

/** Lesson 5 adds a method to the repository (remove an account), Lesson 6 another (change a hash). */
export const STAFF_REPOSITORY_METHOD_REMOVE = `    public int remove(String username) {
        return jdbc.sql("DELETE FROM staff WHERE username = ?")
            .param(username)
            .update();
    }`;
export const STAFF_REPOSITORY_METHOD_PASSWORD = `    public int setPasswordHash(String username, String passwordHash) {
        return jdbc.sql("UPDATE staff SET password_hash = ? WHERE username = ?")
            .params(passwordHash, username)
            .update();
    }`;
const addToRepository = (code: string, ...methods: string[]) =>
  replaceExactly(code, "            .update();\n    }\n}", `            .update();\n    }\n\n${methods.join("\n\n")}\n}`);
export const STAFF_REPOSITORY_V5 = addToRepository(STAFF_REPOSITORY_V2, STAFF_REPOSITORY_METHOD_REMOVE);
export const STAFF_REPOSITORY_V6 = addToRepository(STAFF_REPOSITORY_V2, STAFF_REPOSITORY_METHOD_REMOVE, STAFF_REPOSITORY_METHOD_PASSWORD);

/** Who is signed in on this request: the session remembers only the username, the role is read from the table each time. */
export const SIGNED_IN_FILE = `import java.util.Optional;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;

@Component
public class SignedIn {

    private final StaffRepository staff;

    public SignedIn(StaffRepository staff) {
        this.staff = staff;
    }

    public Optional<StaffInfo> who(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return Optional.empty();
        }
        Object username = session.getAttribute("staff");
        if (username == null) {
            return Optional.empty();
        }
        return staff.info((String) username);
    }
}`;

const LOGIN_IMPORTS = `import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;`;

const LOGIN_HEAD = `@RestController
public class LoginController {

    private final StaffRepository staff;
    private final PasswordEncoder encoder;
    private final SignedIn signedIn;

    public LoginController(StaffRepository staff, PasswordEncoder encoder, SignedIn signedIn) {
        this.staff = staff;
        this.encoder = encoder;
        this.signedIn = signedIn;
    }

    record LoginRequest(
            @NotBlank(message = "username must not be blank") String username,
            @NotBlank(message = "password must not be blank") String password) {
    }`;

const LOGOUT_METHOD = `    @PostMapping("/api/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest http) {
        HttpSession session = http.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }`;

/** First version: a different sentence for an unknown username and a wrong password. */
export const LOGIN_CONTROLLER_V2A = `${LOGIN_IMPORTS}

${LOGIN_HEAD}

    @PostMapping("/api/login")
    public StaffInfo login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        StaffAccount account = staff.find(request.username())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "No staff member with that username"));
        if (!encoder.matches(request.password(), account.password_hash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong password");
        }
        HttpSession session = http.getSession();
        http.changeSessionId();
        session.setAttribute("staff", account.username());
        return new StaffInfo(account.username(), account.role());
    }

    @GetMapping("/api/me")
    public StaffInfo me(HttpServletRequest http) {
        return signedIn.who(http).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in"));
    }

${LOGOUT_METHOD}
}`;

/** Second version: one sentence, but login and /api/me answer the whole StaffAccount, hash included. */
export const LOGIN_CONTROLLER_V2B = `${LOGIN_IMPORTS}

${LOGIN_HEAD}

    @PostMapping("/api/login")
    public StaffAccount login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        StaffAccount account = staff.find(request.username()).orElse(null);
        if (account == null || !encoder.matches(request.password(), account.password_hash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        HttpSession session = http.getSession();
        http.changeSessionId();
        session.setAttribute("staff", account.username());
        return account;
    }

    @GetMapping("/api/me")
    public StaffAccount me(HttpServletRequest http) {
        HttpSession session = http.getSession(false);
        if (session == null || session.getAttribute("staff") == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in");
        }
        return staff.find((String) session.getAttribute("staff"))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in"));
    }

${LOGOUT_METHOD}
}`;

export const LOGIN_CONTROLLER_V2 = `${LOGIN_IMPORTS}

${LOGIN_HEAD}

    @PostMapping("/api/login")
    public StaffInfo login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        StaffAccount account = staff.find(request.username()).orElse(null);
        if (account == null || !encoder.matches(request.password(), account.password_hash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong username or password");
        }
        HttpSession session = http.getSession();
        http.changeSessionId();
        session.setAttribute("staff", account.username());
        return new StaffInfo(account.username(), account.role());
    }

    @GetMapping("/api/me")
    public StaffInfo me(HttpServletRequest http) {
        return signedIn.who(http).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in"));
    }

${LOGOUT_METHOD}
}`;

// ---- Lesson 2, Part 2: the sign-in page -------------------------------------------------------------------

export const LOGIN_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Sign in — Aling Nena's Canteen</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <h1>Staff sign in</h1>
  <form id="login-form">
    <label for="username">Username</label>
    <input type="text" id="username" autocomplete="username">
    <label for="password">Password</label>
    <input type="password" id="password" autocomplete="current-password">
    <button type="submit">Sign in</button>
  </form>
  <p id="result"></p>
  <script src="api.js"></script>
  <script src="login.js"></script>
</body>
</html>`;

export const LOGIN_JS_V2 = `const form = document.getElementById("login-form");
const result = document.getElementById("result");

form.addEventListener("submit", function (event) {
  event.preventDefault();
  apiSend("POST", "/api/login", {
    username: document.getElementById("username").value,
    password: document.getElementById("password").value
  })
    .then(me => {
      result.textContent = \`Signed in as \${me.username} (\${me.role})\`;
      location.href = "staff.html";
    })
    .catch(error => {
      result.textContent = \`Sorry: \${error.message}\`;
    });
});`;

/** Lesson 3, Part 2: after signing in you go back to the page that sent you (only a plain page of this site). */
export const LOGIN_JS_V3 = `const form = document.getElementById("login-form");
const result = document.getElementById("result");

function nextPage() {
  const next = new URLSearchParams(location.search).get("next");
  if (next && /^\\/[a-z0-9-]+\\.html(\\?[a-z0-9=&]*)?$/.test(next)) {
    return next;
  }
  return "staff.html";
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  apiSend("POST", "/api/login", {
    username: document.getElementById("username").value,
    password: document.getElementById("password").value
  })
    .then(me => {
      result.textContent = \`Signed in as \${me.username} (\${me.role})\`;
      location.href = nextPage();
    })
    .catch(error => {
      result.textContent = \`Sorry: \${error.message}\`;
    });
});`;

// ---- Lesson 3: the wall ------------------------------------------------------------------------------------

export const WEB_CONFIG = `import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AuthWall wall;

    public WebConfig(AuthWall wall) {
        this.wall = wall;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(wall).addPathPatterns("/api/**");
    }
}`;

const WALL_IMPORTS = `import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;`;

const WALL_HEAD = `@Component
public class AuthWall implements HandlerInterceptor {

    private final SignedIn signedIn;

    public AuthWall(SignedIn signedIn) {
        this.signedIn = signedIn;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {`;

/** First version: every /api address needs a sign-in, so nobody can reach the login endpoint. */
export const AUTH_WALL_V3A = `${WALL_IMPORTS}

${WALL_HEAD}
        if (request.getServletPath().startsWith("/api/") && signedIn.who(request).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        return true;
    }
}`;

/** Second first-version: the wall guards exactly one path and leaves the rest open. */
export const AUTH_WALL_V3B = `${WALL_IMPORTS}

${WALL_HEAD}
        if (request.getServletPath().equals("/api/staff/snacks") && signedIn.who(request).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        return true;
    }
}`;

export const AUTH_WALL_V3 = `${WALL_IMPORTS}

${WALL_HEAD}
        String path = request.getServletPath();
        if (needsSignIn(path) && signedIn.who(request).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        return true;
    }

    private boolean needsSignIn(String path) {
        return path.startsWith("/api/staff/") || path.equals("/api/summary");
    }
}`;

/**
 * Trap (observed on the rig): the same wall reading the raw address. '/api/staff;x=1/snacks', '/api/%73taff/snacks' and
 * '/api/summary;x=1' all reach the handler (200) because Spring decodes the address and drops ';x=1', while this wall compares the raw text.
 */
export const AUTH_WALL_V3C = replaceExactly(AUTH_WALL_V3, "String path = request.getServletPath();", "String path = request.getRequestURI();");

// ---- Lesson 4: the rule table ---------------------------------------------------------------------------------

/** Trap: every POST, PUT and DELETE needs a sign-in (except login and logout), so a customer cannot order. */
export const AUTH_WALL_V4A = `${WALL_IMPORTS}

${WALL_HEAD}
        String who = whoMay(request.getMethod(), request.getServletPath());
        if (who.equals("signed in") && signedIn.who(request).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        return true;
    }

    private String whoMay(String method, String path) {
        if (path.startsWith("/api/staff/") || path.equals("/api/summary")) {
            return "signed in";
        }
        if (!method.equals("GET") && !path.equals("/api/login") && !path.equals("/api/logout")) {
            return "signed in";
        }
        return "anyone";
    }
}`;

export const AUTH_WALL_V4 = `${WALL_IMPORTS}

${WALL_HEAD}
        String who = whoMay(request.getMethod(), request.getServletPath());
        if (who.equals("signed in") && signedIn.who(request).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        return true;
    }

    private String whoMay(String method, String path) {
        boolean read = method.equals("GET") || method.equals("HEAD") || method.equals("OPTIONS");
        if (path.startsWith("/api/staff/") || path.equals("/api/summary")) {
            return "signed in";
        }
        if (path.startsWith("/api/snacks") || path.startsWith("/api/special")) {
            return read ? "anyone" : "signed in";
        }
        if (path.startsWith("/api/orders/") && !read) {
            return "signed in";
        }
        if (path.equals("/api/orders") || path.equals("/api/login") || path.equals("/api/logout")) {
            return "anyone";
        }
        return read ? "anyone" : "signed in";
    }
}`;

/** Trap: the same table whose last line lets every request nobody named through (an address of your own that writes stays open to a stranger). */
export const AUTH_WALL_V4B = replaceExactly(
  AUTH_WALL_V4,
  `        return read ? "anyone" : "signed in";
    }
}`,
  `        return "anyone";
    }
}`,
);

// ---- Lesson 5: roles and accounts --------------------------------------------------------------------------------

/** Lesson 5 final: three answers to "who may": anyone, signed in, manager. 401 when nobody is signed in, 403 when the role is not enough. */
export const AUTH_WALL_V5 = `import java.util.Optional;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AuthWall implements HandlerInterceptor {

    private final SignedIn signedIn;

    public AuthWall(SignedIn signedIn) {
        this.signedIn = signedIn;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String who = whoMay(request.getMethod(), request.getServletPath());
        if (who.equals("anyone")) {
            return true;
        }
        Optional<StaffInfo> me = signedIn.who(request);
        if (me.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in first");
        }
        if (who.equals("manager") && !me.get().role().equals("manager")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a manager can do this");
        }
        return true;
    }

    private String whoMay(String method, String path) {
        boolean read = method.equals("GET") || method.equals("HEAD") || method.equals("OPTIONS");
        if (path.startsWith("/api/staff/accounts")) {
            return "manager";
        }
        if (path.startsWith("/api/staff/") || path.equals("/api/summary")) {
            return "signed in";
        }
        if (path.startsWith("/api/snacks") || path.startsWith("/api/special")) {
            return read ? "anyone" : "manager";
        }
        if (path.startsWith("/api/orders/") && !read) {
            return "signed in";
        }
        if (path.equals("/api/orders") || path.equals("/api/login") || path.equals("/api/logout")) {
            return "anyone";
        }
        return read ? "anyone" : "signed in";
    }
}`;

/** Lesson 6: the change-password address needs a sign-in (a cashier too). */
export const AUTH_WALL_V6 = replaceExactly(
  AUTH_WALL_V5,
  `        if (path.startsWith("/api/orders/") && !read) {
            return "signed in";
        }`,
  `        if (path.startsWith("/api/orders/") && !read) {
            return "signed in";
        }
        if (path.equals("/api/me/password")) {
            return "signed in";
        }`,
);

/**
 * Lesson 6, wrong version. Naming /api/me/password in the rule table changes nothing for a stranger on its own: the last line of whoMay already asks for a
 * sign-in for any write nobody named, so the change address is walled without its own line. What does go wrong is a broader rule ABOVE the password rule that
 * answers "anyone" for everything under /api/me: the wall then lets the signed-out change request through, and the method refuses it with its own sentence
 * (captured on a real build: 401 "Not signed in" instead of the wall's "Sign in first").
 */
export const AUTH_WALL_V6D = replaceExactly(
  AUTH_WALL_V6,
  `        if (path.equals("/api/me/password")) {`,
  `        if (path.startsWith("/api/me")) {
            return "anyone";
        }
        if (path.equals("/api/me/password")) {`,
);

export const ACCOUNT_CONTROLLER_V5 = `import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class AccountController {

    private final StaffRepository staff;
    private final PasswordEncoder encoder;
    private final SignedIn signedIn;

    public AccountController(StaffRepository staff, PasswordEncoder encoder, SignedIn signedIn) {
        this.staff = staff;
        this.encoder = encoder;
        this.signedIn = signedIn;
    }

    record AccountRequest(
            @NotNull(message = "username must be 3 to 30 lowercase letters or digits")
            @Pattern(regexp = "[a-z0-9]{3,30}", message = "username must be 3 to 30 lowercase letters or digits") String username,
            @NotNull(message = "password must be 8 to 72 keyboard characters (no accents)")
            @Pattern(regexp = "[ -~]{8,72}", message = "password must be 8 to 72 keyboard characters (no accents)")
            @Pattern(regexp = ".*[!-~].*", message = "password must not be only spaces") String password,
            @NotNull(message = "role must be manager or cashier")
            @Pattern(regexp = "manager|cashier", message = "role must be manager or cashier") String role) {
    }

    @GetMapping("/api/staff/accounts")
    public List<StaffInfo> listAccounts() {
        return staff.list();
    }

    @PostMapping("/api/staff/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffInfo addAccount(@Valid @RequestBody AccountRequest request) {
        try {
            staff.add(request.username(), encoder.encode(request.password()), request.role());
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username " + request.username() + " is taken");
        }
        return new StaffInfo(request.username(), request.role());
    }

    @DeleteMapping("/api/staff/accounts/{username}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeAccount(@PathVariable String username, HttpServletRequest http) {
        String mine = signedIn.who(http).map(StaffInfo::username).orElse("");
        boolean isMine = staff.find(username).map(account -> account.username().equals(mine)).orElse(false);
        if (isMine) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You can't remove the account you are signed in with");
        }
        if (staff.remove(username) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No account named " + username);
        }
    }
}`;

// ---- Lesson 6: change your own password ---------------------------------------------------------------------------

export const PASSWORD_CHANGE_RECORD = `    record PasswordChange(
            @NotBlank(message = "old_password must not be blank") String old_password,
            @NotNull(message = "new_password must be 8 to 72 keyboard characters (no accents)")
            @Pattern(regexp = "[ -~]{8,72}", message = "new_password must be 8 to 72 keyboard characters (no accents)")
            @Pattern(regexp = ".*[!-~].*", message = "new_password must not be only spaces") String new_password) {
    }`;

export const CHANGE_PASSWORD_METHOD = `    @PutMapping("/api/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody PasswordChange change, HttpServletRequest http) {
        StaffInfo me = signedIn.who(http).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in"));
        StaffAccount account = staff.find(me.username()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not signed in"));
        if (!encoder.matches(change.old_password(), account.password_hash())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Old password is wrong");
        }
        staff.setPasswordHash(me.username(), encoder.encode(change.new_password()));
    }`;

export const LOGIN_CONTROLLER_V6 = [
  (c: string) =>
    replaceExactly(c, "import jakarta.validation.constraints.NotBlank;", "import jakarta.validation.constraints.NotBlank;\nimport jakarta.validation.constraints.NotNull;\nimport jakarta.validation.constraints.Pattern;"),
  (c: string) => replaceExactly(c, "import org.springframework.web.bind.annotation.PostMapping;", "import org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.PutMapping;"),
  (c: string) =>
    replaceExactly(c, '            @NotBlank(message = "password must not be blank") String password) {\n    }', `            @NotBlank(message = "password must not be blank") String password) {\n    }\n\n${PASSWORD_CHANGE_RECORD}`),
  (c: string) => replaceExactly(c, '    @PostMapping("/api/logout")', `${CHANGE_PASSWORD_METHOD}\n\n    @PostMapping("/api/logout")`),
].reduce((code, step) => step(code), LOGIN_CONTROLLER_V2);

/** The line Lesson 6 adds to application.properties: a signed-in browser is signed out after this long without a request. */
export const SESSION_TIMEOUT_LINE = "server.servlet.session.timeout=30m";
/** The same line with a minute, for the lab that watches a session expire (the student puts the 30m back). */
export const SESSION_TIMEOUT_SHORT = "server.servlet.session.timeout=1m";

// ---- Pages: api.js, the sign-in bar ----------------------------------------------------------------------------------

/** api.js after Lesson 3, Part 2: a 401 from any page but login.html sends the person to login.html, remembering where they were. */
export const API_JS_V3 = replaceExactly(
  API_JS,
  `    if (!response.ok) {
      throw new Error(data.message);
    }`,
  `    if (response.status === 401 && !location.pathname.endsWith("login.html")) {
      location.href = "login.html?next=" + encodeURIComponent(location.pathname + location.search);
    }
    if (!response.ok) {
      throw new Error(data.message);
    }`,
);

export const STAFF_BAR_JS_V3 = `const whoAmI = apiGet("/api/me");

const bar = document.createElement("p");
bar.id = "staff-bar";
document.body.prepend(bar);

whoAmI
  .then(me => {
    bar.textContent = \`Signed in as \${me.username} (\${me.role}) \`;
    const signOut = document.createElement("button");
    signOut.type = "button";
    signOut.textContent = "Sign out";
    signOut.addEventListener("click", function () {
      apiSend("POST", "/api/logout").then(() => {
        location.href = "login.html";
      });
    });
    bar.append(signOut);
  })
  .catch(error => {
    bar.textContent = \`Sorry: \${error.message}\`;
  });`;

/** Lesson 5, Part 2: a cashier's page hides what a cashier cannot do (the API still refuses it: the page is not the wall). */
export const STAFF_BAR_JS_V5 = `const whoAmI = apiGet("/api/me");

const style = document.createElement("style");
style.textContent = ".cashier .manager-only { display: none; } body:not(.cashier) .cashier-only { display: none; }";
document.head.append(style);

const bar = document.createElement("p");
bar.id = "staff-bar";
document.body.prepend(bar);

whoAmI
  .then(me => {
    bar.textContent = \`Signed in as \${me.username} (\${me.role}) \`;
    const accounts = document.createElement("a");
    accounts.href = "accounts.html";
    accounts.textContent = "Staff accounts";
    accounts.className = "manager-only";
    const signOut = document.createElement("button");
    signOut.type = "button";
    signOut.textContent = "Sign out";
    signOut.addEventListener("click", function () {
      apiSend("POST", "/api/logout").then(() => {
        location.href = "login.html";
      });
    });
    bar.append(accounts, " ", signOut);
    if (me.role !== "manager") {
      document.body.classList.add("cashier");
    }
  })
  .catch(error => {
    bar.textContent = \`Sorry: \${error.message}\`;
  });`;

/** Lesson 6, Part 2: the bar also links to the change-password page. */
export const STAFF_BAR_JS_V6 = replaceExactly(
  replaceExactly(
    STAFF_BAR_JS_V5,
    `    const signOut = document.createElement("button");`,
    `    const password = document.createElement("a");
    password.href = "change-password.html";
    password.textContent = "Change password";
    const signOut = document.createElement("button");`,
  ),
  `    bar.append(accounts, " ", signOut);`,
  `    bar.append(accounts, " ", password, " ", signOut);`,
);

const API_SCRIPT = `  <script src="api.js"></script>`;
const withBar = (html: string, page: string) =>
  replaceExactly(html, `${API_SCRIPT}\n  <script src="${page}.js"></script>`, `${API_SCRIPT}\n  <script src="staff-bar.js"></script>\n  <script src="${page}.js"></script>`);

// Lesson 3, Part 2: staff.html; Lesson 4, Part 2: the other four staff pages.
export const STAFF_HTML_V3 = withBar(STAFF_HTML_V9, "staff");
export const ADD_SNACK_HTML_V4 = withBar(ADD_SNACK_HTML_V9, "add-snack");
export const EDIT_SNACK_HTML_V4 = withBar(EDIT_SNACK_HTML_V9, "edit-snack");
export const SPECIAL_HTML_V4 = withBar(SPECIAL_HTML_V9, "special");
export const ORDERS_HTML_V4 = withBar(ORDERS_HTML_D2B, "orders");

// Lesson 5, Part 2: what a cashier does not see.
export const STAFF_HTML_V5 = [
  (c: string) => replaceExactly(c, "<th>Actions</th>", '<th class="manager-only">Actions</th>'),
  (c: string) => replaceExactly(c, "  <p>A snack that has been sold", '  <p class="manager-only">A snack that has been sold'),
  (c: string) => replaceExactly(c, "  <h2>Add a snack</h2>", '  <div class="manager-only">\n  <h2>Add a snack</h2>'),
  (c: string) => replaceExactly(c, '    <button type="submit">Add snack</button>\n  </form>', '    <button type="submit">Add snack</button>\n  </form>\n  </div>'),
].reduce((code, step) => step(code), STAFF_HTML_V3);
export const STAFF_JS_ACTIONS_OLD = `const actions = document.createElement("td");`;
export const STAFF_JS_ACTIONS_NEW = `const actions = document.createElement("td");\n    actions.className = "manager-only";`;
export const STAFF_JS_V5 = replaceExactly(STAFF_JS_D4, STAFF_JS_ACTIONS_OLD, STAFF_JS_ACTIONS_NEW);

export const ADD_SNACK_HTML_V5 = replaceExactly(
  ADD_SNACK_HTML_V4,
  '  <form id="snack-form">',
  '  <p class="cashier-only">Only a manager can add snacks.</p>\n  <form id="snack-form" class="manager-only">',
);
export const EDIT_SNACK_HTML_V5 = [
  (c: string) => replaceExactly(c, '  <form id="edit-form">', '  <p class="cashier-only">Only a manager can change snacks.</p>\n  <form id="edit-form" class="manager-only">'),
  (c: string) => replaceExactly(c, '<button type="button" id="remove">', '<button type="button" id="remove" class="manager-only">'),
  (c: string) => replaceExactly(c, '<button type="button" id="availability">', '<button type="button" id="availability" class="manager-only">'),
].reduce((code, step) => step(code), EDIT_SNACK_HTML_V4);
export const SPECIAL_HTML_V5 = [
  (c: string) => replaceExactly(c, '  <form id="special-form">', '  <p class="cashier-only">Only a manager can change the special.</p>\n  <form id="special-form" class="manager-only">'),
  (c: string) => replaceExactly(c, '<button type="button" id="remove-special">', '<button type="button" id="remove-special" class="manager-only">'),
].reduce((code, step) => step(code), SPECIAL_HTML_V4);

export const ACCOUNTS_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Staff accounts — Aling Nena's Canteen</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a href="staff.html">Staff</a>
  <h1>Staff accounts</h1>
  <p class="cashier-only">Only a manager can see the accounts.</p>
  <div class="manager-only">
    <table>
      <tr><th>Username</th><th>Role</th><th>Remove</th></tr>
      <tbody id="account-rows"></tbody>
    </table>
    <h2>Add an account</h2>
    <form id="account-form">
      <label for="new-username">Username</label>
      <input type="text" id="new-username" autocomplete="off">
      <label for="new-password">Password</label>
      <input type="password" id="new-password" autocomplete="new-password">
      <label for="new-role">Role</label>
      <select id="new-role">
        <option value="cashier">cashier</option>
        <option value="manager">manager</option>
      </select>
      <button type="submit">Add account</button>
    </form>
  </div>
  <p id="message"></p>
  <script src="api.js"></script>
  <script src="staff-bar.js"></script>
  <script src="accounts.js"></script>
</body>
</html>`;

export const ACCOUNTS_JS = `const rows = document.getElementById("account-rows");
const messageLine = document.getElementById("message");

function showAccounts(list) {
  rows.replaceChildren();
  for (const account of list) {
    const tr = document.createElement("tr");
    const name = document.createElement("td");
    name.textContent = account.username;
    const role = document.createElement("td");
    role.textContent = account.role;
    const action = document.createElement("td");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", function () {
      removeAccount(account.username);
    });
    action.append(remove);
    tr.append(name, role, action);
    rows.append(tr);
  }
}

function loadAccounts() {
  apiGet("/api/staff/accounts")
    .then(data => showAccounts(data))
    .catch(error => {
      messageLine.textContent = \`Sorry: \${error.message}\`;
    });
}

function removeAccount(username) {
  if (!confirm(\`Remove the account \${username}?\`)) {
    return;
  }
  apiSend("DELETE", \`/api/staff/accounts/\${username}\`)
    .then(() => {
      messageLine.textContent = \`Account \${username} is removed.\`;
      loadAccounts();
    })
    .catch(error => {
      messageLine.textContent = \`Sorry: \${error.message}\`;
    });
}

document.getElementById("account-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const account = {
    username: document.getElementById("new-username").value,
    password: document.getElementById("new-password").value,
    role: document.getElementById("new-role").value
  };
  apiSend("POST", "/api/staff/accounts", account)
    .then(data => {
      messageLine.textContent = \`Added: \${data.username} (\${data.role})\`;
      document.getElementById("new-password").value = "";
      loadAccounts();
    })
    .catch(error => {
      messageLine.textContent = \`Sorry: \${error.message}\`;
    });
});

loadAccounts();`;

export const CHANGE_PASSWORD_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Change password — Aling Nena's Canteen</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a href="staff.html">Staff</a>
  <h1>Change your password</h1>
  <form id="password-form">
    <label for="old-password">Old password</label>
    <input type="password" id="old-password" autocomplete="current-password">
    <label for="new-password">New password (8 characters or more)</label>
    <input type="password" id="new-password" autocomplete="new-password">
    <button type="submit">Change password</button>
  </form>
  <p id="result"></p>
  <script src="api.js"></script>
  <script src="staff-bar.js"></script>
  <script src="change-password.js"></script>
</body>
</html>`;

export const CHANGE_PASSWORD_JS = `const form = document.getElementById("password-form");
const result = document.getElementById("result");

form.addEventListener("submit", function (event) {
  event.preventDefault();
  apiSend("PUT", "/api/me/password", {
    old_password: document.getElementById("old-password").value,
    new_password: document.getElementById("new-password").value
  })
    .then(() => {
      result.textContent = "Your password is changed.";
      form.reset();
    })
    .catch(error => {
      result.textContent = \`Sorry: \${error.message}\`;
    });
});`;

// ---- Lessons 7 to 9: the jar, the settings, setup.sql, the handoff folder --------------------------------------------

/** application.properties as Week 8 left it, with Lesson 6's session line: the datasource lines (and the password) are in the jar. */
export const PROPERTIES_INSIDE = `spring.application.name=canteen-web
spring.web.error.include-message=always
spring.web.resources.cache.period=0
${SESSION_TIMEOUT_LINE}
${DATASOURCE_LINES}`;

/** Lesson 7, Part 2: the jar's own file keeps only what is the same on every machine. */
export const PROPERTIES_JAR = `spring.application.name=canteen-web
spring.web.error.include-message=always
spring.web.resources.cache.period=0
${SESSION_TIMEOUT_LINE}`;

/** The file beside pom.xml (and, copied, beside the jar): only what differs from machine to machine. */
export const PROPERTIES_EXTERNAL = DATASOURCE_LINES;

/** The template that goes into the handoff folder: placeholders only, a port that is not the class copy's, and its own cookie name. */
export const HANDOFF_PROPERTIES = `spring.datasource.url=jdbc:mysql://localhost:3306/canteen_handoff
spring.datasource.username=YOUR_MYSQL_USERNAME
spring.datasource.password=YOUR_MYSQL_PASSWORD
server.port=8081
server.servlet.session.cookie.name=CANTEEN_HANDOFF`;

/** The hash of SETUP_WORD (`change-me-first`) made by this app's own BCryptPasswordEncoder; a published practice word, not anyone's password. */
export const SETUP_OWNER_HASH = "$2a$10$896G2960QgYKqd6c6.8M4ugwjOiRw088TyNqpazbAwnqawHAKnFn2";

export const SETUP_SQL = `CREATE DATABASE IF NOT EXISTS canteen_handoff;
USE canteen_handoff;

CREATE TABLE snacks (
  snack_id INT PRIMARY KEY,
  name VARCHAR(50),
  price INT,
  available BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE sales (
  sale_id INT PRIMARY KEY AUTO_INCREMENT,
  snack_id INT NULL,
  sold_on DATE,
  qty INT,
  price_paid INT NULL,
  FOREIGN KEY (snack_id) REFERENCES snacks (snack_id)
);

CREATE TABLE specials (
  special_id INT PRIMARY KEY AUTO_INCREMENT,
  snack_id INT,
  special_price INT,
  FOREIGN KEY (snack_id) REFERENCES snacks (snack_id)
);

CREATE TABLE canteen_info (
  info_id INT PRIMARY KEY,
  name VARCHAR(50),
  opens VARCHAR(10),
  closes VARCHAR(10)
);

CREATE TABLE staff (
  username VARCHAR(30) PRIMARY KEY,
  password_hash VARCHAR(100) NOT NULL,
  role VARCHAR(10) NOT NULL
);

INSERT INTO snacks (snack_id, name, price) VALUES (1, 'Banana cue', 15), (2, 'Turon', 12), (3, 'Gulaman', 10);
INSERT INTO canteen_info (info_id, name, opens, closes) VALUES (1, 'Aling Nena''s Canteen', '7:00', '16:00');
INSERT INTO staff (username, password_hash, role) VALUES ('owner', '${SETUP_OWNER_HASH}', 'manager');`;

export const JAR_NAME = "canteen-web-0.0.1-SNAPSHOT.jar";

/** The step the first README draft leaves out (Lesson 9 puts it back): where the terminal must be, and how to open one there. */
export const README_TERMINAL_STEP = `1. Open a terminal in THIS folder (the one with ${JAR_NAME} in it): in File Explorer,
   click the folder's address bar, type  cmd  and press Enter.
   Check Java: type  java -version  and press Enter. It must say 17 or higher.`;

/** The README after the rehearsal. Written for someone who was not in the class. */
export const README_TXT = `Aling Nena's Canteen: how to run it
====================================

You need: Java 17 or newer, and MySQL 8 running on this computer.

${README_TERMINAL_STEP}

2. Make the database. In MySQL (SQLTools, Workbench or the mysql command), run
   all of setup.sql. It makes a database named canteen_handoff with its tables,
   three snacks and one account. Run setup.sql only once: a second run answers
   "table already exists" and changes nothing. If the first run stopped with an
   error partway, run  DROP DATABASE canteen_handoff;  and then run the whole
   file again.
   Or, if the mysql command is installed: in cmd (not PowerShell), in the folder
   that holds setup.sql, type
   mysql -u YOUR_MYSQL_USERNAME -p < setup.sql
   then type your MySQL password when it asks.

3. Open application.properties in a text editor. Replace YOUR_MYSQL_USERNAME and
   YOUR_MYSQL_PASSWORD with the user name and password of your own MySQL. Save it.
   The address in that file (the one with  localhost:3306  in it) assumes MySQL
   on this computer on its usual port, 3306. If yours listens on another port,
   change the number 3306 to yours.
   Keep this file in this folder, next to the jar.

4. In the terminal, type:

   java -jar ${JAR_NAME}

   Wait until you see "Started CanteenWebApplication".
   If it says the port is already in use, change server.port in
   application.properties to another number such as 8082 and run it again.

5. Open http://localhost:8081/login.html in a browser. (8081 is the port from
   step 4, unless you changed it there: then use your number.)
   Staff sign in there with the username owner and the password change-me-first.

6. Right away, on the staff page, choose "Change password" and pick your own
   password. Until you do, anyone who has this folder, or who can reach
   this running copy in a browser, can sign in as owner.

7. To stop the canteen, click the title bar of its window (not inside the window)
   and press Ctrl+C. If the prompt does not come back, press Esc, then Ctrl+C again.
   A window that seems frozen after a click inside it carries on when Esc is pressed.
`;

/** The README as it stood before the rehearsal: step 1 forgets that the terminal must be IN this folder. */
export const README_TXT_A = replaceExactly(
  README_TXT,
  README_TERMINAL_STEP,
  `1. Check Java: type  java -version  and press Enter. It must say 17 or higher.`,
);

// ---- Stages -------------------------------------------------------------------------------------------------------------

/**
 * What a stage is made of. `files` maps a file (a Java file name, or a page name under static/) to the NAME of the exported
 * constant that holds its text; `from` is the stage it builds on ("W10" is the Week 10 end state, written from unit3-week10's
 * constants); `deps` names POM dependency constants; `remove` deletes files; `props` names the application.properties
 * constant (default: Week 10's, with the datasource lines); `external` names the constant for a file beside pom.xml;
 * `handoff` names the constants of the files of the handoff folder (by the name they have in the folder);
 * `sql` names the SQL constants the stage needs run first.
 */
export type Stage = {
  from: string | null;
  files?: Record<string, string>;
  remove?: string[];
  deps?: string[];
  props?: string;
  external?: string;
  handoff?: Record<string, string>;
  sql?: string[];
};

export const STAGES: Record<string, Stage> = {
  W10: { from: null },
  L1: { from: "W10", deps: ["POM_CRYPTO_DEP"], files: { "PasswordConfig.java": "PASSWORD_CONFIG", "HashScratchController.java": "HASH_SCRATCH_V1" }, sql: ["SQL_STAFF_CREATE"] },
  L1P2: { from: "L1", files: { "HashScratchController.java": "HASH_SCRATCH_V2" } },
  L2A: {
    from: "L1P2",
    remove: ["HashScratchController.java"],
    files: {
      "StaffAccount.java": "STAFF_ACCOUNT_FILE",
      "StaffInfo.java": "STAFF_INFO_FILE",
      "StaffRepository.java": "STAFF_REPOSITORY_V2",
      "SignedIn.java": "SIGNED_IN_FILE",
      "LoginController.java": "LOGIN_CONTROLLER_V2A",
    },
  },
  L2B: { from: "L2A", files: { "LoginController.java": "LOGIN_CONTROLLER_V2B" } },
  L2: { from: "L2A", files: { "LoginController.java": "LOGIN_CONTROLLER_V2" } },
  L2P2: { from: "L2", files: { "login.html": "LOGIN_HTML", "login.js": "LOGIN_JS_V2" } },
  L3A: { from: "L2P2", files: { "AuthWall.java": "AUTH_WALL_V3A", "WebConfig.java": "WEB_CONFIG" } },
  L3B: { from: "L2P2", files: { "AuthWall.java": "AUTH_WALL_V3B", "WebConfig.java": "WEB_CONFIG" } },
  L3C: { from: "L2P2", files: { "AuthWall.java": "AUTH_WALL_V3C", "WebConfig.java": "WEB_CONFIG" } },
  L3: { from: "L2P2", files: { "AuthWall.java": "AUTH_WALL_V3", "WebConfig.java": "WEB_CONFIG" } },
  L3P2: { from: "L3", files: { "api.js": "API_JS_V3", "staff-bar.js": "STAFF_BAR_JS_V3", "staff.html": "STAFF_HTML_V3", "login.js": "LOGIN_JS_V3" } },
  L4A: { from: "L3P2", files: { "AuthWall.java": "AUTH_WALL_V4A" } },
  L4B: { from: "L3P2", files: { "AuthWall.java": "AUTH_WALL_V4B" } },
  L4: { from: "L3P2", files: { "AuthWall.java": "AUTH_WALL_V4" } },
  L4P2: {
    from: "L4",
    files: { "add-snack.html": "ADD_SNACK_HTML_V4", "edit-snack.html": "EDIT_SNACK_HTML_V4", "special.html": "SPECIAL_HTML_V4", "orders.html": "ORDERS_HTML_V4" },
  },
  L5: { from: "L4P2", files: { "AuthWall.java": "AUTH_WALL_V5", "StaffRepository.java": "STAFF_REPOSITORY_V5", "AccountController.java": "ACCOUNT_CONTROLLER_V5" } },
  L5P2: {
    from: "L5",
    files: {
      "staff-bar.js": "STAFF_BAR_JS_V5",
      "staff.html": "STAFF_HTML_V5",
      "staff.js": "STAFF_JS_V5",
      "add-snack.html": "ADD_SNACK_HTML_V5",
      "edit-snack.html": "EDIT_SNACK_HTML_V5",
      "special.html": "SPECIAL_HTML_V5",
      "accounts.html": "ACCOUNTS_HTML",
      "accounts.js": "ACCOUNTS_JS",
    },
  },
  L6: {
    from: "L5P2",
    props: "PROPERTIES_INSIDE",
    files: { "AuthWall.java": "AUTH_WALL_V6", "StaffRepository.java": "STAFF_REPOSITORY_V6", "LoginController.java": "LOGIN_CONTROLLER_V6" },
  },
  L6P2: { from: "L6", files: { "staff-bar.js": "STAFF_BAR_JS_V6", "change-password.html": "CHANGE_PASSWORD_HTML", "change-password.js": "CHANGE_PASSWORD_JS" } },
  L7: { from: "L6P2" },
  L7P2: { from: "L7", props: "PROPERTIES_JAR", external: "PROPERTIES_EXTERNAL" },
  L8: { from: "L7P2" },
  L8P2: { from: "L8", handoff: { "application.properties": "HANDOFF_PROPERTIES", "setup.sql": "SETUP_SQL", "README.txt": "README_TXT_A" } },
  L9A: { from: "L8P2" },
  L9: { from: "L8P2", handoff: { "application.properties": "HANDOFF_PROPERTIES", "setup.sql": "SETUP_SQL", "README.txt": "README_TXT" } },
};

// added by lessons 1-5 -----------------------------------------------------------------------------------------
/** Lesson 1, Part 2: what a stored hash says about itself (never the hash). */
export const SQL_STAFF_SHAPE = "SELECT username, LEFT(password_hash, 7) AS algorithm_and_cost, LENGTH(password_hash) AS total_length FROM school.staff;";
/** Lesson 1, Part 2: a second row made from the SAME word, with a second hash the scratch address printed. */
export const SQL_STAFF_INSERT_TWIN = "INSERT INTO school.staff (username, password_hash, role) VALUES ('twin', 'PASTE_A_SECOND_HASH_HERE', 'cashier');";
/** The two rows were made from the same word: the hashes are not equal and neither are their salts. */
export const SQL_STAFF_TWIN_COMPARE =
  "SELECT a.password_hash = b.password_hash AS same_hash, SUBSTRING(a.password_hash, 8, 22) = SUBSTRING(b.password_hash, 8, 22) AS same_salt FROM school.staff a, school.staff b WHERE a.username = 'owner' AND b.username = 'twin';";
export const SQL_STAFF_DELETE_TWIN = "DELETE FROM school.staff WHERE username = 'twin';";

// added by lessons 6-10 -----------------------------------------------------------------------------------------
/** Lesson 6: the three import lines the change-password method needs on top of the ones LoginController already has. */
export const CHANGE_PASSWORD_IMPORT_LINES = `import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.PutMapping;`;
/** Lesson 6, first version: nothing asks Spring to check the body (no @Valid), so the rules on the record do nothing. */
export const CHANGE_PASSWORD_METHOD_V6A = replaceExactly(CHANGE_PASSWORD_METHOD, "@Valid @RequestBody PasswordChange change", "@RequestBody PasswordChange change");
/** Lesson 6, error clinic: the method hashes the new word and never saves it, so the old word keeps working. */
export const CHANGE_PASSWORD_METHOD_V6B = replaceExactly(
  CHANGE_PASSWORD_METHOD,
  "        staff.setPasswordHash(me.username(), encoder.encode(change.new_password()));",
  "        encoder.encode(change.new_password());",
);
/** Lesson 6, audit trap: a debugging line that prints both words into the terminal. */
export const CHANGE_PASSWORD_METHOD_V6C = replaceExactly(
  CHANGE_PASSWORD_METHOD,
  "        StaffAccount account =",
  '        System.out.println("changing " + me.username() + ": " + change.old_password() + " to " + change.new_password());\n        StaffAccount account =',
);
/** Lesson 6, wrong version for the console lines' checks: the old-word comparison is gone, so a wrong old word is accepted and the new word is saved. */
export const CHANGE_PASSWORD_METHOD_V6E = replaceExactly(
  CHANGE_PASSWORD_METHOD,
  `        if (!encoder.matches(change.old_password(), account.password_hash())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Old password is wrong");
        }
`,
  "",
);
export const LOGIN_CONTROLLER_V6A = replaceExactly(LOGIN_CONTROLLER_V6, CHANGE_PASSWORD_METHOD, CHANGE_PASSWORD_METHOD_V6A);
export const LOGIN_CONTROLLER_V6B = replaceExactly(LOGIN_CONTROLLER_V6, CHANGE_PASSWORD_METHOD, CHANGE_PASSWORD_METHOD_V6B);
export const LOGIN_CONTROLLER_V6C = replaceExactly(LOGIN_CONTROLLER_V6, CHANGE_PASSWORD_METHOD, CHANGE_PASSWORD_METHOD_V6C);
export const LOGIN_CONTROLLER_V6E = replaceExactly(LOGIN_CONTROLLER_V6, CHANGE_PASSWORD_METHOD, CHANGE_PASSWORD_METHOD_V6E);
/** Lesson 7: the terminal commands (the same in cmd and PowerShell). */
export const MVNW_PACKAGE_COMMAND = ".\\mvnw.cmd clean package";
export const MVNW_RUN_COMMAND = ".\\mvnw.cmd spring-boot:run";
export const JAR_RUN_COMMAND = `java -jar target\\${JAR_NAME}`;
export const JAR_RUN_HERE_COMMAND = `java -jar ${JAR_NAME}`;

// Lesson 6 stages: the first versions and the traps (the `L6` stage above is the finished one). They carry no `props`: the session-timeout line is added later in the lesson, so they keep Week 10's settings file.
STAGES.L6A = { from: "L5P2", files: { "AuthWall.java": "AUTH_WALL_V6", "StaffRepository.java": "STAFF_REPOSITORY_V6", "LoginController.java": "LOGIN_CONTROLLER_V6A" } };
STAGES.L6B = { from: "L5P2", files: { "AuthWall.java": "AUTH_WALL_V6", "StaffRepository.java": "STAFF_REPOSITORY_V6", "LoginController.java": "LOGIN_CONTROLLER_V6B" } };
STAGES.L6C = { from: "L5P2", files: { "AuthWall.java": "AUTH_WALL_V6", "StaffRepository.java": "STAFF_REPOSITORY_V6", "LoginController.java": "LOGIN_CONTROLLER_V6C" } };
/** A broader "anyone" rule for /api/me sits above the password rule: the wall lets a signed-out change request through, and the method itself refuses it (captured: 401 "Not signed in", not the wall's "Sign in first"); every other answer is the finished app's. */
STAGES.L6D = { from: "L5P2", files: { "AuthWall.java": "AUTH_WALL_V6D", "StaffRepository.java": "STAFF_REPOSITORY_V6", "LoginController.java": "LOGIN_CONTROLLER_V6" } };
/** The final app (change page included) with the old-word comparison deleted from the change method: the console lines that send a wrong old word must say so when it is accepted. */
STAGES.L6E = { from: "L6P2", files: { "LoginController.java": "LOGIN_CONTROLLER_V6E" } };
/** Lesson 5: the stored hashes all start the same way; a table that holds a plain password does not. */
export const SQL_STAFF_HASH_START = "SELECT username, LEFT(password_hash, 4) AS starts_with, LENGTH(password_hash) AS total_length FROM school.staff;";
/** The change page was built on top of the first version of the method (no @Valid): the page shows the old-word sentence for a short new word. */
STAGES.L6PA = { from: "L6A", files: { "staff-bar.js": "STAFF_BAR_JS_V6", "change-password.html": "CHANGE_PASSWORD_HTML", "change-password.js": "CHANGE_PASSWORD_JS" } };
/** Lesson 6: the lines the wall gets in `whoMay` (AUTH_WALL_V6 contains them, after the orders rule). */
export const AUTH_WALL_PASSWORD_BLOCK = `        if (path.equals("/api/me/password")) {
            return "signed in";
        }`;
/** Lesson 6: the one line that changes between the first version (no @Valid) and the finished method. */
export const CHANGE_SIGNATURE_OLD = "public void changePassword(@RequestBody PasswordChange change, HttpServletRequest http) {";
export const CHANGE_SIGNATURE_NEW = "public void changePassword(@Valid @RequestBody PasswordChange change, HttpServletRequest http) {";

// ---- Lessons 8 to 10: setup.sql, the handoff folder, the rehearsal, the audit -----------------------------------------
/** Lesson 8: the SQL the student runs to see what setup.sql built (the schema is named in each statement, so any connection works). */
export const SQL_HANDOFF_TABLES = "SHOW TABLES FROM canteen_handoff;";
export const SQL_HANDOFF_STAFF = "SELECT username, role, LENGTH(password_hash) AS hash_length FROM canteen_handoff.staff;";
export const SQL_HANDOFF_SNACKS = "SELECT snack_id, name, price FROM canteen_handoff.snacks;";
/** Lessons 8 and 9: throws the handoff schema away so setup.sql can build it again. Only ever this schema, never the class one. */
export const SQL_DROP_HANDOFF = "DROP DATABASE canteen_handoff;";
/**
 * Lesson 6, Part 2: the way back for a student who forgot their own manager word. One statement, run in SQLTools on the ledger connection: it sets the stored value of the manager row (owner) in the
 * class schema (school) to the published starter value, built from the constant so it cannot drift. The student then signs in with the published word and changes it at once.
 */
export const SQL_RESET_MANAGER = `UPDATE school.staff SET password_hash = '${SETUP_OWNER_HASH}' WHERE username = 'owner';`;
/**
 * Lesson 8, wrong version: setup.sql that forgot the specials table (GET /api/special then answers 500 instead of 404 "No special today"). A function, not a
 * constant: a second constant holding setup.sql would hold the published hash a second time, and the course keeps that hash in exactly one file text.
 */
export const setupSqlWithoutSpecials = (): string =>
  replaceExactly(
    SETUP_SQL,
    `CREATE TABLE specials (
  special_id INT PRIMARY KEY AUTO_INCREMENT,
  snack_id INT,
  special_price INT,
  FOREIGN KEY (snack_id) REFERENCES snacks (snack_id)
);

`,
    "",
  );
/** Lesson 8, wrong version: the settings template without its own cookie name (two copies on one computer then sign each other out). */
/** Wrong versions of the handed-over setup.sql (judged by the Lesson 8 and Lesson 10 folder checks): a made-up stored value in the shape of the stored value of a student's own class account (60 letters, starts $2a$10$), instead of the published one, and in addition to it. */
const OTHER_STORED_VALUE = "$2a$10$ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0";
export const setupSqlOtherStoredValue = (): string => replaceExactly(SETUP_SQL, SETUP_OWNER_HASH, OTHER_STORED_VALUE);
export const setupSqlExtraStoredValue = (): string =>
  `${SETUP_SQL}\nINSERT INTO staff (username, password_hash, role) VALUES ('maria', '${OTHER_STORED_VALUE}', 'manager');`;
export const HANDOFF_PROPERTIES_NO_COOKIE = replaceExactly(HANDOFF_PROPERTIES, "\nserver.servlet.session.cookie.name=CANTEEN_HANDOFF", "");
/** Lesson 9, wrong version: the template copied from the class copy keeps its port (the rehearsal could not start beside the class copy). */
export const HANDOFF_PROPERTIES_PORT_8080 = replaceExactly(HANDOFF_PROPERTIES, "server.port=8081", "server.port=8080");
/** The tables the app reads; setup.sql must make every one of them. */
export const HANDOFF_TABLES = ["snacks", "sales", "specials", "canteen_info", "staff"];
/** Lessons 8 to 10: Windows commands that read the handoff folder. Every one runs in cmd (File Explorer's address bar: type cmd, Enter). */
export const HANDOFF_DIR_COMMAND = "dir /b";
export const FINDSTR_README_STEPS = 'findstr /R /B /C:"[0-9]\\." README.txt';
export const FINDSTR_OTHER_PASSWORDS = 'findstr /B /C:"spring.datasource.password" application.properties | findstr /V /C:"YOUR_MYSQL_PASSWORD" | find /c /v ""';
export const FINDSTR_PLACEHOLDERS = 'findstr /C:"YOUR_MYSQL" application.properties';
export const FINDSTR_COOKIE_NAME = 'findstr /B /C:"server.servlet.session.cookie.name=" application.properties';
/**
 * Lessons 8 and 10: how many lines of setup.sql carry the published starter value (SETUP_OWNER_HASH, built from the constant so the text cannot drift: it is the published
 * value of a made-up word, not a secret), and how many lines carry any stored value at all (a bcrypt value starts with $2). Both must be one: the starter account's, and no other.
 * /L makes the search literal and /C: keeps the spaces and the quotes together; in cmd a $ inside the quotes is an ordinary character (in PowerShell it is not: these run in cmd).
 * `find /c /v ""` prints the number of lines findstr printed, and 0 when setup.sql is not there.
 */
export const FINDSTR_STARTER_VALUE = `findstr /L /C:"${SETUP_OWNER_HASH}" setup.sql | find /c /v ""`;
export const FINDSTR_STORED_VALUES = 'findstr /L /C:"$2" setup.sql | find /c /v ""';
export const FINDSTR_README_JAR = 'findstr /C:"java -jar" README.txt';
export const FINDSTR_README_TERMINAL = 'findstr /I /B /C:"1. Open a terminal in this folder" README.txt';
/** Lesson 10: the words the search audit looks for (VS Code: Ctrl+Shift+F). */
export const AUDIT_SEARCH_TERMS = { print: "System.out", rawAddress: "getRequestURI", hashInPages: "password_hash", datasource: "spring.datasource" };
/**
 * Lessons 8 and 10: what the JAR in the handoff folder carries inside, read without extracting it. tar ships with Windows 10 (1803 and later) and Windows 11 and reads a
 * jar (a zip); -xO writes the one named file to the pipe instead of to disk, so no settings file is left behind. Each command prints only a number, never a settings line.
 * The first (must be 0) counts the lines of the jar's own settings file that start with spring.datasource: a jar built before Lesson 7's Part 2 still carries the real
 * database settings there. The second (must be 1) counts the lines that start with the session-timeout setting, which stays in the jar: it proves the first command really
 * read the file (a tar that is not found, or a name that is wrong, also prints 0 for the first one).
 */
export const JAR_PROPERTIES_PATH = "BOOT-INF/classes/application.properties";
const tarJarLines = (start: string) => `tar -xOf ${JAR_NAME} ${JAR_PROPERTIES_PATH} | findstr /B /C:"${start}" | find /c /v ""`;
export const TAR_JAR_DATASOURCE = tarJarLines(AUDIT_SEARCH_TERMS.datasource);
export const TAR_JAR_SESSION = tarJarLines(SESSION_TIMEOUT_LINE.split("=")[0]);

// Lesson 8: setup.sql is already in the folder when Part 2 starts. The wrong versions are stages of their own.
STAGES.L8 = { from: "L7P2", handoff: { "setup.sql": "SETUP_SQL" } };
/** The handoff folder whose template forgot the cookie-name line (the wrong version Lessons 8 and 9 judge). The folder without the specials table is made by setupSqlWithoutSpecials(). */
STAGES.L8D = { from: "L8", handoff: { "application.properties": "HANDOFF_PROPERTIES_NO_COOKIE", "setup.sql": "SETUP_SQL", "README.txt": "README_TXT_A" } };

// added for the owner-row repair
/**
 * Lesson 1: the way out for a manager row that holds a bad value (cut off, or a space or line break inside), where running the INSERT again fails with Duplicate entry 'owner'
 * (the username is the primary key). The student pastes the freshly printed hash where PASTE_THE_VALUE_HERE is. It names the class schema and has a WHERE on purpose: one row.
 */
export const SQL_STAFF_REPAIR_OWNER = "UPDATE school.staff SET password_hash = 'PASTE_THE_VALUE_HERE' WHERE username = 'owner';";
/**
 * The stored form of the made-up practice word practice-only-1, printed by the course's own encoder (BCryptPasswordEncoder, 10 rounds) on a real build and published here. It is NOT a secret:
 * anyone who has this page knows the word. It exists only so that Lessons 2 to 5 can be finished after the scratch address is gone; Lesson 6 has the student choose a word of their own.
 */
export const PRACTICE_WORD_STORED = "$2a$10$DTgYwAwQtC/rG956XRs/uOjFNTn3ko2C.JUF97vxdsfHLKOjhs3ce";
/** Lessons 2 to 5: sets the manager row (owner) of the class schema (school) to the stored form of the practice word. Built from the constant so it cannot drift. */
export const SQL_RESET_OWNER_PRACTICE = `UPDATE school.staff SET password_hash = '${PRACTICE_WORD_STORED}' WHERE username = 'owner';`;
/** Lesson 2's second conditional step: the manager row is not there at all (the Lesson 1 INSERT was skipped), so the UPDATE changed 0 rows. One INSERT, built from the published practice value, naming the class schema. */
export const SQL_INSERT_OWNER_PRACTICE = `INSERT INTO school.staff (username, password_hash, role) VALUES ('owner', '${PRACTICE_WORD_STORED}', 'manager');`;
