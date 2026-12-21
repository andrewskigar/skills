---
name: software-craftsmanship
description: Software engineering principles, architectural integrity, and language idioms for writing clean, consistent code. Use when writing new features, designing modules, refactoring existing code, choosing design patterns, or reviewing code quality in PHP, JavaScript/TypeScript/React, Go, Python, or Rust.
license: MIT
metadata:
  version: "1.1.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Authoring-first engineering discipline for producing cohesive, low-coupling, idiomatic code in both existing codebases and greenfield projects. Every rule below targets a concrete decision point; load only the reference files matching your current branch.

## Workflow

1. **Orient to the codebase.**
   - *Existing codebase*: Inspect neighboring modules, entry points, error conventions, and tests first. Match the repository's established architecture, naming, and idioms unless the task explicitly asks to migrate them.
   - *New project*: Establish explicit module boundaries around external I/O (storage, network, clock, third-party APIs), a single error-handling strategy, and cohesive domain modules before adding abstractions.
2. **Load branch references before designing or editing.**
   - Designing module boundaries, coupling/cohesion, SOLID, Law of Demeter, control-flow complexity, or type-driven boundary parsing → read [`references/architecture.md`](references/architecture.md).
   - Structuring packages/components, Hexagonal Ports & Adapters, or resolving circular dependencies → read [`references/components-and-boundaries.md`](references/components-and-boundaries.md).
   - Writing async/concurrent code, network I/O, retries, or resource lifecycles → read [`references/concurrency-and-reliability.md`](references/concurrency-and-reliability.md).
   - Changing public APIs, serialized payloads, or DB schemas in an existing system → read [`references/evolution-and-compatibility.md`](references/evolution-and-compatibility.md).
   - Choosing, introducing, or removing a design pattern → read [`references/patterns.md`](references/patterns.md).
   - Refactoring existing code, diagnosing smells, or performing a code review → read [`references/smells-and-refactoring.md`](references/smells-and-refactoring.md).
   - Writing or reviewing language-specific code → read the matching language reference:
     - PHP → [`references/lang-php.md`](references/lang-php.md)
     - JavaScript / TypeScript / React → [`references/lang-js-ts-react.md`](references/lang-js-ts-react.md)
     - Go → [`references/lang-go.md`](references/lang-go.md)
     - Python → [`references/lang-python.md`](references/lang-python.md)
     - Rust → [`references/lang-rust.md`](references/lang-rust.md)
3. **Design boundaries and contracts.** Apply the core heuristics and conflict tie-breakers below so complexity stays hidden behind *deep modules* with clear ownership.
4. **Implement in small, verifiable steps.** Keep structural refactoring and behavioral changes in separate steps (*Two Hats*), verifying with the project's tests and linters after each step. When writing or changing tests—including characterization tests before a refactor—apply the `testing-craftsmanship` skill.
5. **Run the self-check gate.** Complete every item in **Self-check before finishing** before reporting done.

## Agent discipline

These rules target the failure modes most common in agent-written code; apply them on every edit.

- **Reuse before writing.** Before adding a helper, type, constant, or error class, search the codebase for an existing one and reuse or extend it.
- **One term per concept.** Before naming a new concept, search for the term the codebase already uses and adopt it.
- **Verify APIs against installed versions.** Confirm third-party calls against the version pinned in the lockfile (installed source, type definitions, or that version's docs) before relying on them.
- **Build on existing dependencies.** Prefer the standard library and packages already in the manifest; add a new dependency only when it removes substantial complexity, and state the reason.
- **Deliver complete implementations.** Every code path you add does real work. Report any intentionally stubbed path to the user explicitly instead of leaving `TODO: implement` markers or hard-coded sample data.
- **Keep the diff on task.** Touch only what the task requires, preserving formatting, names, and public signatures elsewhere; refactor surrounding code only when it directly blocks the change, and propose other improvements to the user instead of making them.
- **Leave a clean diff.** Remove debug output, unused imports and variables, and code from abandoned approaches before finishing.
- **Write comments about the code as it is.** Comments explain present behavior and its reasons; edit history ("updated to…", "fixed…") and your own reasoning steps belong in the commit message or your report.
- **Fix type and lint issues at the source.** Correct the underlying type or design rather than suppressing the checker (`as any`, `@ts-ignore`, `# type: ignore`, `//nolint`, `#[allow]`, `.unwrap()`, `.clone()` to appease the borrow checker). When a suppression is genuinely required, keep it narrow and add a comment explaining why.
- **Trust validated types internally.** Place defensive checks at boundaries; inside trusted code, rely on types and invariants instead of redundant null checks, blanket `try`/`catch`, or optional chaining on guaranteed values.

## Core design heuristics

### Deep modules, cohesion & coupling
- **Prefer deep modules.** Hide substantial logic behind a small, simple interface. Inline or merge *shallow* pass-through classes and one-line wrappers that expose as much complexity as they hide.
- **Hide design decisions, not just fields.** Group operations that share a secret (wire format, storage layout, invariant) in the same module so changing that secret touches one place.
- **Split by actor, not by line count.** Separate responsibilities when they change for different stakeholders or partition into disjoint state clusters. Keep cohesive operations on the same representation together.
- **Keep dependencies explicit and acyclic.** Pass collaborators through constructors or parameters (Composition Root at the edge). Keep module-level state immutable.
- **Favor composition over inheritance.** Assemble behavior from small collaborators, traits, or functions. Reach for inheritance only for a genuine behavioral subtype that honors Liskov substitutability (no weakened postconditions, strengthened preconditions, or surprised callers).

### Interfaces, boundaries & Demeter
- **Tell, don't ask on behavioral objects.** Put operations next to the state they govern instead of pulling nested collaborators out to decide externally (`order.applyDiscount(code)` instead of `order.getCustomer().getTier().getDiscount()`).
- **Allow chaining on data structures and pipelines.** Treat DTOs, configs, fluent builders, and immutable collection pipelines as transparent data—chaining there is idiomatic.
- **Isolate third-party and I/O boundaries.** Wrap external SDKs, databases, clocks, and HTTP clients behind small, consumer-owned interfaces so domain logic stays testable and portable.

### Functions, state & errors
- **Extract a function only when it creates a simpler abstraction.** Keep a linear 25–60 line flow together when splitting would pass 4+ local variables between conjoined single-use helpers.
- **Separate commands from queries.** Functions that mutate state return nothing (or a status/result); functions that answer questions leave observable state unchanged.
- **Default to immutability across boundaries.** Pass immutable values, value objects, and read-only views between modules. Confine mutation locally inside a function or builder when constructing collections or optimizing a measured hot path.
- **Define errors out of existence where sensible; fail fast otherwise.** Design APIs so invalid states are unrepresentable or handled naturally (e.g. `delete` on a missing key as a no-op if appropriate). At untrusted boundaries, validate once into typed domain values; inside trusted code, fail loudly with preserved context/cause instead of swallowing errors or returning sentinel magic values.

### Naming & comments
- **Match name length to scope.** Use short, conventional names in tight scopes (`i`, `ctx`, `tx`) and precise domain vocabulary across module boundaries.
- **Comment the non-obvious.** Document *why* (invariants, trade-offs, external quirks, subtle ordering) and public interface contracts. Skip comments that paraphrase what the code already says.

## Conflict tie-breakers

Principles pull in opposite directions. Resolve recurring tensions with these defaults:

| Tension | Default decision |
| --- | --- |
| **DRY vs. low coupling** | Deduplicate *knowledge* (one business rule or wire format that must change together). Leave similar-looking code separate across independent actors or bounded contexts; wait for the Rule of Three before extracting cross-module helpers, and split rather than adding boolean mode flags. |
| **Small functions vs. deep modules** | Extract when the helper has a self-contained name and simpler signature than its body; keep linear steps inline rather than creating conjoined micro-methods. |
| **SRP vs. cohesion** | Split on *Divergent Change* (different actors/disjoint state); keep together when operations share one hidden representation (e.g. `encode`/`decode`). |
| **OCP / DIP vs. YAGNI** | Introduce an interface upfront at volatile I/O or third-party boundaries, or when 2+ concrete implementations already exist. Use concrete types directly for single-implementation internal domain classes. |
| **Design patterns vs. KISS** | Start with the language's simplest primitive (first-class function, discriminated union/`enum`, plain struct/module). Escalate to a named pattern only when its structural forces are actually present. |
| **Immutability vs. performance** | Default to immutable across module boundaries. Use *localized mutation* inside a function for $O(n)$ collection building or measured hot loops, returning an immutable result. |
| **Existing conventions vs. textbook ideal** | Follow the repository's established conventions in local edits; apply stricter ideals at new module boundaries or when refactoring explicitly. |

## Self-check before finishing

Every item must pass before reporting the task complete:

1. **Codebase fit**: New code matches the repository's naming, layout, error handling, and idiom conventions, and reuses existing helpers, types, and terms instead of duplicating them.
2. **Clean, on-task diff**: Re-read the full diff line by line. It contains only task-required changes, with no debug output, unused symbols, unreported stubs, history-narrating comments, or unjustified checker suppressions.
3. **No speculative abstraction**: Every new interface, wrapper, or pattern is backed by a real I/O boundary or 2+ concrete implementations—no 1:1 `IFoo`/`FooImpl` pass-throughs or flag-driven "DRY" helpers.
4. **Clean boundaries**: State invariants are enforced at construction/boundaries; domain logic is free of raw external SDK types and ambient mutable globals.
5. **Honest errors**: Every error path either handles recovery meaningfully or propagates with domain context; no swallowed exceptions or silent `null` fallbacks hiding bugs.
6. **Readable structure**: Functions and modules are cohesive and deep; comments explain *why* and contracts rather than restating syntax.
7. **Verified**: Relevant tests, type-checks, and linters ran and passed (or any inability to run them is stated explicitly).
