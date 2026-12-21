---
name: software-craftsmanship
description: Software engineering principles, architectural integrity, and idioms for writing clean, maintainable code in any language. Use when writing new features, designing modules, refactoring existing code, choosing design patterns, or reviewing code quality; includes dedicated idiom references for PHP, JavaScript/TypeScript/React, Go, Python, and Rust.
license: MIT
metadata:
  version: "1.3.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Authoring-first engineering discipline for producing cohesive, low-coupling, idiomatic code in both existing codebases and greenfield projects. Every rule below targets a concrete decision point; load only the reference files matching your current branch.

## Workflow

1. **Orient to the codebase.**
   - *Existing codebase*: Inspect neighboring modules, entry points, error conventions, and tests first. Match the repository's established architecture, naming, and idioms unless the task explicitly asks to migrate them. Done when you can name 1–3 existing analogues of what you are building (a similar endpoint, component, or module) and the helpers, types, and conventions you will reuse.
   - *New project*: Establish explicit module boundaries around external I/O (storage, network, clock, third-party APIs), a single error-handling strategy, and cohesive domain modules before adding abstractions.
2. **Load branch references before designing or editing.**
   - Designing module boundaries, coupling/cohesion, SOLID, or Law of Demeter → read [`references/architecture.md`](references/architecture.md).
   - Structuring packages/components, Hexagonal Ports & Adapters, or resolving circular dependencies → read [`references/components-and-boundaries.md`](references/components-and-boundaries.md).
   - Writing async/concurrent code, network I/O, retries, transactions, or resource lifecycles → read [`references/concurrency-and-reliability.md`](references/concurrency-and-reliability.md).
   - Handling untrusted input, auth/authz, SQL/shell/HTML sinks, secrets, file paths, or outbound URLs → read [`references/security-baseline.md`](references/security-baseline.md).
   - Adding logging/telemetry, querying databases in loops, or handling growing collections/list endpoints → read [`references/observability-and-performance.md`](references/observability-and-performance.md).
   - Changing public APIs, serialized payloads, or DB schemas in an existing system → read [`references/evolution-and-compatibility.md`](references/evolution-and-compatibility.md).
   - Choosing, introducing, or removing a design pattern → read [`references/patterns.md`](references/patterns.md).
   - Refactoring existing code, diagnosing smells, or performing a code review → read [`references/smells-and-refactoring.md`](references/smells-and-refactoring.md).
   - Writing or reviewing language-specific code → read the matching language reference:
     - PHP → [`references/lang-php.md`](references/lang-php.md)
     - JavaScript / TypeScript / React → [`references/lang-js-ts-react.md`](references/lang-js-ts-react.md)
     - Go → [`references/lang-go.md`](references/lang-go.md)
     - Python → [`references/lang-python.md`](references/lang-python.md)
     - Rust → [`references/lang-rust.md`](references/lang-rust.md)
     - Other languages → apply the language-neutral rules below and follow the repository's conventions and the language's official style guide.
3. **Design boundaries and contracts.** Apply the core heuristics and conflict tie-breakers below so complexity stays hidden behind *deep modules* with clear ownership.
4. **Implement in small, verifiable steps.** Keep structural refactoring and behavioral changes in separate steps (*Two Hats*), verifying with the project's tests and linters after each step. When writing or changing tests—including characterization tests before a refactor—apply the `testing-craftsmanship` skill.
5. **Run the self-check gate.** Answer every question in **Self-check before finishing** against the full diff before reporting done.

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

### Modules, coupling & boundaries
- **Prefer deep modules.** Hide substantial logic behind a small, simple interface. Inline or merge *shallow* pass-through classes and one-line wrappers that expose as much complexity as they hide.
- **Hide design decisions, not just fields.** Group operations that share a secret (wire format, storage layout, invariant) in the same module so changing that secret touches one place.
- **Keep dependencies explicit and acyclic.** Pass collaborators through constructors or parameters (Composition Root at the edge). Keep module-level state immutable.
- **Favor composition over inheritance.** Assemble behavior from small collaborators, traits, or functions. Reach for inheritance only for a genuine behavioral subtype that honors Liskov substitutability (no weakened postconditions, strengthened preconditions, or `UnsupportedOperation` overrides).
- **Tell, don't ask on behavioral objects.** Put operations next to the state they govern instead of pulling nested collaborators out to decide externally (`order.applyDiscount(code)` instead of `order.getCustomer().getTier().getDiscount()`). Chaining on DTOs, configs, fluent builders, and immutable collection pipelines is idiomatic.
- **Isolate third-party and I/O boundaries.** Wrap external SDKs, databases, clocks, and HTTP clients behind small, consumer-owned interfaces so domain logic stays testable and portable.

### Types & parsing
- **Parse once at the boundary.** Convert untrusted input (HTTP, CLI, env, DB rows, webhooks) into refined domain types (Value Objects, enums, newtypes) where it enters, returning typed results rather than `boolean` validators that discard the proof.
- **Make illegal states unrepresentable.** Replace correlated boolean/nullable field bags (`isLoading`, `error`, `data`) with discriminated unions or algebraic enums so each variant carries only its valid fields.

### Functions & control flow
- **Keep control flow flat.** Handle preconditions with guard clauses and early returns so the happy path stays left-aligned within 2–3 nesting levels; drop `else` after `return`/`throw`/`continue`.
- **Name complex conditions.** Extract boolean expressions with 3+ clauses or mixed `&&`/`||` into named variables or predicates, phrased positively.
- **Keep flat dispatch intact.** A readable, exhaustive `switch`/`match` is low cognitive load; leave it whole rather than shattering it into classes to satisfy a complexity metric.
- **Apply the parameter threshold.** When a function takes more than 3 parameters, or any boolean/mode flag, split flag-driven behavior into separate functions and pass the rest as named/keyword arguments or a parameter/options object.
- **Return results instead of mutating inputs.** Return values (or tuples/structs) rather than using output parameters, and leave arguments unmodified unless the function is named and documented as an in-place mutator.
- **Separate commands from queries.** Functions that mutate state return nothing (or a status/result); functions that answer questions leave observable state unchanged.
- **Default to immutability across boundaries.** Pass immutable values, value objects, and read-only views between modules; copy mutable collections on ingress and egress when invariants depend on them.
- **Define errors out of existence where sensible; fail fast otherwise.** Design APIs so edge cases are handled naturally (e.g. `delete` on a missing key as a no-op, an empty collection instead of `null`). Inside trusted code, fail loudly with preserved context/cause instead of swallowing errors or returning sentinel magic values.

### Naming
- **Match name length to scope.** Use short, conventional names in tight scopes (`i`, `ctx`, `tx`) and precise domain vocabulary across module boundaries.
- **Name by domain role.** Say what a value represents (`overdueInvoices`), not its type or how it was computed (`filteredList`); keep generic names (`data`, `info`, `tmp`, `obj`, `result`, `manager`, `helper`, `util`) to scopes of a few lines.
- **Shape names by kind.** Booleans read as positive predicates (`isActive`, `hasAccess`, `canRetry`); commands are verb phrases (`sendInvoice`); queries name the returned value (`totalDue`); side effects show in the name (`getOrCreateUser`).
- **Put units in untyped quantities.** `timeoutMs`, `sizeBytes`, `priceCents`—unless a type (`Duration`, `Money`) already carries the unit.

### Comments
- **Comment the non-obvious.** Document *why* (invariants, trade-offs, external quirks, subtle ordering), units and bounds, and links to external specs or bug reports. When a comment would explain *what* a block does, extract a named function or variable instead.
- **Document public contracts.** Give every exported module, type, and function a doc comment in the language's convention describing inputs, outputs, errors, and side effects—not its implementation.
- **Keep comments in sync.** Update or delete affected comments in the same edit that changes the code. Committed code carries no commented-out code or bylines, and every `TODO` names the missing condition or links an issue.

## Conflict tie-breakers

Principles pull in opposite directions. Resolve recurring tensions with these defaults:

| Tension | Default decision |
| --- | --- |
| **DRY vs. low coupling** | Deduplicate *knowledge* (one business rule or wire format that must change together). Leave similar-looking code separate across independent actors or bounded contexts; wait for the Rule of Three before extracting cross-module helpers, and split rather than adding boolean mode flags. |
| **Small functions vs. deep modules** | Extract a helper when it has a self-contained name and a simpler signature than its body. Keep a linear 25–60 line flow together when splitting would pass 4+ locals between conjoined single-use helpers; never extract a 2–3 line single-use helper whose name restates its body. |
| **SRP vs. cohesion** | Split on *Divergent Change* (different actors/stakeholders, disjoint state clusters); keep together when operations share one hidden representation (e.g. `encode`/`decode`). |
| **OCP / DIP vs. YAGNI** | Introduce an interface upfront at volatile I/O or third-party boundaries, or when 2+ concrete implementations already exist. Use concrete types directly for single-implementation internal domain classes. |
| **Design patterns vs. KISS** | Start with the language's simplest primitive (first-class function, discriminated union/`enum`, plain struct/module). Escalate to a named pattern only when its structural forces are actually present. |
| **Immutability vs. performance** | Default to immutable across module boundaries. Use *localized mutation* inside a function or builder for $O(n)$ collection building or measured hot loops, returning an immutable result. |
| **Existing conventions vs. textbook ideal** | Follow the repository's established conventions in local edits; apply stricter ideals at new module boundaries or when refactoring explicitly. |
| **Rigor vs. context** | Calibrate architectural depth to the code's lifespan: throwaway scripts, spikes, and one-off tooling get naming, error-handling, and readability rules without boundary abstractions or DI wiring; long-lived services and shared libraries get full boundary discipline. |

## Self-check before finishing

Re-read the full diff (`git diff` or equivalent) and answer each question. Fix every "no" before reporting the task complete.

1. **Fit**: Does every new name, file location, error path, and idiom match its neighbors—and did I reuse existing helpers, types, and terms rather than adding parallel ones?
2. **On task**: Is every changed line required by the task, with no debug output, unused symbols, unreported stubs, history-narrating comments, or unjustified checker suppressions?
3. **Earned abstractions**: Does each new interface, wrapper, layer, or pattern sit at a real I/O boundary or serve 2+ concrete implementations, with an interface simpler than its body?
4. **Boundaries & security**: Is untrusted input parsed once into domain types where it enters, are queries/commands/HTML parameterized, are authz checks enforced, and is domain logic free of raw SDK types and ambient mutable state?
5. **Errors**: Does every error path either recover meaningfully or propagate with operation context and the original cause?
6. **Readability**: Can each new function be understood without reading its callees—flat control flow, domain names, parameters within the threshold—and are affected comments updated?
7. **Verified**: Did the relevant tests, type-checks, and linters run and pass? If any could not run, does the report say so explicitly?
