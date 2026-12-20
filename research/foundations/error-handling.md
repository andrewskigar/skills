# Error Handling

> Error handling is one of the largest sources of accidental complexity in software: unhandled failures corrupt state silently, while over-defensive, scattered error checks obscure normal logic and multiply edge cases. Canonical guidance rests on four complementary pillars: (1) distinguish **programming bugs** (contract violations — fail fast via assertions/crashes) from **expected runtime errors** (bad input, I/O failure — handle explicitly) (Meyer, McConnell, Hunt & Thomas); (2) **define errors out of existence** where possible, and mask or aggregate the rest at abstraction boundaries (Ousterhout); (3) **validate at system boundaries** ("barricades") so inner code can rely on clean invariants (McConnell); and (4) **match the error mechanism to the language's idiom** — exceptions in Python/PHP/JS/Java vs. explicit error values (`error`, `Result`) in Go and Rust.

## Origin & definitions

- **Design by Contract (DbC) — Meyer, *Object-Oriented Software Construction* (OOSC) 2nd ed., ch. 11 "Design by Contract: Building Reliable Software" & ch. 12 "When the contract is broken: exception handling".** A routine's contract specifies *preconditions* (the caller's obligation), *postconditions* (the supplier's obligation), and *class invariants* (properties preserved by every public operation). Under DbC, a supplier should *not* defensively re-check its own preconditions — checking is the caller's responsibility (the "non-redundancy principle"). When an exception occurs, a routine has only two legitimate responses: *retry* (after restoring state and attempting another strategy) or *organized panic* (restore the object's invariant and propagate failure to the caller).
- **Defensive Programming & Barricades — McConnell, *Code Complete* 2nd ed., ch. 8 "Defensive Programming".** Sections: 8.1 Protecting Your Program from Invalid Inputs; 8.2 Assertions; 8.3 Error-Handling Techniques; 8.4 Exceptions; 8.5 Barricade Your Program to Contain the Damage Caused by Errors; 8.6 Debugging Aids; 8.7 Determining How Much Defensive Programming to Leave in Production Code; 8.8 Being Defensive About Defensive Programming. McConnell draws a key distinction: use **assertions** for conditions that should *never* occur (bugs in your own code) and **error-handling code** for conditions you *expect* to occur (bad external input, missing files, network failure). He introduces **barricades**: designate boundary modules that validate and sanitize untrusted input, allowing modules inside the barricade to assume clean data and use assertions. He also warns that *robustness* (keep going, e.g. games/consumer apps) and *correctness* (never return an inaccurate result, e.g. safety-critical/financial systems) pull error handling in opposite directions (ch. 8.3).
- **Fail Fast ("Dead Programs Tell No Lies") — Hunt & Thomas, *The Pragmatic Programmer* 20th anniv. ed. (2019), ch. 4 "Pragmatic Paranoia" (Topic 23 "Design by Contract", Topic 24 "Dead Programs Tell No Lies", Topic 25 "Assertive Programming").** Crash early rather than limping along with corrupted state: a dead program usually does far less damage than a crippled one. Use assertions to verify things that "can't happen", never put side-effecting logic inside assertions, and leave assertions enabled in production unless profiling proves they are a bottleneck.
- **Exceptions & Clean Error Flow — Martin, *Clean Code*, ch. 7 "Error Handling".** Sections: Use Exceptions Rather Than Return Codes; Write Your Try-Catch-Finally Statement First; Use Unchecked Exceptions; Provide Context with Exceptions; Define Exception Classes in Terms of a Caller's Needs; Define the Normal Flow (Special Case pattern, from Fowler *PoEAA*); Don't Return Null; Don't Pass Null. Also ch. 3 "Extract Try/Catch Blocks" (error handling is "one thing" — separate normal logic from `try/catch`).
- **Define Errors Out of Existence — Ousterhout, *A Philosophy of Software Design* (APOSD) 2nd ed., ch. 10 "Define Errors Out Of Existence".** Exception handling code is disproportionately complex and rarely tested. Ousterhout proposes four techniques to reduce exception-handling complexity: (1) **Define errors out of existence** — design semantics so the exceptional case becomes normal (e.g. Tcl's `unset` or Unix file deletion semantics, or `substring` clamping out-of-range indices rather than throwing); (2) **Mask exceptions** — handle and recover at a low level so higher levels never see them (e.g. TCP packet retransmission, NFS retry); (3) **Exception aggregation** — handle many specific exceptions in a single higher-level handler (e.g. a web server's top-level request handler); (4) **Just crash** — for truly unrecoverable errors (out of memory, corrupted internal invariants), abort cleanly rather than threading error paths through every layer. He warns against taking "define errors out of existence" too far: never swallow errors that callers genuinely need to know about.

## Why it matters

- Swallowing errors or returning sentinel values (`null`, `-1`, `false`) silently propagates corruption far from the root cause, turning trivial defects into painful debugging sessions (Pragmatic Programmer Topic 24; Clean Code ch. 7).
- Mixing error-handling plumbing with happy-path logic obscures intent and bloats every function (Clean Code ch. 3, ch. 7; APOSD ch. 10).
- Checked exceptions (e.g. Java's) can violate encapsulation by forcing every intermediate method signature to change when a low-level implementation throws a new exception (Clean Code ch. 7 "Use Unchecked Exceptions").
- Untested error paths are a prime source of production outages: fewer distinct error cases at interfaces means fewer untested branches (APOSD ch. 10).

## Heuristics / actionable rules

**Distinguish bugs from expected failures**
1. **Use assertions / panics for programmer errors** (violated preconditions, impossible states, broken invariants) and **explicit error handling for operational failures** (bad user input, I/O, timeouts, external APIs) (Code Complete ch. 8.2–8.3; Pragmatic Programmer Topics 24–25).
2. **Validate at the barricade, trust inside.** Parse and sanitize untrusted input at system boundaries (HTTP handlers, CLI parsers, file/DB readers) into valid domain types; avoid repeating identical null/range checks in every internal helper (Code Complete ch. 8.5; Meyer OOSC2 ch. 11).

**Minimize and structure errors**
3. **Define errors out of existence when the broader semantics are cleaner** — e.g. deleting an already-absent key is a no-op, querying an empty collection returns an empty collection rather than throwing or returning `null` (APOSD ch. 10; Clean Code ch. 7 "Don't Return Null").
4. **Mask low-level transient errors** (retries, fallbacks) inside the module that owns the resource when the caller cannot do better (APOSD ch. 10).
5. **Aggregate error handling at architectural boundaries** (e.g., top-level HTTP/CLI/job handler) rather than scattering identical `catch` blocks everywhere (APOSD ch. 10).
6. **Use Special Case / Null Object** to represent benign absence or default behavior instead of forcing callers to branch on `null` or catch exceptions for normal control flow (Clean Code ch. 7 "Define the Normal Flow"; Fowler *PoEAA*, ch. 18 "Special Case").

**Designing and propagating errors**
7. **Define errors in terms of the caller's needs, not the callee's implementation.** Wrap third-party library exceptions at the boundary so callers depend on one domain/adapter error type rather than a vendor's exception hierarchy (Clean Code ch. 7 "Define Exception Classes in Terms of a Caller's Needs"; Code Complete ch. 8.4 "Throw exceptions at the right level of abstraction").
8. **Preserve and enrich context when propagating.** Include what operation failed, relevant identifiers (without leaking secrets), and the underlying cause/stack trace (Clean Code ch. 7 "Provide Context with Exceptions").
9. **Never swallow exceptions silently.** An empty `catch` block hides failures; at minimum log with context or rethrow/wrap. If ignoring an error is genuinely intentional, document *why* (Code Complete ch. 8.4; Pragmatic Programmer Topic 24).
10. **Leave state consistent on failure.** Ensure resources are released (`finally`, `defer`, RAII, `with`) and objects do not remain half-mutated when an error occurs (Meyer OOSC2 ch. 12 "organized panic"; Pragmatic Programmer "How to Balance Resources").
11. **Don't use exceptions for normal control flow** (e.g., exiting a loop or routine branching when a simple check is clearer — with language-specific caveats such as Python's EAFP) (Code Complete ch. 8.4; Effective Java).
12. **Don't return or pass `null` when an empty collection, `Option`/`Maybe`, or error is clearer** (Clean Code ch. 7 "Don't Return Null", "Don't Pass Null").

## Smells & violations

- **Empty or log-and-ignore `catch` blocks**: `try { ... } catch (e) {}` or catching `Exception`/`Error` broadly and returning `null`/`false`.
- **Return-code / sentinel checking clutter**: magic values (`-1`, `""`, `null`, `false`) that callers can silently ignore and pass downstream.
- **Abstraction-leaking exceptions**: a repository or service method throwing raw `SQLException` or `ECONNREFUSED` directly to UI or domain callers (Code Complete ch. 8.4).
- **Redundant defensive checks everywhere**: checking `if (user == null)` in 10 nested internal functions instead of validating once at the boundary (Meyer OOSC2 ch. 11; Code Complete ch. 8.8 "Being Defensive About Defensive Programming").
- **Catching and rethrowing without adding context** (pointless `try { return f(); } catch (e) { throw e; }`).
- **Losing the original cause**: throwing a new error without chaining/wrapping the underlying error (`cause`, `%w`, `from e`).
- **Assertions with side effects**: `assert(saveToDb())` — breaks if assertions are disabled (Code Complete ch. 8.2; Pragmatic Programmer Topic 25).
- **Swallowing unexpected bugs as user errors**: catching a `TypeError`/`NullPointerException` alongside validation errors and telling the user "Invalid input".

## Trade-offs, limits & counter-arguments

- **Exceptions vs. explicit error values.** Clean Code ch. 7 argues strongly for exceptions over return codes because return codes clutter callers and are easy to ignore. Modern languages like **Go** and **Rust** deliberately reject exceptions for routine errors, arguing that invisible control-flow jumps make resource safety and error paths harder to reason about; Rust's `Result<T, E>` with `?` and compiler `#[must_use]` warnings solves the "easy to ignore" problem without hidden control flow *(author's synthesis, grounded in Rust Book ch. 9 & Effective Go)*.
- **Define errors out of existence vs. fail fast.** Ousterhout (APOSD ch. 10) acknowledges a real tension: defining an error out of existence (e.g., silently clamping an out-of-range index or ignoring a missing key) can mask genuine caller bugs. Use it only when the broader semantics are genuinely useful and unambiguous — never to hide invalid data or silent data loss (Pragmatic Programmer Topic 24).
- **Robustness vs. correctness.** McConnell (Code Complete ch. 8.3) notes that safety-critical or financial software should prefer *correctness* (abort rather than produce a wrong answer), whereas media players, browsers, or long-running servers often prefer *robustness* (isolate the failure to one request/frame and keep serving).
- **DbC vs. defensive programming.** Strict Design by Contract forbids redundant checks inside suppliers; defensive programming adds them in case callers are buggy. McConnell reconciles this with *barricades* (defensive at boundaries, DbC/assertions inside) (Code Complete ch. 8.5, 8.8).

## Example

```ts
// Bad: swallows errors, returns null sentinel, leaks low-level DB error or hides bugs
async function getInvoiceTotal(id: string): Promise<number | null> {
  try {
    const row = await db.query("SELECT * FROM invoices WHERE id = $1", [id]);
    if (!row) return null; // caller may forget to check null
    return row.items.reduce((s, i) => s + i.amountCents, 0);
  } catch (e) {
    console.log(e);
    return null; // conflates "not found", DB outage, and TypeError bug
  }
}

// Good: explicit domain error, preserves cause, defines empty-items cleanly, fails fast on bugs
class InvoiceStoreError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

async function getInvoiceTotalCents(id: InvoiceId): Promise<number> {
  let invoice: Invoice | undefined;
  try {
    invoice = await invoiceRepo.findById(id);
  } catch (err) {
    throw new InvoiceStoreError(`Failed to load invoice ${id}`, { cause: err });
  }
  if (!invoice) {
    throw new InvoiceNotFoundError(id);
  }
  // Empty items list sums cleanly to 0 (no special-case error needed)
  return invoice.items.reduce((sum, item) => sum + item.amountCents, 0);
}
```

## Language notes

- **Go**: Errors are ordinary values implementing the `error` interface, returned as the last return value (`val, err`). Check errors explicitly, wrap with context using `fmt.Errorf("...: %w", err)`, and inspect with `errors.Is` / `errors.As`. Reserve `panic` for truly unrecoverable programmer errors or init failures, not normal error handling (Effective Go, "Errors", "Panic", "Recover"; Go blog "Working with Errors in Go 1.13").
- **Rust**: Separates recoverable errors (`Result<T, E>`, propagated ergonomically with `?`) from unrecoverable bugs (`panic!`, `unwrap`/`expect` only when an invariant is guaranteed). Library crates expose structured error enums; application code often aggregates errors at the boundary. Never panic on untrusted input (The Rust Programming Language, ch. 9 "Error Handling").
- **Python**: Idiomatic Python favours **EAFP** ("Easier to Ask for Forgiveness than Permission" — try an operation and catch a specific exception) over **LBYL** ("Look Before You Leap") when it avoids race conditions or redundant lookups (Python Glossary, "EAFP"). Always catch specific exception classes (never bare `except:`), and chain exceptions with `raise DomainError(...) from err` (PEP 3134). Use context managers (`with`) for resource cleanup.
- **PHP**: Distinguishes `Exception` (recoverable runtime/domain errors) from `Error` (engine/type errors like `TypeError`), both implementing `Throwable`. Use `try`/`catch`/`finally`, preserve `$previous` when wrapping exceptions, and avoid silencing errors with the `@` error-control operator (PHP Manual, "Exceptions", "Errors in PHP 7").
- **JavaScript / TypeScript**: Throw `Error` instances (never raw strings/objects) and preserve causes via `new Error(msg, { cause: err })` (ES2022, MDN "Error: cause"). In TypeScript, `catch (err)` binds `err` as `unknown` (with `useUnknownInCatchVariables`), requiring narrowing before access. Always handle Promise rejections (`async/await` with `try/catch` or `.catch()`); unhandled rejections crash Node.js processes.

## Related topics

- [functions-and-methods.md](functions-and-methods.md) — extracting `try/catch`, CQS, and preconditions
- [comments-and-documentation.md](comments-and-documentation.md) — documenting `# Errors` / `# Panics` / preconditions
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — wrapping vendor exceptions at abstraction boundaries
- [dry-yagni-kiss.md](dry-yagni-kiss.md) — avoiding speculative error classes and redundant checks

## Skill seeds

### Candidate rules
- Separate programmer errors (broken invariants, impossible states -> assert/panic/fail fast) from expected runtime failures (bad input, I/O -> explicit error handling).
- Validate and sanitize untrusted input at system boundaries (barricades) into valid domain types; do not repeat defensive null/format checks deep inside trusted code.
- Never write an empty `catch` block or silently ignore a returned error value; handle it, wrap and propagate it, or document why ignoring it is safe.
- When wrapping or translating an error across a module boundary, attach the operation context and preserve the original underlying cause (`cause`, `%w`, `from err`, `$previous`).
- Define error types in terms of the caller's abstraction; wrap third-party/infrastructure exceptions at the adapter boundary instead of leaking them into domain logic.
- Prefer defining benign edge cases out of existence (e.g., returning an empty collection instead of `null` or throwing) when doing so does not hide bugs.
- Always release resources on error paths using language constructs (`finally`, `defer`, `with`, RAII).
- Follow the target language's idiomatic error mechanism (exceptions in Python/PHP/JS; `error` values in Go; `Result<T, E>` in Rust).

### Review checklist
- Are any errors or exceptions swallowed silently, or collapsed into a vague `null`/`false` return?
- Does catching a broad exception accidentally hide programmer bugs (e.g., `TypeError`, `NullPointerException`)?
- Do wrapped errors preserve the original cause and add useful context without leaking secrets?
- Are low-level/vendor errors (SQL, HTTP client, filesystem) leaking past abstraction boundaries?
- Are resources (files, locks, connections) guaranteed to be released if an error occurs mid-function?
- Is error handling aggregated at appropriate boundaries rather than duplicated in every helper?
- Do assertions avoid side effects?

### Conflicts / tensions
- Define errors out of existence (APOSD ch. 10) vs. fail fast (Pragmatic Programmer Topic 24) — never silence genuinely invalid inputs or data corruption.
- Defensive programming (Code Complete ch. 8) vs. Design by Contract non-redundancy (Meyer OOSC2 ch. 11) — resolve with barricades at boundaries.
- Clean Code's "prefer exceptions over return codes" (ch. 7) vs. Go/Rust's explicit error values — always follow the language's idiom.
- Robustness (keep running) vs. correctness (abort on any inaccuracy) — choose explicitly per domain.

## References

- Meyer, B. *Object-Oriented Software Construction*, 2nd ed. Prentice Hall, 1997. Ch. 11 "Design by Contract: Building Reliable Software"; ch. 12 "When the contract is broken: exception handling".
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004. Ch. 8 "Defensive Programming".
- Thomas, D., Hunt, A. *The Pragmatic Programmer: Your Journey to Mastery*, 20th Anniversary Edition (2nd ed.). Addison-Wesley, 2019. Ch. 4 "Pragmatic Paranoia" (Topic 23 "Design by Contract", Topic 24 "Dead Programs Tell No Lies", Topic 25 "Assertive Programming").
- Martin, R. C. *Clean Code: A Handbook of Agile Software Craftsmanship*. Prentice Hall, 2008. Ch. 3 "Functions"; ch. 7 "Error Handling".
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 10 "Define Errors Out Of Existence".
- Fowler, M. *Patterns of Enterprise Application Architecture*. Addison-Wesley, 2002. Ch. 18 "Base Patterns" (Special Case).
- The Go Authors. "Effective Go – Errors / Panic / Recover." https://go.dev/doc/effective_go#errors ; "Working with Errors in Go 1.13." https://go.dev/blog/go1.13-errors
- Klabnik, S., Nichols, C. *The Rust Programming Language*. Ch. 9 "Error Handling." https://doc.rust-lang.org/book/ch09-00-error-handling.html
- Python Software Foundation. "Glossary – EAFP." https://docs.python.org/3/glossary.html#term-EAFP ; "PEP 3134 – Exception Chaining and Embedded Tracebacks." https://peps.python.org/pep-3134/
- PHP Manual. "Exceptions" & "Errors in PHP 7." https://www.php.net/manual/en/language.exceptions.php
- MDN. "Error: cause." https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause
