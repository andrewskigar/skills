# Architecture Principles — Coupling, Cohesion, Composition & Law of Demeter

Load this reference when designing module/package boundaries, decomposing a feature, or diagnosing structural coupling and cohesion issues.

## Coupling (minimize & localize)
Aim for **data coupling** (passing only the values a unit needs) and avoid stronger forms:
- **Avoid common/global coupling:** Replace mutable singletons, shared module-level state, and ambient globals with explicit parameters or constructor injection.
- **Avoid control coupling:** Replace boolean/mode flags that steer internal branches with separate functions or polymorphism.
- **Avoid stamp coupling:** Pass only the narrow fields or interface a function needs instead of an entire fat context/request object.
- **Eliminate temporal coupling:** When methods must be called in a secret order (`init()` → `configure()` → `run()`), enforce order via construction, a single entry point, or compile-time typestate.
- **Weaken connascence across boundaries:** Across modules, prefer static, name-based contracts (named args, typed structs, narrow interfaces) over positional order, magic values, or duplicated algorithms (connascence of algorithm).

## Cohesion (keep related secrets together)
- **Target functional or informational cohesion:** Group functions that accomplish one clear task or operate on one hidden data representation/invariant (e.g. `encode` + `decode` for one wire format).
- **Eliminate coincidental and temporal cohesion:** Break up `utils`/`helpers` grab bags and avoid grouping unrelated steps solely because they run at the same time (e.g. a giant `startup()` mixing config, DB migrations, and cache warming—orchestrate them instead of entangling their internals).
- **Guard against information leakage:** If two modules both know the same file format, schema detail, or parsing rule, merge that secret into one *deep module* rather than splitting it for artificial brevity.

## Composition (object & functional)
- **Favor object composition over class inheritance:** Delegate varying behavior to injected collaborators or traits. Reserve inheritance for true behavioral subtyping that honors **Liskov Substitution (LSP)**—no strengthened preconditions, weakened postconditions, or `UnsupportedOperation` overrides.
- **Favor functional composition for data transformations:** Build complex logic by composing small, pure, single-purpose functions (`parse -> validate -> price -> format`) instead of stateful object graphs that mutate shared fields across steps.
- **Apply Functional Core, Imperative Shell:** Keep business rules, calculations, and state transitions in a pure, side-effect-free core (easy to test without mocks); push I/O, clocks, randomness, and persistence to a thin imperative shell at the edges.

## Law of Demeter & Tell, Don't Ask
- **Talk only to immediate collaborators** on behavioral objects: `self`, method parameters, objects constructed locally, and direct fields—avoid train wrecks (`order.getCustomer().getWallet().deduct(amount)`).
- **Tell, don't ask:** Move the decision next to the data (`order.charge(amount)`) instead of querying internal state to decide externally.
- **Know the valid exceptions:** Chaining is idiomatic on **plain data structures** (DTOs, configs, JSON), **fluent builders**, and **immutable collection/iterator pipelines** (`.filter().map()`).
- **Balance Hide Delegate vs. Remove Middle Man:** If enforcing Demeter creates a class full of trivial 1-line forwarding getters, expose the collaborator or rethink the domain boundary instead of keeping a shallow Middle Man.

## SOLID in practice (with anti-over-engineering guards)
- **SRP (Single Responsibility):** One *actor* / reason to change—not "one method per class." Split on *Divergent Change*; keep shared-representation operations together.
- **OCP (Open-Closed):** Add extension points where variation is real (I/O boundaries, plugin points, 2+ concrete variants); avoid speculative hooks.
- **LSP (Liskov Substitution):** Subtypes and interface implementations must honor the caller's behavioral contract, not just the type signature.
- **ISP (Interface Segregation):** Define narrow, consumer-owned interfaces (1–3 methods) so callers never depend on methods they don't use.
- **DIP (Dependency Inversion):** High-level domain logic depends on consumer-owned abstractions at volatile I/O boundaries; wire concrete adapters at the Composition Root.

## Control-flow complexity & readability
- **Keep cognitive complexity low with flat control flow:** Target $\le 2\text{--}3$ levels of nesting. Handle preconditions and edge cases with guard clauses and early returns so the happy path stays left-aligned, and drop redundant `else` blocks after `return`/`throw`/`continue`.
- **Name complex conditions:** Extract boolean expressions with 3+ clauses or mixed `&&`/`||` into named variables or pure predicates; prefer positive conditionals over double negatives.
- **Keep flat dispatch intact:** A readable, exhaustive `switch`/`match` has low cognitive load—avoid shattering it into shallow classes just to satisfy a cyclomatic-complexity number.

## Type-driven design & boundary parsing ("Parse, don't validate")
- **Parse once at the barricade:** Convert untrusted external input (HTTP, CLI, env, DB, webhooks) into refined domain types (Value Objects, enums, newtypes) at the boundary instead of returning `boolean` validators that discard proof and force repeated checks downstream.
- **Make illegal states unrepresentable:** Replace correlated boolean/nullable field bags (`isLoading`, `error`, `data`) with discriminated unions or algebraic enums so each variant carries only its valid fields.
- **Keep internal functions total:** Once data is parsed into valid domain types, trust those invariants inside the core without repeating shotgun null/format checks.
