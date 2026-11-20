// unit3-week10 · Lessons 6 to 10 — the Java, SQL and page code the validation labs type, as constants.
//
// Start state: Week 10's final app (`CONTROLLER_D5` in ./snippets.ts, the four repositories and the
// pages). Every stage below was composed from it by anchored splicing (each splice throws unless its
// anchor appears the expected number of times), written to a real Spring Boot 4.1.1 + MySQL 8.0 build,
// compiled, started and probed (see docs/agent/log/2026-11-18-week10-ten-lessons.md).
//
//   V6A   Lesson 6, first version: the Snack record has its rules, addSnack's own checks are commented out, and nothing is checked
//   V6    Lesson 6 final: + @Valid on addSnack (Spring answers with ITS sentence)
//   V7A   Lesson 7, first version: an advice class that answers the sentence as plain text
//   V7B   the advice answers the five keys of an error (ApiError); addSnack is as good as before
//   V7C   updateSnack's record has its rules but no @Valid (the trap)
//   V7    Lesson 7 final: updateSnack validated too; every hand-written snack check deleted
//   V8A   orders and the special price have rules but no @Valid (the trap, once more)
//   V8B   + @Valid on all three
//   V8C   sort is checked with @Pattern; nothing handles that exception yet (Spring's own 400)
//   V8D   + the advice handles it
//   V8    Lesson 8 final: + the advice handles ResponseStatusException (404 and 409)
//   V9    Lesson 9 final: several bad fields are answered together, sorted
//
// Student-visible Java never shows a password; the four repositories are not changed by these lessons.

import { CONTROLLER_D5, indent, replaceExactly, insertAfter } from "./snippets";

// ---- the dependency -------------------------------------------------------------

export const POM_VALIDATION_DEP = `<dependency>
	<groupId>org.springframework.boot</groupId>
	<artifactId>spring-boot-starter-validation</artifactId>
</dependency>`;

// ---- the records ------------------------------------------------------------------

export const SNACK_FILE_V6 = `import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record Snack(
        @Min(value = 1, message = "snack_id must be 1 or more") int snack_id,
        @NotBlank(message = "name must not be blank") @Size(max = 50, message = "name must be at most 50 characters") String name,
        @Min(value = 1, message = "price must be from 1 to 1000") @Max(value = 1000, message = "price must be from 1 to 1000") int price) {
}`;

export const SNACK_FILE_OLD = "public record Snack(int snack_id, String name, int price) {\n}";

/** The nested record in SnackController that updateSnack reads, as it is before and after the rules. */
export const SNACK_CHANGE_OLD = `    record SnackChange(String name, int price) {
    }`;
export const SNACK_CHANGE_V7 = `    record SnackChange(
            @NotBlank(message = "name must not be blank") @Size(max = 50, message = "name must be at most 50 characters") String name,
            @Min(value = 1, message = "price must be from 1 to 1000") @Max(value = 1000, message = "price must be from 1 to 1000") int price) {
    }`;

export const ORDER_REQUEST_OLD = "public record OrderRequest(int snack_id, int qty) {\n}";
export const ORDER_REQUEST_FILE_V8 = `import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record OrderRequest(
        int snack_id,
        @Min(value = 1, message = "qty must be from 1 to 20") @Max(value = 20, message = "qty must be from 1 to 20") int qty) {
}`;
export const PLACE_SIG_NEW_LINE = "public Order placeOrder(@Valid @RequestBody OrderRequest request) {";
export const UPDATE_ORDER_SIG_NEW_LINE = "public Order updateOrder(@PathVariable int id, @Valid @RequestBody OrderChange change) {";
export const SPECIAL_SIG_NEW_LINE = "public Special updateSpecial(@Valid @RequestBody SpecialChange change) {";
export const ORDER_CHANGE_OLD = `    record OrderChange(int qty) {
    }`;
export const ORDER_CHANGE_V8 = `    record OrderChange(
            @Min(value = 1, message = "qty must be from 1 to 20") @Max(value = 20, message = "qty must be from 1 to 20") int qty) {
    }`;
export const SPECIAL_CHANGE_OLD = `    record SpecialChange(int special_price) {
    }`;
export const SPECIAL_CHANGE_V8 = `    record SpecialChange(
            @Min(value = 1, message = "special_price must be from 1 to 1000") @Max(value = 1000, message = "special_price must be from 1 to 1000") int special_price) {
    }`;

// ---- the hand-written checks the lessons delete ------------------------------------

/** addSnack's four checks, as they stand in Week 10's final controller (8 spaces in). */
export const ADD_SNACK_CHECKS = `        if (snack.snack_id() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "snack_id must be 1 or more");
        }
        if (snack.name() == null || snack.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name must not be blank");
        }
        if (snack.name().length() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name must be at most 50 characters");
        }
        if (snack.price() < 1 || snack.price() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "price must be from 1 to 1000");
        }
`;
export const ADD_SNACK_CHECKS_COMMENTED = ADD_SNACK_CHECKS.split("\n")
  .map((l) => (l.trim() === "" ? l : `        // ${l.slice(8)}`))
  .join("\n");

export const UPDATE_SNACK_CHECKS = `        if (change.name() == null || change.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name must not be blank");
        }
        if (change.name().length() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "name must be at most 50 characters");
        }
        if (change.price() < 1 || change.price() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "price must be from 1 to 1000");
        }
`;
const QTY_CHECK = (v: string) => `        if (${v}.qty() < 1 || ${v}.qty() > 20) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "qty must be from 1 to 20");
        }
`;
export const PLACE_ORDER_CHECK = QTY_CHECK("request");
export const UPDATE_ORDER_CHECK = QTY_CHECK("change");
export const SPECIAL_CHECK = `        if (change.special_price() < 1 || change.special_price() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "special_price must be from 1 to 1000");
        }
`;
export const SORT_BRANCH_OLD = `            if (sort.equals("price")) {
                return snacks.listAvailableByPrice();
            } else if (sort.equals("name")) {
                return snacks.listAvailableByName();
            }
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sort must be price or name");
`;
export const SORT_BRANCH_V8 = `            if (sort.equals("price")) {
                return snacks.listAvailableByPrice();
            }
            return snacks.listAvailableByName();
`;
export const SORT_PARAM_OLD = "@RequestParam(required = false) String sort) {";
export const SORT_PARAM_V8 = `@RequestParam(required = false)
            @Pattern(regexp = "price|name", message = "sort must be price or name") String sort) {`;

// ---- the controller, stage by stage ---------------------------------------------------

const IMPORT_ANCHOR = "import org.springframework.dao.DataIntegrityViolationException;";
const addImports = (code: string, ...lines: string[]) =>
  replaceExactly(code, IMPORT_ANCHOR, `${lines.join("\n")}\n${IMPORT_ANCHOR}`);
const VALID_IMPORT = "import jakarta.validation.Valid;";
const RULE_IMPORTS = [
  "import jakarta.validation.constraints.Max;",
  "import jakarta.validation.constraints.Min;",
  "import jakarta.validation.constraints.NotBlank;",
  "import jakarta.validation.constraints.Size;",
];

const ADD_SIG_OLD = "public Snack addSnack(@RequestBody Snack snack) {";
const ADD_SIG_NEW = "public Snack addSnack(@Valid @RequestBody Snack snack) {";
export const ADD_SIG_NEW_LINE = ADD_SIG_NEW;
export const UPDATE_SIG_NEW_LINE = "public Snack updateSnack(@PathVariable int id, @Valid @RequestBody SnackChange change) {";
const UPDATE_SIG_OLD = "public Snack updateSnack(@PathVariable int id, @RequestBody SnackChange change) {";
const UPDATE_SIG_NEW = "public Snack updateSnack(@PathVariable int id, @Valid @RequestBody SnackChange change) {";
const PLACE_SIG_OLD = "public Order placeOrder(@RequestBody OrderRequest request) {";
const PLACE_SIG_NEW = "public Order placeOrder(@Valid @RequestBody OrderRequest request) {";
const UPDATE_ORDER_SIG_OLD = "public Order updateOrder(@PathVariable int id, @RequestBody OrderChange change) {";
const UPDATE_ORDER_SIG_NEW = "public Order updateOrder(@PathVariable int id, @Valid @RequestBody OrderChange change) {";
const SPECIAL_SIG_OLD = "public Special updateSpecial(@RequestBody SpecialChange change) {";
const SPECIAL_SIG_NEW = "public Special updateSpecial(@Valid @RequestBody SpecialChange change) {";

/** V6A: the rules are on the record; addSnack's own checks are commented out; no @Valid. */
export const CONTROLLER_V6A = replaceExactly(CONTROLLER_D5, ADD_SNACK_CHECKS, ADD_SNACK_CHECKS_COMMENTED);
/** V6: + @Valid. */
export const CONTROLLER_V6 = replaceExactly(addImports(CONTROLLER_V6A, VALID_IMPORT), ADD_SIG_OLD, ADD_SIG_NEW);

/** V7C: updateSnack's record has rules, its hand-written checks are gone, and there is no @Valid. */
export const CONTROLLER_V7C = replaceExactly(
  replaceExactly(addImports(CONTROLLER_V6, ...RULE_IMPORTS), UPDATE_SNACK_CHECKS, ""),
  SNACK_CHANGE_OLD,
  SNACK_CHANGE_V7,
);
/** V7: + @Valid, and addSnack's commented-out checks deleted. */
export const CONTROLLER_V7 = replaceExactly(replaceExactly(CONTROLLER_V7C, UPDATE_SIG_OLD, UPDATE_SIG_NEW), ADD_SNACK_CHECKS_COMMENTED, "");

/** V8A: the order, order-change and special records have rules, their checks are deleted, and there is no @Valid. */
export const CONTROLLER_V8A = [
  (c: string) => replaceExactly(c, PLACE_ORDER_CHECK, ""),
  (c: string) => replaceExactly(c, UPDATE_ORDER_CHECK, ""),
  (c: string) => replaceExactly(c, SPECIAL_CHECK, ""),
  (c: string) => replaceExactly(c, ORDER_CHANGE_OLD, ORDER_CHANGE_V8),
  (c: string) => replaceExactly(c, SPECIAL_CHANGE_OLD, SPECIAL_CHANGE_V8),
].reduce((code, step) => step(code), CONTROLLER_V7);
/** V8B: + @Valid on the three methods. */
export const CONTROLLER_V8B = [
  (c: string) => replaceExactly(c, PLACE_SIG_OLD, PLACE_SIG_NEW),
  (c: string) => replaceExactly(c, UPDATE_ORDER_SIG_OLD, UPDATE_ORDER_SIG_NEW),
  (c: string) => replaceExactly(c, SPECIAL_SIG_OLD, SPECIAL_SIG_NEW),
].reduce((code, step) => step(code), CONTROLLER_V8A);
/** V8C: sort is checked by @Pattern on the parameter (Spring answers 400 with its own sentence, which the advice doesn't handle yet). */
export const CONTROLLER_V8C = [
  (c: string) => replaceExactly(c, SORT_BRANCH_OLD, SORT_BRANCH_V8),
  (c: string) => replaceExactly(c, SORT_PARAM_OLD, SORT_PARAM_V8),
  (c: string) => insertAfter(c, "import jakarta.validation.constraints.NotBlank;", "import jakarta.validation.constraints.Pattern;"),
].reduce((code, step) => step(code), CONTROLLER_V8B);
/** V8 and V9: the controller doesn't change again after V8C; the advice does. */
export const CONTROLLER_V8 = CONTROLLER_V8C;
export const CONTROLLER_V9 = CONTROLLER_V8C;

/** The same controller with @Validated on the class (the video says to; on Spring Boot 4.1.1 it makes a bad sort a 500). */
export const CONTROLLER_V8_VALIDATED = replaceExactly(
  replaceExactly(CONTROLLER_V8C, "@RestController\npublic class SnackController", "@RestController\n@Validated\npublic class SnackController"),
  "import org.springframework.web.bind.annotation.DeleteMapping;",
  "import org.springframework.validation.annotation.Validated;\nimport org.springframework.web.bind.annotation.DeleteMapping;",
);

// ---- the advice, version by version --------------------------------------------------

/** V7A: the first version. It answers the sentence as plain text, which is not what a page reads. */
export const ADVICE_V7A = `import org.springframework.http.HttpStatus;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiErrors {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalid(MethodArgumentNotValidException e) {
        return e.getBindingResult().getFieldErrors().get(0).getDefaultMessage();
    }
}`;

const ADVICE_IMPORTS_B = `import java.time.Instant;
import java.time.temporal.ChronoUnit;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;`;

const ADVICE_REPLY = `    record ApiError(String timestamp, int status, String error, String message, String path) {
    }

    private ResponseEntity<ApiError> reply(HttpStatus status, String message, HttpServletRequest request) {
        ApiError body = new ApiError(
            Instant.now().truncatedTo(ChronoUnit.MILLIS).toString(),
            status.value(),
            status.getReasonPhrase(),
            message,
            request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }`;

/** V7B: the body has the five keys Spring's own error answers have. */
export const ADVICE_V7B = `${ADVICE_IMPORTS_B}

@RestControllerAdvice
public class ApiErrors {

${ADVICE_REPLY}

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> invalid(MethodArgumentNotValidException e, HttpServletRequest request) {
        String message = e.getBindingResult().getFieldErrors().get(0).getDefaultMessage();
        return reply(HttpStatus.BAD_REQUEST, message, request);
    }
}`;

export const ADVICE_METHOD_PARAMETER = `    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ApiError> invalidParameter(HandlerMethodValidationException e, HttpServletRequest request) {
        String message = e.getAllErrors().get(0).getDefaultMessage();
        return reply(HttpStatus.BAD_REQUEST, message, request);
    }`;

export const ADVICE_REFUSED = `    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiError> refused(ResponseStatusException e, HttpServletRequest request) {
        HttpStatus status = HttpStatus.valueOf(e.getStatusCode().value());
        return reply(status, e.getReason(), request);
    }`;

const METHOD_IMPORT = "import org.springframework.web.method.annotation.HandlerMethodValidationException;";
const RSE_IMPORT = "import org.springframework.web.server.ResponseStatusException;";

/** V8D: + the advice handles a bad parameter (sort). */
export const ADVICE_V8D = replaceExactly(
  replaceExactly(ADVICE_V7B, "import org.springframework.web.bind.annotation.RestControllerAdvice;", `import org.springframework.web.bind.annotation.RestControllerAdvice;\n${METHOD_IMPORT}`),
  "        return reply(HttpStatus.BAD_REQUEST, message, request);\n    }\n}",
  `        return reply(HttpStatus.BAD_REQUEST, message, request);\n    }\n\n${ADVICE_METHOD_PARAMETER}\n}`,
);

/** V8: + the advice handles ResponseStatusException (404 and 409): every error body is built in this one class. */
export const ADVICE_V8 = replaceExactly(
  replaceExactly(ADVICE_V8D, METHOD_IMPORT, `${METHOD_IMPORT}\n${RSE_IMPORT}`),
  ADVICE_METHOD_PARAMETER,
  `${ADVICE_METHOD_PARAMETER}\n\n${ADVICE_REFUSED}`,
);

/** V9: every bad field is named, sorted, so the answer never depends on which one Spring listed first. */
export const ADVICE_SENTENCES = `    private String together(Stream<String> sentences) {
        return sentences.sorted().collect(Collectors.joining("; "));
    }`;
export const ADVICE_V9 = [
  (c: string) => replaceExactly(c, "import java.time.temporal.ChronoUnit;\n", "import java.time.temporal.ChronoUnit;\nimport java.util.stream.Collectors;\nimport java.util.stream.Stream;\n"),
  (c: string) => replaceExactly(c, "import org.springframework.web.bind.MethodArgumentNotValidException;", "import org.springframework.context.MessageSourceResolvable;\nimport org.springframework.validation.FieldError;\nimport org.springframework.web.bind.MethodArgumentNotValidException;"),
  (c: string) => replaceExactly(c, "        return ResponseEntity.status(status).body(body);\n    }", `        return ResponseEntity.status(status).body(body);\n    }\n\n${ADVICE_SENTENCES}`),
  (c: string) => replaceExactly(c, "        String message = e.getBindingResult().getFieldErrors().get(0).getDefaultMessage();", "        String message = together(e.getBindingResult().getFieldErrors().stream().map(FieldError::getDefaultMessage));"),
  (c: string) => replaceExactly(c, "        String message = e.getAllErrors().get(0).getDefaultMessage();", "        String message = together(e.getAllErrors().stream().map(MessageSourceResolvable::getDefaultMessage));"),
].reduce((code, step) => step(code), ADVICE_V8);

// ---- SQL the labs run ----------------------------------------------------------------

export const SQL_COUNT_SNACKS = "SELECT COUNT(*) FROM snacks;";

export { CONTROLLER_D5, indent };

// ---- Lesson 9, Part 2: the pages stop repeating the app's rules -------------------------------------

import {
  ADD_SNACK_HTML_D2,
  EDIT_SNACK_HTML_D2,
  STAFF_HTML_D4,
  SPECIAL_HTML_D2,
  ORDER_JS_API,
  ORDERS_JS_D2B,
} from "./snippets";

const INPUT = {
  addId: ['<input type="number" id="snack-id" min="1" required>', '<input type="number" id="snack-id">'],
  addName: ['<input type="text" id="snack-name" required>', '<input type="text" id="snack-name">'],
  addPrice: ['<input type="number" id="snack-price" min="1" max="1000" required>', '<input type="number" id="snack-price">'],
  staffId: ['<input type="number" id="new-id" min="1" required>', '<input type="number" id="new-id">'],
  staffName: ['<input type="text" id="new-name" required>', '<input type="text" id="new-name">'],
  staffPrice: ['<input type="number" id="new-price" min="1" max="1000" required>', '<input type="number" id="new-price">'],
  order: ['<input type="number" id="qty" name="qty" min="1" max="20" value="1" required>', '<input type="number" id="qty" name="qty" value="1">'],
  special: ['<input type="number" id="special-price" min="1" max="1000" required>', '<input type="number" id="special-price">'],
} as const;
export { INPUT as PAGE_INPUTS };

/** Each page's input lines before and after, for the lab's "change these lines" blocks. */
export const ADD_PAGE_LINES_OLD = [INPUT.addId[0], INPUT.addName[0], INPUT.addPrice[0]].join("\n    ");
export const ADD_PAGE_LINES_NEW = [INPUT.addId[1], INPUT.addName[1], INPUT.addPrice[1]].join("\n    ");
export const STAFF_PAGE_LINES_OLD = [INPUT.staffId[0], INPUT.staffName[0], INPUT.staffPrice[0]].join("\n    ");
export const STAFF_PAGE_LINES_NEW = [INPUT.staffId[1], INPUT.staffName[1], INPUT.staffPrice[1]].join("\n    ");
export const EDIT_PAGE_LINES_OLD = [INPUT.addName[0], INPUT.addPrice[0]].join("\n    ");
export const EDIT_PAGE_LINES_NEW = [INPUT.addName[1], INPUT.addPrice[1]].join("\n    ");

export const ADD_SNACK_HTML_V9 = [INPUT.addId, INPUT.addName, INPUT.addPrice].reduce((c, [a, b]) => replaceExactly(c, a, b), ADD_SNACK_HTML_D2);
export const EDIT_SNACK_HTML_V9 = [INPUT.addName, INPUT.addPrice].reduce((c, [a, b]) => replaceExactly(c, a, b), EDIT_SNACK_HTML_D2);
export const STAFF_HTML_V9 = [INPUT.staffId, INPUT.staffName, INPUT.staffPrice].reduce((c, [a, b]) => replaceExactly(c, a, b), STAFF_HTML_D4);
export const SPECIAL_HTML_V9 = replaceExactly(SPECIAL_HTML_D2, INPUT.special[0], INPUT.special[1]);

export const ORDER_PLUS_OLD = `  if (Number(qty.value) < 20) {
    qty.value = Number(qty.value) + 1;
  }`;
export const ORDER_PLUS_NEW = "  qty.value = Number(qty.value) + 1;";
export const ORDER_MINUS_OLD = `  if (Number(qty.value) > 1) {
    qty.value = Number(qty.value) - 1;
  }`;
export const ORDER_MINUS_NEW = "  qty.value = Number(qty.value) - 1;";
export const ORDER_JS_V9 = replaceExactly(replaceExactly(ORDER_JS_API, ORDER_PLUS_OLD, ORDER_PLUS_NEW), ORDER_MINUS_OLD, ORDER_MINUS_NEW);

export const ORDERS_LIMITS_OLD = "    box.min = 1;\n    box.max = 20;\n";
export const ORDERS_JS_V9 = replaceExactly(ORDERS_JS_D2B, ORDERS_LIMITS_OLD, "");

// ---- Lesson 10: the gauntlet on a shop you have never seen -----------------------------------------

/** A scratch file for the lab: a bakery's loaf. Deleted again at the end of the gauntlet. */
export const PRACTICE_FILE = `import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PracticeController {

    record Loaf(
            @NotBlank(message = "kind must not be blank") String kind,
            @Min(value = 1, message = "slices must be from 1 to 12") @Max(value = 12, message = "slices must be from 1 to 12") int slices,
            @Size(max = 20, message = "note must be at most 20 characters") String note) {
    }

    @PostMapping("/api/practice/loaves")
    @ResponseStatus(HttpStatus.CREATED)
    public Loaf take(@Valid @RequestBody Loaf loaf) {
        return loaf;
    }
}`;

/** The six requests of the gauntlet, in order: the JSON each one sends. */
export const GAUNTLET_BODIES = [
  '{"kind":"rye","slices":8,"note":"toasted"}',
  '{"kind":"rye","slices":0,"note":"toasted"}',
  '{"kind":"  ","slices":12,"note":"x"}',
  '{"kind":"sourdough","slices":13,"note":"a very long note indeed, yes"}',
  '{"kind":"rye","slices":8}',
  '{"slices":8,"note":"plain"}',
];

/** The lines of orders.js around where the row box's limits were, as they read after Lesson 9 (the two limit lines are gone). */
export const ORDERS_BOX_AFTER = `    const box = document.createElement("input");
    box.type = "number";
    box.value = order.qty;`;
