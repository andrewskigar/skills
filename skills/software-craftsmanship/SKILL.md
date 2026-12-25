---
name: software-craftsmanship
description: Engineering discipline for clean, maintainable code across any language. Use when implementing features, fixing bugs, designing modules, refactoring, writing async/DB/API code, choosing design patterns, or reviewing code quality; includes idiom references for PHP, JavaScript/TypeScript/React, Go, Python, and Rust.
license: MIT
metadata:
  version: "1.4.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Authoring-first discipline for cohesive, low-coupling, idiomatic code in existing codebases and greenfield projects.

## Workflow

1. **Orient to the codebase.**
   - *Existing codebase*: Inspect project-local docs (`AGENTS.md`/`CLAUDE.md`, ADRs, glossaries), linter/type/formatter configs, CI/test scripts, neighboring modules, and tests. Done when you can name the check commands, 1–3 existing analogues, and the helpers, types, and conventions to reuse.
   - *New project*: Establish explicit boundaries around external I/O (storage, network, clock, SDKs), a single error strategy, typed startup config, and cohesive domain modules before adding abstractions. Done when you can name the Composition Root, boundary ports, and error strategy.
2. **Load branch references before designing or editing.** Load the matching language reference for non-trivial code plus the **1–3 highest-risk domain references** for this task; skip absent risks:
   - Module boundaries, coupling/cohesion, SOLID, Law of Demeter, domain primitives → [`references/architecture.md`](references/architecture.md).
   - Package layout, Ports & Adapters, circular dependencies, startup config → [`references/components-and-boundaries.md`](references/components-and-boundaries.md).
   - Async/concurrency, network I/O, retries, transactions, resource lifecycles → [`references/concurrency-and-reliability.md`](references/concurrency-and-reliability.md).
   - Untrusted input, auth/authz, SQL/shell/HTML sinks, secrets, paths, webhooks, outbound URLs → [`references/security-baseline.md`](references/security-baseline.md).
   - Logging/telemetry, DB queries in loops, growing collections, list endpoints → [`references/observability-and-performance.md`](references/observability-and-performance.md).
   - Public APIs, serialized payloads, or DB schemas/migrations → [`references/evolution-and-compatibility.md`](references/evolution-and-compatibility.md).
   - Choosing, introducing, or removing a design pattern → [`references/patterns.md`](references/patterns.md).
   - Refactoring, diagnosing smells, or reviewing a diff → [`references/smells-and-refactoring.md`](references/smells-and-refactoring.md).
   - Language idioms: PHP ([`lang-php.md`](references/lang-php.md)), JS/TS/React ([`lang-js-ts-react.md`](references/lang-js-ts-react.md)), Go ([`lang-go.md`](references/lang-go.md)), Python ([`lang-python.md`](references/lang-python.md)), Rust ([`lang-rust.md`](references/lang-rust.md)); other languages follow repository conventions and official style guides.
3. **Design boundaries and check blast radius.** Keep complexity behind *deep modules*. Before changing an exported signature, type, error shape, or wire field, locate all callers, serializers, and tests.
4. **Implement in small, verifiable steps.** Separate structural refactoring from behavioral changes (*Two Hats*), running tests and linters after each step. Apply `testing-craftsmanship` when authoring or editing tests (if installed; otherwise keep tests deterministic, public-behavior-focused, and authoritative).
5. **Run the self-check gate** against the full diff after your final edit before reporting done.

## Agent discipline

Apply on every edit:

- **Reuse before writing.** Search for existing helpers, types, constants, and error classes; reuse or extend them before creating parallel ones.
- **One term per concept.** Adopt the vocabulary the codebase already uses.
- **Fix root causes, not symptoms.** Read the full error/stack trace and fix the broken invariant at its source instead of layering downstream null guards (`?.`, `if (!x) return`), fallback defaults, or catch-and-swallow patches.
- **Verify APIs against installed versions.** Confirm third-party calls against lockfile-pinned source, types, or versioned docs.
- **Build on existing dependencies.** Prefer stdlib and manifest packages; add a dependency only when it removes substantial complexity, and state why.
- **Deliver complete implementations.** Every added path does real work; explicitly report any intentionally stubbed path instead of leaving `TODO: implement` or sample data.
- **Surface ambiguous business rules.** When policy or edge cases are unspecified (rounding, soft vs. hard delete, 404 vs. 403, retry semantics), ask or explicitly state your chosen assumption in the final report.
- **Keep the diff on task and clean.** Touch only what the task requires; refactor neighbors only when they directly block the change, and remove debug output, unused symbols, and abandoned attempts.
- **Fix type and lint issues at the source.** Resolve the underlying design rather than adding suppressions (`as any`, `@ts-ignore`, `# type: ignore`, `//nolint`, `#[allow]`, `.unwrap()`, gratuitous `.clone()`) or weakening configs (`tsconfig.json`, linter rules, `phpstan.neon`, CI gates). Comment why when a narrow inline suppression is genuinely unavoidable.
- **Trust validated types internally.** Enforce defensive checks at boundaries; rely on parsed types and invariants inside trusted code.

## Core design heuristics

### Modules, coupling & boundaries
- **Deep modules & hidden secrets.** Hide substantial logic and shared decisions (wire format, storage layout, invariant) behind a simple interface; inline shallow pass-through wrappers.
- **Explicit, acyclic dependencies.** Inject collaborators at the Composition Root, keep module state immutable, and isolate external I/O (storage, network, clock, SDKs) behind narrow consumer-owned interfaces.
- **Composition & Tell, Don't Ask.** Compose behavior via collaborators, traits, or functions (inherit only for genuine Liskov subtypes), and put behavioral operations next to the state they govern (chaining on DTOs, builders, and immutable pipelines stays idiomatic).

### Types, domain primitives & parsing
- **Parse once at the boundary.** Convert untrusted input (HTTP, CLI, env, DB rows, webhooks) into refined domain types (Value Objects, enums, newtypes) at ingress, returning typed results rather than `boolean` validators.
- **Make illegal states unrepresentable.** Replace correlated boolean/nullable bags (`isLoading`, `error`, `data`) with discriminated unions or algebraic enums.
- **Protect money and time.** Use integer minor units or `Decimal` with explicit rounding for money (never binary floats); store/transmit timestamps in UTC and convert IANA timezones only at presentation boundaries.

### Functions, control flow & errors
- **Flat control flow & named predicates.** Use guard clauses and early returns (2–3 nesting levels max; drop `else` after `return`/`throw`/`continue`); extract complex predicates (3+ clauses or mixed `&&`/`||`) with positive names; keep exhaustive `switch`/`match` dispatch intact.
- **Parameter threshold.** For **more than 3 parameters, or any boolean/mode flag**, split flag-driven behavior into separate functions and group remaining arguments into named/keyword args or an options object.
- **Pure returns, CQS & immutability.** Return results rather than mutating inputs; separate state-mutating commands from side-effect-free queries; pass immutable values/views across boundaries.
- **Honest errors.** Define benign edge cases out of existence where natural (empty collection over `null`); inside trusted code, fail fast with operation context and preserved original cause.

### Naming & comments
- **Domain-role naming.** Scale name length to scope (`i`, `ctx`, `tx` locally; precise domain vocabulary across boundaries), name by role (`overdueInvoices`, not `filteredList`), show side effects (`getOrCreateUser`), and embed units in untyped quantities (`timeoutMs`, `priceCents`).
- **Present-tense *why* comments.** Comment invariants, trade-offs, external quirks, and bounds about code *as it is* (keep edit history in commit messages/reports); extract a named function/variable instead of commenting *what*. Sync or delete affected comments in the same edit, leave zero commented-out code, and tie every `TODO` to a condition or issue.
- **Scoped public doc comments.** Document public library/package APIs and non-obvious contracts, invariants, errors, and side effects in the repo's convention; skip boilerplate on self-evident internal exports.

## Conflict tie-breakers

| Tension | Default decision |
| --- | --- |
| **DRY vs. low coupling** | Deduplicate *knowledge* (one business rule or wire format changing together). Keep coincidental similarity separate across actors/bounded contexts; wait for Rule of Three across modules, and split instead of adding mode flags. |
| **Small functions vs. deep modules** | Extract helpers with a self-contained name and simpler signature than their body. Keep a linear 25–60 line flow intact when splitting would pass 4+ locals; keep 2–3 line single-use steps inline. |
| **SRP vs. cohesion** | Split on *Divergent Change* (different actors, disjoint state); keep together when operations share one hidden representation (`encode`/`decode`). |
| **OCP / DIP vs. YAGNI** | Add an interface at volatile I/O or third-party boundaries, or with 2+ concrete implementations. Use concrete types for single-implementation internal classes. |
| **Design patterns vs. KISS** | Start with the simplest primitive (function, discriminated union/`enum`, plain struct/module); escalate to a pattern only when its forces exist. |
| **Immutability vs. performance** | Default immutable across boundaries; use localized mutation inside a function/builder for $O(n)$ building or measured hot loops, returning an immutable result. |
| **Existing conventions vs. textbook ideal** | Project-local `AGENTS.md`, ADRs, and CI gates override stylistic defaults here. Match neighbors in local edits—never replicating security bugs, swallowed errors, or unchecked boundaries—and apply stricter ideals at new boundaries or explicit refactors. |
| **Rigor vs. context** | Match depth to lifespan: one-off scripts and spikes get naming, error-handling, and readability without DI/layering; long-lived services and shared libraries get full boundary discipline. |

## Self-check before finishing

Review the full diff (`git diff` or equivalent) after your final edit; fix every "no" before reporting done.

1. **Fit & precedence**: Do names, locations, error paths, and idioms honor project-local rules, match neighbors, and reuse existing helpers/types/terms?
2. **On task & clean**: Is every changed line required, with root causes fixed (not masked) and zero debug output, unused symbols, unreported stubs, history comments, or weakened configs/suppressions?
3. **Earned abstractions**: Does each new interface, wrapper, layer, or pattern sit at a real I/O boundary or serve 2+ implementations, with an interface simpler than its body?
4. **Boundaries & security**: Is untrusted input parsed once at ingress, are SQL/shell/HTML sinks parameterized, are authz checks enforced, and is domain logic free of raw SDK types and ambient mutable state?
5. **Reliability & scaling**: Does every external I/O call have an explicit timeout, is network I/O outside DB transactions, are queries batched/bounded, and are errors logged-or-rethrown without secrets?
6. **Errors**: Does every error path recover meaningfully or propagate with operation context and original cause?
7. **Readability**: Is each new function clear without reading its callees—flat flow, domain names, parameters within threshold—with affected comments updated?
8. **Verified**: Did relevant tests, type-checks, and linters pass **after the final edit** (with >0 relevant tests executing), and are any unrun checks or explicit assumptions reported?
