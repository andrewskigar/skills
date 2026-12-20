# Comments and Documentation

> Comments exist to bridge the gap between what code *executes* and what a reader needs to *understand* to use or change it safely. The canonical literature agrees that comments must never repeat the code, must be kept accurate, and cannot rescue messy code — but diverges sharply on *how much* to comment. Martin (*Clean Code*, ch. 4) treats most comments as a failure to express intent in code and restricts good comments to narrow exceptions (legal, intent, warnings, public API docs). Ousterhout (*A Philosophy of Software Design*, ch. 12–13, 15) takes the opposite stance: code alone cannot represent abstractions, invariants, or design rationale, so thorough interface and high-level comments are essential to managing complexity. McConnell (*Code Complete* 2nd ed., ch. 32) occupies the pragmatic middle: make code as self-documenting as possible through naming and structure, then write comments that explain *why* and summarize *intent* at a higher level of abstraction than the code itself.

## Origin & definitions

- **Self-documenting code & effective comments — McConnell, *Code Complete* 2nd ed., ch. 32 "Self-Documenting Code".** Sections: 32.1 External Documentation; 32.2 Programming Style as Documentation; 32.3 To Comment or Not to Comment; 32.4 Keys to Effective Comments; 32.5 Commenting Techniques; 32.6 IEEE Standards. McConnell distinguishes six kinds of comments: repeat of the code (bad), explanation of the code (usually a sign the code is too complex), marker in the code (e.g. `TODO`), summary of the code (useful for readers scanning), description of the code's *intent* (explains *why*, at the problem level rather than the solution level — the most valuable kind), and information that cannot possibly be expressed by the code itself (copyrights, version/bug references, external specs). He also advocates the Pseudocode Programming Process (ch. 9), where design-level pseudocode becomes the comments before implementation.
- **Comments as a necessary evil — Martin, *Clean Code*, ch. 4 "Comments".** Opening thesis: the proper use of comments is to compensate for our failure to express ourselves in code; comments are not pure good, and when you feel the urge to write one, first try to refactor the code so it expresses itself. Martin catalogues *Good Comments* (Legal Comments, Informative Comments, Explanation of Intent, Clarification, Warning of Consequences, TODO Comments, Amplification, Javadocs in Public APIs) and *Bad Comments* (Mumbling, Redundant Comments, Misleading Comments, Mandated Comments, Journal Comments, Noise Comments, Scary Noise, Don't Use a Comment When You Can Use a Function or a Variable, Position Markers, Closing Brace Comments, Attributions and Bylines, Commented-Out Code, HTML Comments, Nonlocal Information, Too Much Information, Inobvious Connection, Function Headers, Javadocs in Nonpublic Code).
- **Comments as an essential abstraction tool — Ousterhout, *A Philosophy of Software Design* (APOSD) 2nd ed., ch. 12, 13, 15.**
  - Ch. 12 "Why Write Comments? The Four Excuses": refutes four common excuses — "good code is self-documenting" (false: code cannot convey high-level abstractions or precision details without forcing readers to read the whole implementation), "I don't have time", "comments get out of date", and "all the comments I have seen are worthless".
  - Ch. 13 "Comments Should Describe Things That Aren't Obvious from the Code": introduces the core rule — pick conventions, don't repeat the code, use *lower-level* comments to add precision (units, inclusive/exclusive bounds, nullability, ownership, invariants) and *higher-level* comments to enhance intuition (intent, overall structure, why an approach was chosen). Draws a strict separation between **interface comments** (what a caller needs to know to use a module/method without reading its body) and **implementation comments** (what/why inside a body, for maintainers). Warns against **implementation documentation contaminating interface** (red flag).
  - Ch. 15 "Write The Comments First": recommends writing interface comments before implementation as a design tool — if a class or method is hard to describe simply in a comment, the abstraction is probably flawed.
- **Comments as a code smell — Fowler, *Refactoring* 2nd ed., ch. 3 "Bad Smells in Code" (Comments).** Comments are not inherently bad, but frequently act as a "deodorant" masking bad code; when you feel the need to write a comment, first try to refactor so the comment becomes superfluous (Extract Function, Change Function Declaration, Introduce Assertion).

## Why it matters

- Reading code to reverse-engineer *why* it exists or *what* invariants it assumes is far slower and more error-prone than reading a concise interface or intent comment (APOSD ch. 12–13; Code Complete ch. 32.4).
- Interface documentation makes abstraction possible: if a caller must read a function's implementation to know its units, edge cases, thread-safety, or error conditions, the abstraction has failed (APOSD ch. 12–13).
- Stale, misleading, or commented-out code actively lies to readers and wastes debugging time (Clean Code ch. 4 "Misleading Comments", "Commented-Out Code").
- Noise and redundant comments train readers to ignore *all* comments, causing them to miss critical warnings (Code Complete ch. 32.4; Clean Code ch. 4 "Noise Comments").

## Heuristics / actionable rules

**What to comment**
1. **Describe what is not obvious from the code** (APOSD ch. 13). Never restate the syntax or mechanics of a line (`i++ // increment i`).
2. **Explain *why*, not *how***: capture business rules, non-obvious invariants, trade-offs, performance constraints, and links to external specs or bug IDs (Code Complete ch. 32.4; Clean Code ch. 4 "Explanation of Intent", "Warning of Consequences").
3. **Add precision with lower-level comments** when types cannot express it: units, inclusive vs. exclusive bounds, nullability, ownership/lifetime, concurrency/locking requirements, and state invariants on fields (APOSD ch. 13).
4. **Separate interface comments from implementation comments.** An interface comment describes *what* the caller can rely on (contract, inputs, outputs, side effects, exceptions) without exposing internal implementation choices. Implementation comments explain *why* non-obvious internal steps are written the way they are (APOSD ch. 13).
5. **Document public APIs; be selective on internal helpers.** Public modules, exported types, and library entry points need complete interface docs; trivial private helpers usually do not (Clean Code ch. 4 "Javadocs in Public APIs" vs "Javadocs in Nonpublic Code"; APOSD ch. 13 qualifies that even non-trivial internal modules benefit from interface comments).

**How to keep comments useful and fresh**
6. **Refactor before commenting a complex block.** If a comment is explaining *what* a tangled block does, extract a well-named function or variable instead (Clean Code ch. 4; Refactoring 2nd ed., ch. 3 "Comments").
7. **Use different words than the identifier name.** A comment that merely rearranges the words in a variable or function name (`// gets the user` on `getUser`) adds zero information (APOSD ch. 13).
8. **Keep comments near the code they describe**, and put cross-module design documentation in one central place (referenced by short pointers) rather than duplicating it across files (APOSD ch. 13 "Cross-module design decisions"; Clean Code ch. 4 "Nonlocal Information").
9. **Delete dead/commented-out code.** Version control preserves history; commented-out code rots and makes future readers afraid to delete it (Clean Code ch. 4 "Commented-Out Code").
10. **Avoid version-control noise in comments**: no change logs, author bylines, or closing-brace markers (`} // end if`) (Clean Code ch. 4 "Journal Comments", "Attributions and Bylines", "Closing Brace Comments").
11. **Write interface comments early** as a design check: a convoluted comment signals a leaky or muddled abstraction (APOSD ch. 15).
12. **Update comments in the same change as code**; treat a stale comment as a bug (Code Complete ch. 32.4; APOSD ch. 16).

## Smells & violations

- **Comments (Deodorant)** (Refactoring 2nd ed., ch. 3): comments explaining a long or cryptic block that should be extracted into a named function or clarified via Rename/Introduce Assertion.
- **Redundant / Noise comments**: `// constructor`, `// returns the name`, `// increment counter` (Clean Code ch. 4; APOSD ch. 13 "Comment Repeats Code" red flag).
- **Implementation documentation contaminating interface**: public docstrings explaining internal data structures or algorithms callers should not depend on (APOSD ch. 13 red flag).
- **Misleading / stale comments**: comments describing behaviour that was changed long ago.
- **Commented-out code**: blocks of disabled code left in source files.
- **Mandated boilerplate**: auto-generated docblocks listing `@param` / `@return` with empty or tautological descriptions just to satisfy a linter (Clean Code ch. 4 "Mandated Comments").
- **Position banners and closing-brace comments**: `// ======= HELPERS =======`, `} // end for` (Clean Code ch. 4; usually a symptom of a Long Function or Large Class).
- **Unactionable `TODO`s**: vague `// TODO: fix this later` with no issue reference or context.

## Trade-offs, limits & counter-arguments

- **The Martin vs. Ousterhout debate (critique).** In their 2024–2025 public discussion (`github.com/johnousterhout/aposd-vs-clean-code`), comments are a central point of disagreement. Martin argues that comments are fragile because compilers cannot check them, so pushing intent into names, types, and small functions is safer. Ousterhout counters that even perfectly named code cannot convey interface contracts, invariants, or high-level rationale without forcing callers to read implementations, and that the cure for stale comments is discipline (keeping comments close to code and reviewing them), not eliminating comments.
- **Strong static types reduce — but do not eliminate — comment needs.** Expressive type systems (Rust, TypeScript, Go) can encode nullability, units (newtypes), and error cases directly in signatures, replacing many of Ousterhout's "precision" comments. Types still cannot express *why* a business rule exists, complexity bounds, thread-safety protocols not enforced by the type system, or external system quirks *(author's synthesis)*.
- **Over-commenting slows maintenance.** Every comment is text that must be read and kept synchronized with code; low-value comments create maintenance drag and visual clutter (Code Complete ch. 32.4; Clean Code ch. 4).
- **Comments vs. tests as documentation.** Executable tests document concrete examples and stay verified by CI, whereas prose comments document general invariants and *why* decisions were made; the two complement rather than replace each other *(author's synthesis)*.

## Example

```ts
// Bad: repeats the code, leaves commented-out code, hides the actual "why"
// Checks if user can retry
function canRetry(attempts: number, elapsedMs: number): boolean {
  // if (attempts > 5) return false;
  // Check if attempts is less than 3 and elapsed is >= 5000
  return attempts < 3 && elapsedMs >= 5000;
}

// Good: code states the "what" via named constants; comment explains the "why" and contract
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_COOLDOWN_MS = 5_000;

/**
 * Returns true if another attempt is permitted under the payment gateway's
 * rate-limit policy. Callers must pass elapsedMs measured since the *end*
 * of the previous attempt (inclusive).
 */
function canRetryPayment(attemptsSoFar: number, elapsedMs: number): boolean {
  // Gateway bans the API key for 15 minutes after 3 rapid failures (see RFC-412).
  return attemptsSoFar < MAX_RETRY_ATTEMPTS && elapsedMs >= RETRY_COOLDOWN_MS;
}
```

## Language notes

- **Go**: Every exported symbol should have a doc comment starting with the symbol's exact name (e.g., `// Compile parses a regular expression...`), forming complete sentences readable by `go doc` (Effective Go, "Commentary"; Go Doc Comments). Package comments appear above the `package` clause.
- **Python**: PEP 257 defines docstring conventions: triple-quoted strings as the first statement of a module, class, or function; one-line docstrings for obvious cases, multi-line with a summary line, blank line, and detail for non-trivial ones. PEP 8 notes that comments should be complete sentences and kept up to date with code changes (PEP 8 "Comments"; PEP 257).
- **Rust**: `///` doc comments document items (and `//!` inner doc comments document the enclosing module/crate) using Markdown, rendered by `rustdoc`. Rust API Guidelines recommend documenting `# Errors`, `# Panics`, and `# Safety` (for `unsafe` functions) sections, and including runnable doc-test examples that `cargo test` verifies automatically (Rust API Guidelines C-LINK, C-FAILURE, C-EXAMPLE).
- **PHP**: PHPDoc (`/** ... */`) is the standard format for documenting APIs and supplementing types (generics, array shapes) for static analyzers; avoid repeating information already enforced by PHP 8+ native type declarations unless adding semantic detail *(convention; php.net documents doc comments as reflection-accessible)*.
- **JavaScript/TypeScript**: JSDoc / TSDoc (`/** ... */`) is the standard for public API documentation and editor hover docs. In TypeScript, avoid duplicating parameter and return types in JSDoc tags (`@param {string}`) since TypeScript's type annotations are authoritative *(convention)*.

## Related topics

- [naming.md](naming.md) — good names reduce the need for explanatory comments
- [functions-and-methods.md](functions-and-methods.md) — extracting a function instead of commenting a block
- [code-smells-and-refactoring.md](code-smells-and-refactoring.md) — Comments as a code smell
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — interface comments vs implementation leakage

## Skill seeds

### Candidate rules
- Do not write comments that restate what the code does or repeat the words of an identifier.
- Before writing a comment to explain a complex block of code, refactor the block (extract a named function or variable) if doing so eliminates the need for the comment.
- Write comments to capture what cannot be expressed in code or types: *why* a decision was made, non-obvious invariants, edge-case warnings, units/bounds, and external spec or bug references.
- Keep interface documentation focused on the caller's contract (inputs, outputs, preconditions, error conditions, side effects); do not leak internal implementation details into public docs.
- Never leave commented-out code, change logs, author bylines, or closing-brace comments in committed files.
- Whenever you modify code, update or delete any adjacent comments that are affected in the same edit.
- Document every public/exported module, type, and function following the language's official doc-comment convention (Go doc comments, PEP 257, Rustdoc, JSDoc/TSDoc, PHPDoc).
- If adding a `TODO` comment, state the concrete missing condition or link a tracking issue.

### Review checklist
- Does every new comment add information that is not obvious from the code and types?
- Are any comments merely restating the code or repeating the function/variable name?
- Do public/exported APIs document their contract (units, bounds, nullability, errors, side effects) without exposing internal implementation?
- Were any existing comments left stale by the code changes?
- Is there any commented-out code, noise comment, or mandated empty docblock?
- Could any explanatory comment be eliminated by a clearer name or a small extracted helper?

### Conflicts / tensions
- Minimizing comments (Clean Code ch. 4) vs. thorough interface and high-level commenting (APOSD ch. 12–13) — resolve by avoiding *what/how* noise comments while consistently writing *interface* and *why* comments.
- Strong typing vs. precision comments — prefer encoding constraints in types first, and use comments for invariants the type system cannot enforce.
- Extracting small functions to replace comments ([functions-and-methods.md](functions-and-methods.md)) vs. avoiding shallow/conjoined helpers (APOSD ch. 9).

## References

- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004. Ch. 9 "The Pseudocode Programming Process"; ch. 32 "Self-Documenting Code".
- Martin, R. C. *Clean Code: A Handbook of Agile Software Craftsmanship*. Prentice Hall, 2008. Ch. 4 "Comments".
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 12 "Why Write Comments? The Four Excuses"; ch. 13 "Comments Should Describe Things That Aren't Obvious from the Code"; ch. 15 "Write The Comments First"; ch. 16 "Modifying Existing Code".
- Ousterhout, J., Martin, R. C. "A Philosophy of Software Design vs Clean Code" (discussion). https://github.com/johnousterhout/aposd-vs-clean-code
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 3 "Bad Smells in Code" (Comments).
- The Go Authors. "Effective Go – Commentary." https://go.dev/doc/effective_go#commentary ; "Go Doc Comments." https://go.dev/doc/comment
- van Rossum, G., Warsaw, B., Coghlan, N. "PEP 8 – Style Guide for Python Code." https://peps.python.org/pep-0008/
- Goodger, D., van Rossum, G. "PEP 257 – Docstring Conventions." https://peps.python.org/pep-0257/
- Rust Project. "Rust API Guidelines – Documentation." https://rust-lang.github.io/api-guidelines/documentation.html
