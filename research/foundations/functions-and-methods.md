# Functions and Methods

> Functions (routines, methods) are the smallest unit of named abstraction. The canonical guidance agrees that a function should have a single, nameable purpose (high cohesion), operate at a consistent level of abstraction, take few and well-ordered arguments, and make its side effects obvious — ideally by separating commands that change state from queries that return values (Meyer's Command-Query Separation). The sources disagree sharply on *size*: Martin (*Clean Code*, ch. 3) argues functions should be very small; McConnell (*Code Complete*, ch. 7) reports that research does not support hard length limits and that routines up to a few hundred lines are not inherently error-prone; Ousterhout (*A Philosophy of Software Design*, ch. 9) argues that depth, not length, is what matters, and that over-splitting creates shallow, "conjoined" methods.

## Origin & definitions

- **Routine as abstraction — McConnell, *Code Complete* 2nd ed., ch. 7 "High-Quality Routines".** Sections: 7.1 Valid Reasons to Create a Routine (reduce complexity, introduce an intermediate understandable abstraction, avoid duplicate code, support subclassing, hide sequences, hide pointer operations, improve portability, simplify complicated boolean tests, improve performance); 7.2 Design at the Routine Level (cohesion — functional cohesion is the ideal; sequential, communicational, temporal acceptable; procedural, logical, coincidental to be avoided — vocabulary from Stevens, Myers & Constantine 1974); 7.3 Good Routine Names; 7.4 How Long Can a Routine Be?; 7.5 How to Use Routine Parameters; 7.6 Special Considerations in the Use of Functions; 7.7 Macro Routines and Inline Routines.
- **Small functions — Martin, *Clean Code*, ch. 3 "Functions".** Section headings: Small!; Do One Thing; One Level of Abstraction per Function (including "Reading Code from Top to Bottom: The Stepdown Rule"); Switch Statements; Use Descriptive Names; Function Arguments (Common Monadic Forms, Flag Arguments, Dyadic Functions, Triads, Argument Objects, Argument Lists, Verbs and Keywords); Have No Side Effects (Output Arguments); Command Query Separation; Prefer Exceptions to Returning Error Codes (Extract Try/Catch Blocks; Error Handling Is One Thing); Don't Repeat Yourself; Structured Programming. Martin's headline rules: functions should be small, and then smaller; they should "do one thing", do it well, and do it only; the ideal argument count is zero, then one, then two; three should be avoided and more requires very special justification; flag (boolean) arguments loudly announce that the function does more than one thing.
- **Command-Query Separation (CQS) — Meyer, *Object-Oriented Software Construction* 2nd ed., ch. 23 "Principles of class design", §23.1 "Side effects in functions".** Features are divided into *commands* (procedures that may change object state and return no result) and *queries* (functions that return information and produce no abstract side effect). Meyer allows "concrete" side effects that do not change the abstract state (e.g. caching). Fowler summarises it and notes legitimate exceptions such as a stack's `pop` (martinfowler.com bliki "CommandQuerySeparation", 2005). The refactoring **Separate Query from Modifier** applies it (*Refactoring* 2nd ed., ch. 11).
- **Depth over length — Ousterhout, *APOSD* 2nd ed.** Ch. 4 "Modules Should Be Deep": a module (including a method) is valuable when it offers a simple interface over substantial functionality; *shallow* modules whose interface is nearly as complex as their implementation add cost without benefit. Ch. 9 "Better Together or Better Apart?" includes discussion of splitting and joining methods and a sidebar, "A different opinion: Clean Code" (2nd ed., §9.8), criticising length as the primary criterion for decomposition. Red flag: **Conjoined Methods** — two methods that cannot be understood independently. Ch. 7 "Different Layer, Different Abstraction" introduces the **pass-through method** red flag.

## Why it matters

- A well-named function replaces a block of code with an abstraction the reader can trust without reading its body (Code Complete ch. 7.1; Clean Code ch. 3).
- Cohesive functions localize change and reduce the chance that a fix to one purpose breaks another (Code Complete ch. 7.2; Stevens, Myers & Constantine 1974).
- Hidden side effects are a leading cause of surprising behaviour (temporal coupling, order dependence) (Clean Code ch. 3 "Have No Side Effects").
- CQS makes queries freely callable, reorderable and safe in assertions; this is foundational for Design by Contract, where assertions must not change state (OOSC2 ch. 23, ch. 11).
- Long argument lists are hard to call correctly and suggest missing abstractions (Refactoring 2nd ed., ch. 3 "Long Parameter List"; Code Complete ch. 7.5).

## Heuristics / actionable rules

**Purpose & cohesion**
1. Give each function one purpose you can state in a short name without "and"/"or" (Code Complete ch. 7.2–7.3; Clean Code ch. 3 "Do One Thing").
2. A practical test for "one thing": you cannot meaningfully extract another function from it whose name is not merely a restatement of its implementation (Clean Code ch. 3).
3. Keep one level of abstraction per function: don't mix high-level policy (`applyDiscounts`) with low-level details (string slicing, byte buffers) in the same body (Clean Code ch. 3 "One Level of Abstraction per Function").
4. Order functions so that callers precede callees and the file reads top-down (Clean Code ch. 3 "Stepdown Rule"; ch. 5 "Vertical Ordering").
5. Create a routine for any valid reason in Code Complete ch. 7.1, notably to name an intermediate concept or a complicated boolean test — even a one- or two-line routine can be justified (ch. 7.1 "Operations That Seem Too Simple to Put Into Routines").

**Size**
6. Treat length as a smell, not a rule: long functions warrant inspection (Refactoring 2nd ed., ch. 3 "Long Function"), but split only when the parts form independent, nameable abstractions (APOSD ch. 9).
7. McConnell's guidance: allow a routine to grow organically to roughly 100–200 lines when its logic requires it; beyond about 200 lines readability problems become likely (Code Complete ch. 7.4, summarising studies).
8. Fowler's heuristic: whenever you feel the need to comment a block of code, consider extracting it into a function named after the intent (Refactoring 2nd ed., ch. 3 "Long Function").

**Arguments**
9. Minimize parameters; McConnell suggests limiting to about seven (citing working-memory research) (Code Complete ch. 7.5); Martin aims for zero to two (Clean Code ch. 3).
10. Replace boolean flag arguments with separate functions or an enum/options type (Clean Code ch. 3 "Flag Arguments"; Refactoring 2nd ed., ch. 11 "Remove Flag Argument").
11. Group arguments that always travel together into a parameter object (Refactoring 2nd ed., ch. 6 "Introduce Parameter Object"; Clean Code ch. 3 "Argument Objects").
12. Order parameters consistently: input, modify, output (Code Complete ch. 7.5); keep the same order across similar routines.
13. Don't use parameters as working variables; don't leave parameters unused (Code Complete ch. 7.5).
14. Avoid output arguments — return a value or mutate the receiver instead (Clean Code ch. 3 "Output Arguments").

**Side effects & CQS**
15. A function either changes observable state (command) or returns a value (query), not both (Meyer OOSC2 §23.1; Clean Code ch. 3 "Command Query Separation").
16. Names must reveal side effects; a function named `checkPassword` must not initialize a session (Clean Code ch. 3's own example).
17. Exceptions to CQS should be deliberate and conventional (`pop`, `iterator.next`, atomic test-and-set, `Map.put` returning old value), not accidental (Fowler bliki "CommandQuerySeparation") *(examples beyond `pop`: author's synthesis)*.

**Depth (Ousterhout)**
18. Prefer functions whose interface is much simpler than their implementation; avoid pass-through methods that just forward arguments to another method with the same signature (APOSD ch. 4, ch. 7).
19. Do not split a function if readers will have to flip between the pieces to understand either one (conjoined methods) (APOSD ch. 9).
20. Error handling is a separate concern; extracting the try/catch body can make the happy path readable (Clean Code ch. 3 "Extract Try/Catch Blocks").

## Smells & violations

- **Long Function**, **Long Parameter List**, **Duplicated Code** (Refactoring 2nd ed., ch. 3).
- Boolean parameters at call sites: `render(true, false)`.
- A function whose name includes `And`, `Or`, `Then`, `Also`, or vague verbs (`process`, `handle`, `do`, `manage`).
- Mixed abstraction levels: an orchestration function that also builds SQL strings or parses bytes.
- Query functions with writes: `getUser()` that creates the user if missing; `isValid()` that logs and mutates.
- Output parameters / reference arguments used to return results (outside idioms like Go's multiple returns).
- Pass-through methods and wrapper layers that add no abstraction (APOSD ch. 7).
- Over-fragmentation: chains of 2–3 line private methods each called exactly once, which must be read together to understand anything (APOSD ch. 9, "Conjoined Methods").
- Temporal coupling: callers must invoke `init()` before `run()` because of a hidden side effect (Clean Code ch. 3).

## Trade-offs, limits & counter-arguments

- **The small-functions debate (critique).** Ousterhout argues that Clean Code's push for very small functions, taken to extremes, increases the number of interfaces, produces shallow methods and spreads one idea across many places, increasing cognitive load; he favours methods that are *deep* and argues length by itself is rarely a good reason to split (APOSD 2nd ed., ch. 9, sidebar on Clean Code). Ousterhout and Martin debated this directly in 2024–2025 (github.com/johnousterhout/aposd-vs-clean-code), with method length as the first topic; Martin defends small functions as a way to name and separate abstractions, Ousterhout argues that his example decompositions are harder to read. Both agree that functions should be cohesive and well named.
- **Empirical evidence.** McConnell surveys studies (1980s) suggesting that routine size is not strongly correlated with defect rate up to ~200 lines, and that very small routines are not obviously better (Code Complete ch. 7.4). These studies are old and in procedural languages; treat as weak evidence *(author's synthesis)*.
- **Performance.** Casey Muratori ("Clean Code, Horrible Performance", 2023 — critique) argues that some Clean Code practices (polymorphism over switches, many tiny functions) carry significant runtime cost in hot paths. Relevant only where performance is measured to matter.
- **CQS vs concurrency.** In concurrent code, separate "check then act" calls create races; atomic operations that both mutate and return (compare-and-swap, `getOrCreate`) are often required *(author's synthesis; consistent with Fowler bliki noting legitimate exceptions)*.
- **Argument counts.** Zero-argument methods often rely on hidden instance state, which can be a form of side-effect coupling; explicit parameters can be clearer than state *(author's synthesis)*.

## Example

```ts
// Bad: mixed levels, flag argument, hidden side effect, query that mutates
function checkUser(name: string, pw: string, remember: boolean): boolean {
  const row = db.query(`SELECT * FROM users WHERE name='${name}'`);
  const ok = row && sha256(pw + row.salt) === row.hash;
  if (ok) {
    Session.initialize();            // hidden side effect
    if (remember) setCookie("r", name, 30 * 86400);
  }
  return ok;
}

// Good: query separated from commands, one level of abstraction each
function isPasswordCorrect(user: User, password: string): boolean {
  return hashPassword(password, user.salt) === user.passwordHash;
}

function logIn(user: User, options: { rememberMe: boolean }): Session {
  const session = Session.start(user);
  if (options.rememberMe) rememberUser(user);
  return session;
}
```

## Language notes

- **Go**: multiple return values (`value, err`) are idiomatic and replace output parameters; named result parameters can document results (Effective Go, "Multiple return values", "Named result parameters"). Functional options or config structs are idiomatic for many optional parameters (common Go idiom; not in Effective Go *(label: convention)*).
- **Python**: keyword-only arguments (`def f(a, *, verbose=False)`) make flags explicit at call sites (PEP 3102); avoid mutable default arguments, which are evaluated once (Python Tutorial §4.8.1 "Default Argument Values", "Important warning").
- **Rust**: methods taking `&self` are natural queries and `&mut self` commands — the borrow signature makes side effects visible in the type; prefer builder or struct arguments over many parameters (Rust API Guidelines C-BUILDER).
- **JavaScript/TypeScript**: destructured options objects (`f({ retries, timeoutMs })`) are the idiomatic parameter object and remove positional booleans; default parameters are evaluated at call time (MDN "Default parameters").
- **PHP**: named arguments (PHP 8.0+) reduce the problem of boolean/positional arguments at call sites (php.net, "Function arguments – Named Arguments"); strict types (`declare(strict_types=1)`) make parameter contracts enforceable.

## Related topics

- [naming.md](naming.md) — routine names
- [error-handling.md](error-handling.md) — exceptions vs return codes, try/catch extraction
- [code-smells-and-refactoring.md](code-smells-and-refactoring.md) — Long Function, Long Parameter List
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — deep modules, pass-throughs
- [dry-yagni-kiss.md](dry-yagni-kiss.md) — extracting functions to remove duplication
- [comments-and-documentation.md](comments-and-documentation.md) — extract-function vs comment

## Skill seeds

### Candidate rules
- Give every function a single purpose expressible in its name without "and"/"or".
- Keep each function at one level of abstraction; move low-level details into named helpers when they interrupt high-level logic.
- Do not add boolean flag parameters to public functions; split the function or use an enum/options object.
- When a function needs more than three positional parameters, introduce a parameter object or options type (language idiom permitting).
- A function that returns a value must not change observable state, unless it is a documented, conventional exception (pop, next, atomic get-or-create).
- Make side effects visible in the function name.
- Do not create pass-through functions that only forward the same arguments to another function.
- Split a long function only when the extracted piece is an independent, nameable abstraction that can be understood without reading the caller; otherwise leave it inline.
- Do not use output parameters to return results; return values (or tuples/structs/multiple returns).
- Order parameters consistently across related functions.

### Review checklist
- Can each new function's purpose be stated in one short sentence matching its name?
- Does any function mix orchestration with low-level detail?
- Are there boolean arguments at call sites whose meaning isn't obvious?
- Does any query (`get`, `is`, `has`, `find`, `compute`) mutate state, perform I/O unexpectedly, or create things?
- Are there parameters that are unused or reassigned as working variables?
- Did the change create methods that must be read together to be understood (conjoined) or that only pass through?
- Is any function long *and* doing several separable things (not just long)?

### Conflicts / tensions
- Small functions (Clean Code) vs deep methods (APOSD) — see Trade-offs.
- CQS vs atomicity in concurrent code.
- Extracting functions to remove duplication ([dry-yagni-kiss.md](dry-yagni-kiss.md)) vs wrong abstractions with flag parameters.
- Exceptions for error signalling ([error-handling.md](error-handling.md)) vs Go/Rust value-based errors.

## References

- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004. Ch. 7 "High-Quality Routines".
- Martin, R. C. *Clean Code*. Prentice Hall, 2008. Ch. 3 "Functions"; ch. 5 "Formatting".
- Meyer, B. *Object-Oriented Software Construction*, 2nd ed. Prentice Hall, 1997. Ch. 11 "Design by Contract"; ch. 23 "Principles of class design" (§23.1).
- Fowler, M. "CommandQuerySeparation." martinfowler.com bliki, 2005. https://martinfowler.com/bliki/CommandQuerySeparation.html
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018. Ch. 3; ch. 6 (Extract Function, Introduce Parameter Object); ch. 11 (Separate Query from Modifier, Remove Flag Argument).
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 4, 7, 9.
- Ousterhout, J., Martin, R. C. "A Philosophy of Software Design vs Clean Code" (discussion). https://github.com/johnousterhout/aposd-vs-clean-code
- Stevens, W. P., Myers, G. J., Constantine, L. L. "Structured Design." *IBM Systems Journal* 13(2):115–139, 1974. https://doi.org/10.1147/sj.132.0115
- Muratori, C. "Clean Code, Horrible Performance." Computer, Enhance!, 2023. https://www.computerenhance.com/p/clean-code-horrible-performance (critique)
- The Go Authors. "Effective Go." https://go.dev/doc/effective_go
- Python Software Foundation. "PEP 3102 – Keyword-Only Arguments." https://peps.python.org/pep-3102/ ; Python Tutorial §4.8. https://docs.python.org/3/tutorial/controlflow.html
- Rust Project. "Rust API Guidelines." https://rust-lang.github.io/api-guidelines/
- MDN. "Default parameters." https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters
- PHP Manual. "Function arguments." https://www.php.net/manual/en/functions.arguments.php
