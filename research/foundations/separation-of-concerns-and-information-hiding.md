# Separation of Concerns and Information Hiding

> Two closely linked foundational principles explain how to decompose a system so human minds can reason about it and change it safely. **Separation of concerns** (coined by Edsger W. Dijkstra, EWD447, 1974) is the mental and structural discipline of isolating distinct aspects of a problem so each can be understood and evolved independently. **Information hiding** (introduced by David L. Parnas, CACM 1972) gives the concrete criterion for *where* to draw module boundaries: decompose around **design decisions that are difficult or likely to change** (each module hides a "secret" behind a stable interface), rather than around the steps of a flowchart. **Encapsulation** is the language mechanism (access modifiers, private fields, closures) that helps enforce information hiding — though encapsulation alone does not guarantee hiding if a module's interface leaks its internal decisions (**information leakage**, Ousterhout *APOSD* ch. 5).

## Origin & definitions

- **Separation of Concerns — Dijkstra, "On the role of scientific thought" (EWD447, August 1974; republished in *Selected Writings on Computing: A Personal Perspective*, Springer-Verlag, 1982, pp. 60–66).**
  - Dijkstra introduces *"separation of concerns"* as the only available technique for effectively ordering one's thoughts when facing complexity: focusing attention on one aspect of a problem in isolation for the sake of its own consistency (e.g., studying a program's correctness separately from its efficiency, or separating *what* a component does from *how* it does it), while remaining aware that other aspects exist and will be addressed in turn. He emphasizes that separation of concerns is not a single absolute rule, because even when not completely achievable, trying to separate concerns is what makes large problems intellectually tractable.
- **Information Hiding & the KWIC Example — Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules," *Communications of the ACM* 15(12):1053–1058, Dec. 1972 (DOI: `10.1145/361598.361623`).**
  - Parnas defines a module not merely as a subroutine, but as a *work assignment* unit, and compares two decompositions of a **KWIC (Key Word in Context)** index system (which reads lines, generates circular shifts of words, alphabetizes them, and outputs the index):
    - **Modularization 1 (conventional / flowchart-based):** splits the system into sequential processing steps — Input, Circular Shift, Alphabetizing, Output, plus Master Control — all sharing a common in-memory data structure (core storage layout). Any change to the line-storage format, packing, or whether shifts are stored vs. computed on the fly forces modifications across almost every module.
    - **Modularization 2 (unconventional / information-hiding):** decomposes around design decisions likely to change — Line Storage (hides how lines and characters are stored in memory), Input (hides input format), Circular Shifter (hides whether shifts are precomputed or computed lazily), Alphabetizer (hides sorting algorithm and timing), Output (hides output format), and Master Control. Almost every anticipated change is confined to a single module.
  - Parnas's famous criterion: **begin with a list of difficult design decisions or design decisions likely to change; design each module to hide such a decision from the others.**
- **Encapsulation vs. Information Hiding — McConnell, *Code Complete* 2nd ed., ch. 5.3 "Design Building Blocks: Heuristics" ("Hide Secrets (Information Hiding)"); Meyer, *OOSC* 2nd ed., ch. 3 "Modularity".**
  - *Information hiding* is a design principle (keeping a design decision secret behind an interface). *Encapsulation* is a structural/language mechanism (grouping data with operations and restricting direct access via `private`, module exports, etc.). You can have encapsulation without true information hiding — for example, a class whose fields are `private` but which exposes public getters and setters for every internal representation detail still leaks its secret *(Code Complete ch. 5.3; APOSD ch. 5)*.
- **Information Leakage & Temporal Decomposition — Ousterhout, *A Philosophy of Software Design* (APOSD) 2nd ed., ch. 5 "Information Hiding (and Leakage)".**
  - Defines **information leakage** as the opposite of information hiding: when the same design decision (such as a file format, wire protocol, or data representation) is reflected in multiple modules, creating a hidden dependency between them — even if they never call each other directly.
  - Identifies **temporal decomposition** as the most common cause of information leakage: structuring modules according to the *order* in which operations happen at runtime (e.g., separate `ReadFile` and `WriteFile` classes that both know the file format), mirroring Parnas's critique of Modularization 1.
  - Also warns against **over-splitting** (creating two modules that must share knowledge of a secret, forcing leakage) and notes that information hiding is what makes modules *deep* (ch. 4–5).

## Why it matters

- **Localized change:** When a secret (storage layout, vendor API, file format, algorithm) changes, only the owning module changes — preventing Shotgun Surgery (Parnas 1972; Fowler *Refactoring* ch. 3).
- **Parallel development:** Teams and agents can work on separate modules simultaneously without stepping on each other because interfaces remain stable while internals evolve (Parnas 1972).
- **Reduced cognitive load:** Readers can understand one concern (e.g., business pricing rules) without simultaneously holding unrelated concerns (e.g., SQL serialization, HTTP headers, retry logic) in working memory (Dijkstra EWD447; APOSD ch. 2, 5).
- **Easier testing:** Separating pure domain logic from I/O and infrastructure lets each concern be tested in isolation without brittle end-to-end harnesses *(author's synthesis)*.

## Heuristics / actionable rules

**Drawing module boundaries**
1. **Decompose by hidden secrets, not by execution order.** Ask *"What design decisions are hardest or most likely to change?"* (file formats, external APIs, persistence, caching, algorithms, UI layout) and assign each secret to a single owning module (Parnas 1972; APOSD ch. 5 "Temporal Decomposition").
2. **Keep every piece of knowledge about a secret inside one module.** If two modules both parse the same format, know the same SQL schema, or encode the same protocol header, merge that knowledge into one module or extract a dedicated owner (APOSD ch. 5 "Information Leakage").
3. **Separate distinct concerns along orthogonal axes.** Keep business/domain rules separate from transport (HTTP/CLI), persistence (SQL/ORM), presentation, and cross-cutting concerns (logging, auth, metrics) (Dijkstra EWD447; Clean Architecture).
4. **Design interfaces around *what* callers need, not *how* the module works.** Do not expose internal data structures, vendor types, or raw storage rows in public signatures (Parnas 1972; APOSD ch. 5).

**Enforcing hiding without over-fragmenting**
5. **Do not confuse `private` fields with information hiding.** Exposing trivial getters and setters for every internal field leaks the representation almost as badly as making fields public; expose behavior-oriented operations instead (Code Complete ch. 5.3; APOSD ch. 5).
6. **Hide defaults and low-level mechanics.** A module should supply sensible defaults and manage internal state transitions so callers don't need to know internal setup sequences (APOSD ch. 5 "Information Hiding Within a Class").
7. **Prefer slightly larger, self-contained modules over split modules that leak secrets.** If splitting a class into two forces both pieces to know the same internal representation (e.g., a reader and a writer for the same binary format), keep them together in one module (APOSD ch. 5, ch. 9).
8. **Avoid leaking via error types or side effects.** Translate infrastructure exceptions into domain errors at the boundary (see [error-handling.md](error-handling.md)).

## Smells & violations

- **Information Leakage** (APOSD ch. 5 red flag): two or more modules independently encode knowledge of the same file format, wire schema, or internal invariant.
- **Temporal Decomposition** (APOSD ch. 5 red flag): modules organized strictly as `Step1 -> Step2 -> Step3` (like Parnas's KWIC Modularization 1) that all share and manipulate the same raw data structure.
- **Divergent Change & Shotgun Surgery** (Fowler *Refactoring* ch. 3): a module mixing unrelated concerns (changes for many reasons) or a single secret scattered across many files (one change touches many modules).
- **Insider Trading & Feature Envy** (Fowler *Refactoring* ch. 3): modules reaching into each other's internal data structures or performing logic that belongs beside another module's private data.
- **Getter/Setter leakage**: anemic objects exposing mutable internal collections (`getItems(): List` returning the live internal array) so callers mutate invariants directly.
- **Mixed concerns in one routine**: an HTTP controller directly executing raw SQL, applying domain discounts, formatting HTML, and sending emails.

## Trade-offs, limits & counter-arguments

- **Information hiding vs. performance / zero-copy access.** Hiding memory layout behind accessor functions can inhibit cache locality, SIMD vectorization, or zero-copy slicing in performance-critical code (e.g., game engines, databases, high-throughput parsers). Even Parnas (1972) noted that Modularization 2 had higher subroutine-call overhead on 1972 hardware unless the compiler inlined calls. In hot paths, hide layout at a *coarser* boundary (e.g., batch/columnar operations) rather than per-element getters *(author's synthesis, grounded in Parnas 1972)*.
- **Over-hiding / excessive indirection.** Hiding things that *callers genuinely need to know* (e.g., whether an operation performs network I/O, or hiding configuration callers must control) hurts usability and predictability (APOSD ch. 5 "Taking it too far").
- **Separating concerns into too many tiny layers.** Mechanical "layering" (Controller -> Service -> Manager -> Repository -> DAO) where middle layers merely forward calls creates pass-through methods and shallow modules without hiding any real secret (APOSD ch. 7 "Different Layer, Different Abstraction").
- **Cross-cutting concerns.** Concerns like logging, tracing, security, and transaction boundaries naturally span many modules and cannot always be isolated into a single traditional module without middleware, decorators, or aspect mechanisms *(author's synthesis)*.

## Example

```ts
// Bad: temporal decomposition + information leakage
// Both loader and saver know the exact CSV column layout and delimiter;
// changing the format forces edits in multiple modules.
function loadUsersFromCsv(raw: string): Array<[string, string, string]> {
  return raw.trim().split("\n").map((line) => line.split(",") as [string, string, string]);
}
function saveUsersToCsv(rows: Array<[string, string, string]>): string {
  return rows.map((r) => r.join(",")).join("\n");
}
function findAdminEmails(rows: Array<[string, string, string]>): string[] {
  return rows.filter((r) => r[2] === "admin").map((r) => r[1]); // leaks column indices!
}

// Good: module hides the storage format secret; domain logic stays separate
interface User {
  readonly id: string;
  readonly email: string;
  readonly role: "admin" | "member";
}

// Single owner of the CSV format secret
class CsvUserCodec {
  decode(raw: string): User[] { /* parses lines into User objects */ return []; }
  encode(users: readonly User[]): string { /* serializes User objects to CSV */ return ""; }
}

// Domain concern depends only on User, never on CSV layout
function findAdminEmailsClean(users: readonly User[]): string[] {
  return users.filter((u) => u.role === "admin").map((u) => u.email);
}
```

## Language notes

- **Go**: Information hiding operates at the **package** level — unexported (lowercase) identifiers are hidden from other packages, while exported (uppercase) identifiers form the package interface. Prefer designing cohesive packages around hidden representations rather than one-file-per-type Java-style splits (Effective Go, "Package names", "Names").
- **Rust**: Module visibility (`pub`, `pub(crate)`, private-by-default) and opaque newtype/struct fields enforce strong information hiding at compile time; returning iterators or slices (`&[T]`) instead of `&Vec<T>` avoids leaking internal container choices (Rust API Guidelines).
- **TypeScript / JavaScript**: ES modules (`export` vs. unexported module-private bindings) and `#private` class fields (runtime-enforced, MDN "Private properties") provide true encapsulation; avoid exporting internal helper types or mutable arrays from a module's barrel/entry point.
- **Python**: Relies on convention (`_internal` leading underscore, `__all__` for module exports) rather than strict access enforcement (PEP 8 "Designing for Inheritance"). Design module APIs cleanly so callers never need to touch `_`-prefixed internals.
- **PHP**: Supports `private`, `protected`, `public`, and PHP 8.1+ `readonly` properties; keep internal state `private` (preferring composition over `protected` inheritance leakage) and avoid exposing mutable internal arrays or ORM entities past service boundaries.

## Related topics

- [functions-and-methods.md](functions-and-methods.md) — deep modules vs. pass-through methods
- [comments-and-documentation.md](comments-and-documentation.md) — keeping implementation details out of interface comments
- [error-handling.md](error-handling.md) — not leaking vendor/infrastructure exceptions across boundaries
- [code-smells-and-refactoring.md](code-smells-and-refactoring.md) — Divergent Change, Shotgun Surgery, Insider Trading, Feature Envy
- [dry-yagni-kiss.md](dry-yagni-kiss.md) — single authoritative owner of a design decision

## Skill seeds

### Candidate rules
- Assign each volatile or complex design decision (file format, wire protocol, storage layout, third-party API, algorithm) to a single owning module; do not duplicate knowledge of that decision across multiple modules.
- Organize modules around hidden secrets and cohesive capabilities rather than sequential execution steps (avoid temporal decomposition).
- Keep distinct concerns (domain logic, I/O/persistence, transport/HTTP, presentation) separated so business rules can be read and tested without infrastructure.
- Expose behavior-oriented interfaces rather than raw internal data structures, mutable internal collections, or exhaustive getter/setter pairs.
- Keep module/class internals private by default; export only the minimal stable contract callers genuinely need.
- Do not split a module if doing so forces two modules to share knowledge of the same internal representation (information leakage).
- Do not add pass-through layers that forward calls without hiding a secret or providing a meaningfully different abstraction.

### Review checklist
- Does each new module or class hide a clear design decision ("secret") behind a simpler interface?
- Is knowledge of any format, schema, protocol, or internal invariant duplicated across more than one module (information leakage)?
- Are domain rules cleanly separated from I/O, transport, and formatting concerns?
- Do public signatures leak internal representations (raw DB rows, column indices, vendor SDK types, mutable internal collections)?
- Was any code split strictly by execution phase (e.g., separate reader/writer classes) in a way that duplicates format knowledge?
- Are all newly added layers actually hiding complexity rather than acting as pass-through wrappers?

### Conflicts / tensions
- Information hiding vs. hot-path performance (inlining, zero-copy access) — resolve by hiding layout at a coarser batch/collection boundary rather than per-element getters.
- Separation of concerns vs. over-fragmentation / pass-through layers (Ousterhout *APOSD* ch. 7, 9) — only create a boundary when it genuinely hides complexity or isolates an independent axis of change.
- Encapsulation vs. observability/testability — test through public contracts rather than exposing private fields solely for unit tests.

## References

- Dijkstra, E. W. "On the role of scientific thought" (EWD447), August 1974. Edsger W. Dijkstra Archive, University of Texas at Austin. https://www.cs.utexas.edu/~EWD/transcriptions/EWD04xx/EWD447.html (Republished in *Selected Writings on Computing: A Personal Perspective*, Springer-Verlag, 1982, pp. 60–66.)
- Parnas, D. L. "On the Criteria To Be Used in Decomposing Systems into Modules." *Communications of the ACM* 15(12):1053–1058, December 1972. https://doi.org/10.1145/361598.361623
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 2 "The Nature of Complexity"; ch. 4 "Modules Should Be Deep"; ch. 5 "Information Hiding (and Leakage)"; ch. 7 "Different Layer, Different Abstraction"; ch. 9 "Better Together or Better Apart?".
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004. Ch. 5.3 "Design Building Blocks: Heuristics" ("Hide Secrets (Information Hiding)").
- Meyer, B. *Object-Oriented Software Construction*, 2nd ed. Prentice Hall, 1997. Ch. 3 "Modularity".
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 3 "Bad Smells in Code" (Divergent Change, Shotgun Surgery, Feature Envy, Insider Trading).
- Martin, R. C. *Clean Architecture: A Craftsman's Guide to Software Structure and Design*. Prentice Hall, 2017.
- The Go Authors. "Effective Go." https://go.dev/doc/effective_go
- Rust Project. "Rust API Guidelines." https://rust-lang.github.io/api-guidelines/
- van Rossum, G., Warsaw, B., Coghlan, N. "PEP 8 – Style Guide for Python Code." https://peps.python.org/pep-0008/
- MDN. "Private properties." https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_properties
