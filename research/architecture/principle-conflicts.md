# Principle Conflicts & Decision Heuristics

> Software design principles are not axioms — they are forces that frequently pull in opposite directions. Treating any single principle as absolute produces pathological code: dogmatic DRY creates false coupling, dogmatic Law of Demeter creates Middle Men, dogmatic SRP fractures cohesive abstractions, and dogmatic OCP/patterns violate YAGNI and KISS. This synthesis maps seven recurring architectural tensions and provides concrete decision rules for AI coding agents *(author's synthesis grounded in the cited primary sources)*.

## Origin & definitions

- Individual principles originate in distinct eras and problem domains: Structured Design (Stevens, Myers & Constantine 1974), information hiding (Parnas 1972), OO polymorphism and patterns (GoF 1994; Martin 2002, 2008, 2017), agile simplicity (Beck 2004; Hunt & Thomas 1999/2019), and complexity management (Ousterhout 2018/2021).
- Because each principle optimizes one axis of quality (change locality, reuse, encapsulation, readability, extensibility, or performance), applying two principles simultaneously often creates a **trade-off** rather than a single "right" answer *(author's synthesis)*.

## Why it matters
- **Prevents dogmatic over-engineering**: AI agents routinely over-apply rules when prompted with checklists ("apply SOLID", "keep it DRY", "keep functions short"). Recognizing when two principles conflict prevents mechanical refactoring that worsens readability or coupling.
- **Creates consistent tie-breakers**: Explicit decision criteria let an agent choose predictably based on observable code signals (change history, boundary type, hot-path profiling) rather than style preference.

## Heuristics / actionable rules

### 1. DRY vs low coupling
- **The tension**: Extracting duplicated code into a shared helper eliminates repetition (Hunt & Thomas, *The Pragmatic Programmer*, DRY; [../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md)), but couples every caller to that shared abstraction ([coupling.md](./coupling.md)).
- **Root distinction**: Hunt & Thomas (2019, Topic 9 "DRY—The Evils of Duplication") explicitly note that DRY is about **knowledge** (single source of truth), not coincidental code similarity. Two pieces of code that *look* identical today but represent independent business rules will diverge tomorrow; forcing them together creates a tangled abstraction full of flags.
- **How an agent should decide** *(author's synthesis)*:
  - **Deduplicate** when both sites represent the *same* domain rule, wire format, or algorithm (connascence of algorithm) and *must* change together.
  - **Leave duplicated** when the two sites belong to different domain concepts, bounded contexts, or actors that may evolve independently — or when extracting requires adding boolean flags/mode parameters to handle differences.
  - **Rule of Three**: wait for a third genuine repetition before extracting a cross-module abstraction unless the knowledge is clearly a single invariant (e.g. a tax formula or protocol parser).

### 2. Law of Demeter vs fluent APIs & data structures
- **The tension**: Mechanical dot-counting (`a.b().c()`) flags both genuine train wrecks ([law-of-demeter.md](./law-of-demeter.md)) and idiomatic fluent builders, collection pipelines, or plain DTO/config navigation. Conversely, hiding every delegate creates *Middle Man* bloat (Fowler, *Refactoring* ch. 3 & 7).
- **Root distinction**: *Clean Code* (ch. 6) separates **behavioral objects** (which hide state) from **data structures** (which expose data). Fluent APIs and iterator pipelines return `this` or transform a value stream rather than reaching into hidden collaborators.
- **How an agent should decide** *(author's synthesis)*:
  - **Enforce LoD / Tell, Don't Ask** when traversing through encapsulated domain/service objects (`customer.getWallet().deduct()`) to make decisions or mutate state.
  - **Allow chaining** on plain data structures (DTOs, configs, JSON), fluent builders, and immutable collection/stream pipelines (`.filter().map()`).
  - **Prefer Remove Middle Man** when an object would otherwise accumulate trivial 1-line forwarding getters that expose no real domain operation.

### 3. Small functions vs deep modules
- **The tension**: *Clean Code* (ch. 3) advocates very short functions (often < 15 lines) that "do one thing," whereas Ousterhout (*APOSD* ch. 4 & 9; `aposd-vs-clean-code`) warns that aggressive splitting creates **shallow, conjoined methods** that scatter logic and raise cognitive load ([deep-modules-and-complexity.md](./deep-modules-and-complexity.md)).
- **How an agent should decide** *(author's synthesis)*:
  - **Extract a helper function** when the extracted unit has a **self-contained, meaningfully simpler interface** than its body (e.g., a pure transformation, a reusable predicate, or a named domain step whose caller does not need to read its implementation to understand what happens).
  - **Keep code together** in a moderately longer function (e.g. 25–60 lines of linear, well-structured steps) when splitting would require passing 4+ local variables around or force the reader to jump back and forth between conjoined private helpers just to follow one algorithm.
  - **Never extract** a 2–3 line private method used once whose name merely restates its body.

### 4. SRP vs cohesion
- **The tension**: Interpreting SRP (*Clean Architecture* ch. 7; [solid.md](./solid.md#srp--single-responsibility-principle)) as "one method per class" or "tiny classes" shatters informational cohesion ([cohesion.md](./cohesion.md)) and leaks hidden representations across modules (Ousterhout, *APOSD* ch. 5 & 9).
- **How an agent should decide** *(author's synthesis)*:
  - **Split** when a class/module serves **distinct actors/stakeholders** whose requirements change independently, or when its methods partition into disjoint clusters of fields (high LCOM / *Divergent Change*).
  - **Keep together** when multiple operations share the same hidden data representation, invariants, or domain concept (e.g. `encode` and `decode` for the same wire format; `push`/`pop`/`peek` on a collection). Splitting them creates information leakage and *Shotgun Surgery*.

### 5. OCP / DIP vs YAGNI
- **The tension**: OCP and DIP ([solid.md](./solid.md#ocp--open-closed-principle)) encourage programming to interfaces and introducing extension points so code is closed to modification; YAGNI (Beck, *Extreme Programming Explained*; [../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md)) forbids building speculative generality for hypothetical future requirements.
- **How an agent should decide** *(author's synthesis)*:
  - **Introduce an interface / port (DIP/OCP) upfront** at **external / volatile boundaries** (database, HTTP/network, filesystem, clock, randomness, payment/third-party APIs) or where 2+ concrete implementations already exist.
  - **Defer abstraction (YAGNI)** for internal domain classes with a single implementation and no I/O boundary. Do not create 1:1 `IFoo` / `FooImpl` pairs "just in case." Refactor to an interface when the second real variation arrives (Martin's own "fool me once" guidance in *ASD:PPP* ch. 9).

### 6. Design patterns vs KISS
- **The tension**: GoF patterns (Strategy, Factory, Decorator, Visitor, etc.) decouple variation cleanly, but introducing pattern machinery where a plain function, union type, or 10-line `switch` suffices violates KISS ([../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md)) and creates shallow indirection.
- **How an agent should decide** *(author's synthesis)*:
  - **Use the simplest language primitive first**: in languages with first-class functions (TS/JS, Python, Go, Rust, modern PHP), a callback or function type replaces a single-method Strategy/Command class; a discriminated union / `enum` + exhaustive `match` often replaces a small closed Visitor/State hierarchy.
  - **Introduce a named pattern** when the problem genuinely exhibits the pattern's *Applicability* forces (e.g. multiple independent callers switching on the same open set of variants, or stackable cross-cutting behaviors needing Decorator).

### 7. Immutability vs performance
- **The tension**: Immutability ([immutability.md](./immutability.md)) eliminates aliasing bugs, guarantees invariants, and simplifies reasoning, but copying large data structures on every step creates allocation/GC pressure and hurts cache locality (Bloch, *Effective Java* Item 17; Muratori 2023 critique).
- **How an agent should decide** *(author's synthesis)*:
  - **Default to immutable** for domain value objects, public APIs, configuration, and cross-module data flow.
  - **Use localized mutation** inside a function or builder when constructing large collections, processing streaming buffers, or running inside a **measured** hot loop — keeping the mutation strictly private to the function so the external interface remains pure/immutable (e.g. mutable local accumulator returned as a frozen/read-only result, or companion builders like `StringBuilder`).
  - **Never sacrifice immutability speculatively** on cold paths without profiling or an obvious algorithmic complexity issue (e.g. $O(n^2)$ copying in a loop).

## Smells & violations
- **Flag-parameter DRY**: a "shared" function taking 3 booleans to handle slightly different callers (false DRY winning over low coupling).
- **Enterprise pass-through sprawl**: `IFooService` → `FooServiceImpl` → `IFooRepository` → `FooRepositoryImpl` with 1 implementation each and zero domain logic (speculative DIP/OCP winning over YAGNI/deep modules).
- **Micro-method ping-pong**: a 30-line algorithm broken into six 5-line private methods that each take 4 parameters and are called once (dogmatic small-functions winning over deep modules).
- **Premature mutable optimization**: mutating caller-owned objects in a web request handler to "save allocations" (speculative performance winning over immutability).

## Trade-offs, limits & counter-arguments
- Context dominates: a throwaway script, a 10-year multi-team enterprise platform, and a 60fps rendering engine weigh these tensions differently. An agent should infer the project's context (existing codebase conventions, architectural boundaries, performance constraints) before picking a side *(author's synthesis)*.

## Example
```ts
// Conflict #1 (DRY vs Coupling) + #5 (OCP/DIP vs YAGNI) resolved pragmatically:
// Two independent bounded contexts have similar-looking validation today,
// but belong to different actors -> keep separate rather than forcing a coupled shared validator.
function validateBillingAddress(addr: Address): ValidationResult { /* billing rules */ }
function validateShippingAddress(addr: Address): ValidationResult { /* carrier rules */ }

// Conflict #7 (Immutability vs Performance) resolved with localized mutation:
// Pure external contract, zero O(n^2) array-spread copying inside the loop.
function indexById<T extends { id: string }>(items: readonly T[]): ReadonlyMap<string, T> {
  const map = new Map<string, T>(); // local mutation only
  for (const item of items) map.set(item.id, item);
  return map;                       // immutable view returned
}
```

## Language notes
- **Go**: Strongly biased toward KISS, deep standard-library modules, and explicit interfaces only at the consumer (YAGNI over speculative DIP). Value semantics + slices make localized mutation idiomatic.
- **Rust**: Zero-cost abstractions (`impl Trait`, iterators, ownership) dissolve several conflicts — e.g. static polymorphism avoids Muratori's virtual-dispatch cost, and exclusive `&mut` makes localized mutation safe without aliasing bugs.
- **TypeScript / JavaScript / Python**: First-class functions and structural types (`interface` / `Protocol`) let agents satisfy Strategy/DIP/ISP with minimal boilerplate, reducing the Patterns-vs-KISS tension.
- **PHP**: Strong OOP tradition makes speculative 1:1 interfaces and multi-layer pass-throughs a common hazard; prefer `final readonly` value objects, small consumer interfaces only at boundaries, and direct domain classes elsewhere.

## Related topics
- [coupling.md](./coupling.md), [cohesion.md](./cohesion.md), [law-of-demeter.md](./law-of-demeter.md), [composition-over-inheritance.md](./composition-over-inheritance.md), [immutability.md](./immutability.md), [solid.md](./solid.md), [deep-modules-and-complexity.md](./deep-modules-and-complexity.md)
- [../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md), [../foundations/functions-and-methods.md](../foundations/functions-and-methods.md), [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md)

## Skill seeds
### Candidate rules
- When two principles conflict, prefer the choice that minimizes *total cognitive load and future change blast radius* in the current codebase context.
- Prefer slight duplication over a coupled abstraction that mixes unrelated actors or requires control flags.
- Add interfaces/extension points at volatile I/O boundaries or when 2+ real implementations exist; do not add speculative 1:1 interfaces for single internal classes.
- Prefer language primitives (first-class functions, discriminated unions, plain modules) over full GoF pattern class hierarchies when they express the same variation more simply.
- Default to immutability across module boundaries; allow strictly local mutation inside a function when needed for clarity or $O(n)$ performance.
- Extract helper functions only when they create a genuinely simpler, self-contained abstraction — not to hit an arbitrary line-count target.

### Review checklist
- Did applying DRY introduce a control flag or couple two unrelated business rules?
- Did applying LoD introduce a Middle Man class of trivial forwarding getters?
- Did splitting a function or class create shallow, conjoined units that are harder to follow than the original?
- Is every newly added interface or design pattern justified by a real boundary or observed variation (not speculative)?
- If mutation was used for performance, is it confined locally without leaking mutable state across boundaries?

### Conflicts / tensions
- This file is the central cross-reference for all architectural principle tensions.

## References
- Beck, K. *Extreme Programming Explained: Embrace Change*, 2nd ed. Addison-Wesley, 2004.
- Bloch, J. *Effective Java*, 3rd ed. Addison-Wesley, 2018 (Item 17).
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018 (ch. 3, ch. 7).
- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns.* Addison-Wesley, 1994.
- Hunt, A., Thomas, D. *The Pragmatic Programmer*, 20th Anniversary ed. Addison-Wesley, 2019 (Topic 9 "DRY", Topic 29 "Decoupling").
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices.* Prentice Hall, 2002 (ch. 9).
- Martin, R. C. *Clean Code.* Prentice Hall, 2008 (ch. 3, ch. 6).
- Martin, R. C. *Clean Architecture.* Prentice Hall, 2017 (ch. 7–11).
- Muratori, C. "'Clean' Code, Horrible Performance." Computer, Enhance! (video/article critique), 2023. https://www.computerenhance.com/p/clean-code-horrible-performance
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021 (ch. 4–9).
- Ousterhout, J., Martin, R. C. "A Philosophy of Software Design vs. Clean Code" (written discussion). GitHub, 2025. https://github.com/johnousterhout/aposd-vs-clean-code
- Parnas, D. L. "On the Criteria To Be Used in Decomposing Systems into Modules." *CACM* 15(12):1053–1058, 1972. https://doi.org/10.1145/361598.361623
- Stevens, W. P., Myers, G. J., Constantine, L. L. "Structured Design." *IBM Systems Journal* 13(2):115–139, 1974. https://doi.org/10.1147/sj.132.0115
