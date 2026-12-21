# Software Engineering Research Base

A primary-source research base covering code quality, clean code, architectural integrity, and core software design patterns. Designed to be distilled into general and language-specific AI-agent skills (PHP, JavaScript/TypeScript, Go, Python, Rust).

Every topic file follows a consistent structure: **Origin & definitions**, **Why it matters**, **Heuristics / actionable rules**, **Smells & violations**, **Trade-offs, limits & counter-arguments** (plus **When NOT to use** for patterns), **Example** (TypeScript-like pseudocode), **Language notes**, **Related topics**, **Skill seeds** (candidate rules, review checklist, conflicts/tensions), and **References**. Claims not directly attributable to a primary source are marked *(author's synthesis)*.

See [sources.md](sources.md) for the master bibliography.

---

## Foundations (`foundations/`)

Core code-level craftsmanship, clarity, error handling, and refactoring discipline.

| Topic | File | Core Focus |
| --- | --- | --- |
| Naming | [naming.md](foundations/naming.md) | Intention-revealing names, scope-length proportionality, domain vocabulary |
| Functions & Methods | [functions-and-methods.md](foundations/functions-and-methods.md) | Function size, abstraction levels, arguments, CQS, *Clean Code* vs. *APOSD* |
| Comments & Documentation | [comments-and-documentation.md](foundations/comments-and-documentation.md) | *Clean Code* minimalism vs. Ousterhout's interface/why comments |
| Error Handling | [error-handling.md](foundations/error-handling.md) | Design by Contract, defensive barricades, fail-fast, define errors out of existence |
| Code Smells & Refactoring | [code-smells-and-refactoring.md](foundations/code-smells-and-refactoring.md) | Fowler & Beck's 24-smell catalog and small-step refactoring discipline |
| DRY, YAGNI & KISS | [dry-yagni-kiss.md](foundations/dry-yagni-kiss.md) | Knowledge vs. code duplication, Rule of Three, speculative generality, wrong abstractions |
| Separation of Concerns & Information Hiding | [separation-of-concerns-and-information-hiding.md](foundations/separation-of-concerns-and-information-hiding.md) | Dijkstra EWD447, Parnas 1972 KWIC decomposition, encapsulation, information leakage |
| Control-Flow Complexity & Readability | [complexity-and-control-flow.md](foundations/complexity-and-control-flow.md) | Cyclomatic vs. Cognitive Complexity, guard clauses, shallow nesting, named predicates |
| Testing & Testability | [testing-and-testability.md](foundations/testing-and-testability.md) | Behavior-first tests, Meszaros test doubles, fakes over mocks, seams, Test Pyramid |
| Security Baseline | [security-baseline.md](foundations/security-baseline.md) | Parameterized queries/commands, output encoding, object-level authz, secrets, SSRF/traversal |
| Logging & Observability | [logging-and-observability.md](foundations/logging-and-observability.md) | Structured logging, log-or-rethrow, log levels, correlation IDs, PII hygiene |
| Performance Hygiene | [performance-hygiene.md](foundations/performance-hygiene.md) | Avoiding N+1 queries, accidental $O(n^2)$, unbounded loads, measure before micro-tuning |

---

## Architecture Principles (`architecture/`)

Structural integrity, modularity, dependency management, and how competing principles trade off.

| Topic | File | Core Focus |
| --- | --- | --- |
| Coupling | [coupling.md](architecture/coupling.md) | Structured Design coupling taxonomy, connascence, temporal & afferent/efferent coupling |
| Cohesion | [cohesion.md](architecture/cohesion.md) | Seven cohesion levels, relation to SRP/CCP, LCOM metric |
| Law of Demeter | [law-of-demeter.md](architecture/law-of-demeter.md) | Class/object forms, Tell-Don't-Ask, train wrecks vs. data structures, Fowler's critique |
| Composition over Inheritance | [composition-over-inheritance.md](architecture/composition-over-inheritance.md) | White-box vs. black-box reuse, fragile base class problem, delegation, traits/mixins |
| Immutability | [immutability.md](architecture/immutability.md) | Minimizing mutability, defensive copying, value semantics, Functional Core / Imperative Shell |
| SOLID Principles | [solid.md](architecture/solid.md) | SRP, OCP (Meyer vs. Martin), LSP (Liskov & Wing), ISP, DIP, and major critiques |
| Deep Modules & Complexity | [deep-modules-and-complexity.md](architecture/deep-modules-and-complexity.md) | Ousterhout's complexity model, deep vs. shallow modules, strategic vs. tactical programming |
| Type-Driven Design & Boundary Parsing | [type-driven-design-and-boundary-parsing.md](architecture/type-driven-design-and-boundary-parsing.md) | Make illegal states unrepresentable, Parse Don't Validate, sum types, boundary barricades |
| Component Architecture & Boundaries | [component-architecture-and-boundaries.md](architecture/component-architecture-and-boundaries.md) | Clean Architecture ADP/CCP/SDP/SAP, $C_a$/$C_e$/$I$, Hexagonal Ports & Adapters, Bounded Contexts |
| Concurrency & Reliability | [concurrency-and-reliability.md](architecture/concurrency-and-reliability.md) | Timeouts, cancellation, structured concurrency, idempotency, retries, resource cleanup |
| Evolution & Backward Compatibility | [evolution-and-backward-compatibility.md](architecture/evolution-and-backward-compatibility.md) | Hyrum's Law, Postel's Law vs. RFC 9413, Expand-and-Contract, additive-first evolution |
| Principle Conflicts | [principle-conflicts.md](architecture/principle-conflicts.md) | Decision guide for 7 recurring tensions (DRY vs. coupling, LoD vs. fluent APIs, etc.) |

---

## Design Patterns (`patterns/`)

20 core GoF and enterprise patterns, each with an explicit **When NOT to use** section to counter over-patterning.

### Creational
- [factory-method.md](patterns/factory-method.md) — Deferring instantiation to subclasses or factory functions.
- [abstract-factory.md](patterns/abstract-factory.md) — Creating families of related objects without concrete class coupling.
- [builder.md](patterns/builder.md) — GoF Director/representation Builder vs. Bloch's *Effective Java* fluent Builder.

### Structural
- [adapter.md](patterns/adapter.md) — Bridging incompatible interfaces and isolating third-party boundaries.
- [decorator.md](patterns/decorator.md) — Composing dynamic behavior wrappers (and how they differ from Python/JS `@decorator` syntax).
- [facade.md](patterns/facade.md) — Providing a simplified, deep interface over a complex subsystem.
- [composite.md](patterns/composite.md) — Uniformly treating tree structures of leaves and composites.
- [proxy.md](patterns/proxy.md) — Controlling access, laziness, caching, or remote indirection behind a surrogate.

### Behavioral
- [strategy.md](patterns/strategy.md) — Interchangeable algorithms via composition or first-class functions.
- [observer-pub-sub.md](patterns/observer-pub-sub.md) — In-process GoF Observer vs. brokered Publish-Subscribe messaging.
- [command.md](patterns/command.md) — Encapsulating requests as objects for queuing, undo/redo, and auditing.
- [template-method.md](patterns/template-method.md) — Fixed algorithm skeleton with overridable hooks (Hollywood Principle) vs. Strategy.
- [state.md](patterns/state.md) — State-dependent behavior via objects, discriminated unions, or typestate.
- [chain-of-responsibility.md](patterns/chain-of-responsibility.md) — Sequential handler chains and modern bidirectional middleware pipelines.

### Domain & Enterprise
- [value-object.md](patterns/value-object.md) — Immutable, equality-by-value domain types vs. Entities and DTOs.
- [null-object.md](patterns/null-object.md) — Polymorphic Special Case objects vs. `Option`/strict nullability.
- [repository.md](patterns/repository.md) — Collection-like persistence abstraction at Aggregate Root boundaries.
- [unit-of-work.md](patterns/unit-of-work.md) — Tracking object changes and coordinating atomic persistence transactions.
- [specification.md](patterns/specification.md) — Composable business-rule predicates for validation, selection, and construction.
- [dependency-injection.md](patterns/dependency-injection.md) — Constructor/setter/interface injection, Composition Root, and Service Locator trade-offs.

---

## Turning This Research into Agent Skills

1. **Start from `Skill seeds`:** Every file ends with imperative **Candidate rules**, a yes/no **Review checklist**, and **Conflicts / tensions** linking to competing principles.
2. **Use [principle-conflicts.md](architecture/principle-conflicts.md) as a tie-breaker:** Embed its decision heuristics in general coding/review skills so agents do not apply rules mechanically (e.g., premature DRY or shallow-class proliferation).
3. **Split general vs. language-specific skills:** Pull universal rules from the main body and `Skill seeds`; pull idiomatic overrides (Go errors and implicit interfaces, Rust `Result`/`Option`/traits, Python EAFP/protocols, PHP PSRs/`readonly`, JS/TS closures and discriminated unions) from each file's **Language notes**.
4. **Preserve anti-pattern guards:** Always pair pattern guidance with its **When NOT to use** rules so agents default to the simplest idiomatic construct first.
