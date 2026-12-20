# SOLID Principles

> SOLID is an acronym coined by Michael Feathers (circa 2004) for five object-oriented design principles assembled and popularized by Robert C. Martin in his 1996 *C++ Report* articles, *Agile Software Development: Principles, Patterns, and Practices* (2002), and *Clean Architecture* (2017, ch. 7–11): **Single Responsibility (SRP)**, **Open-Closed (OCP)**, **Liskov Substitution (LSP)**, **Interface Segregation (ISP)**, and **Dependency Inversion (DIP)**. Collectively they aim to manage dependencies so software can tolerate change without cascading breakage — though dogmatic application easily produces over-abstraction, shallow pass-through layers, and performance overhead.

## Origin & definitions

Each principle has a distinct provenance; Martin synthesized them into a coherent dependency-management toolkit (*ASD:PPP* 2002, ch. 8–12; *Clean Architecture* 2017, ch. 7–11).

### SRP — Single Responsibility Principle
- **Origin**: Robert C. Martin, *ASD:PPP* (2002, ch. 8), drawing on Parnas (1972) and DeMarco/Yourdon's cohesion; sharpened in *Clean Architecture* (2017, ch. 7).
- **Definition**: Originally stated as *"A class should have one, and only one, reason to change."* Because "reason to change" was frequently misread as "a function should do only one thing," Martin clarified in *Clean Architecture* (ch. 7): **"A module should be responsible to one, and only one, actor"** — where an *actor* is a cohesive group of users or stakeholders who drive changes.
- **Example**: In *Clean Architecture* ch. 7, an `Employee` class containing `calculatePay()` (CFO/accounting), `reportHours()` (COO/operations), and `save()` (CTO/DBAs) violates SRP because three independent actors can force edits to the same class and accidentally break shared helper code (e.g. `regularHours()`).
- Closely tied to [cohesion.md](./cohesion.md).

### OCP — Open-Closed Principle
- **Origin**: Coined by Bertrand Meyer in *Object-Oriented Software Construction* (1988; 2nd ed. 1997, ch. 3): *"Software entities (classes, modules, functions, etc.) should be open for extension, but closed for modification."*
- **Meyer's original vs. Martin's polymorphic version**:
  - **Meyer (1988)** envisioned closing a class once compiled/tested and extending it via **implementation inheritance** — adding new fields or overriding methods in a subclass without touching the base class.
  - **Martin** ("The Open-Closed Principle", *C++ Report* 1996; *ASD:PPP* ch. 9; *Clean Architecture* ch. 8) shifted the mechanism from concrete inheritance to **abstract interfaces and polymorphism** (e.g. Strategy, Plugin architectures), avoiding the fragile base class problem.
- **Crucial caveat from Martin (*ASD:PPP* ch. 9)**: *"No significant program can be 100 percent closed."* Closure must be **strategic** — you choose *which* axes of change to protect against, ideally after seeing an actual change ("fool me once, shame on you; fool me twice, shame on me"), rather than speculating upfront.

### LSP — Liskov Substitution Principle
- **Origin**: Barbara Liskov's OOPSLA '87 keynote "Data Abstraction and Hierarchy" (1987 / SIGPLAN Notices 1988), formalized in Barbara H. Liskov & Jeannette M. Wing, "A Behavioral Notion of Subtyping" (*ACM TOPLAS* 16(6):1811–1841, 1994), and popularized for OO design by Martin (*C++ Report* 1996; *ASD:PPP* ch. 10; *Clean Architecture* ch. 9).
- **Definition**: Let $\phi(x)$ be a property provable about objects $x$ of type $T$. Then $\phi(y)$ should be true for objects $y$ of type $S$ where $S$ is a subtype of $T$.
- **Behavioral rules (Liskov & Wing 1994; Meyer Design by Contract)**:
  - **Preconditions** cannot be strengthened in a subtype (a subtype must accept at least everything the supertype accepts).
  - **Postconditions** cannot be weakened in a subtype (a subtype must guarantee at least everything the supertype guarantees).
  - **Invariants** of the supertype must be preserved.
  - **History constraint**: subtypes must not introduce state transitions forbidden by the supertype (e.g. making an immutable supertype mutable).
- **Classic counter-example**: `Square extends Rectangle` — mathematically a square is a rectangle, but a *mutable* `Rectangle` promises `setWidth(w)` leaves `height` unchanged; `Square` violates that behavioral contract (*ASD:PPP* ch. 10).

### ISP — Interface Segregation Principle
- **Origin**: Robert C. Martin, "The Interface Segregation Principle" (*C++ Report* 1996); *ASD:PPP* (2002, ch. 12); *Clean Architecture* (2017, ch. 10).
- **Definition**: *"Clients should not be forced to depend upon interfaces that they do not use."*
- **Core idea**: Splitting a "fat" interface into smaller, role-based interfaces ensures that a change to one client's methods does not force unrelated clients to recompile, redeploy, or implement stub/dummy methods.

### DIP — Dependency Inversion Principle
- **Origin**: Robert C. Martin, "The Dependency Inversion Principle" (*C++ Report* 1996); *ASD:PPP* (2002, ch. 11); *Clean Architecture* (2017, ch. 11).
- **Definition**:
  1. High-level modules should not depend on low-level modules. Both should depend on **abstractions**.
  2. Abstractions should not depend on details. Details should depend on abstractions.
- **Crucial detail**: The abstraction is **owned by the high-level (consumer) policy**, not merely extracted as a mirror of the low-level concrete class (`IFooService` matching `FooService` 1:1). That inversion reverses the source-code dependency arrow relative to the runtime flow of control.
- Often implemented via Dependency Injection (Fowler 2004; see [../patterns/dependency-injection.md](../patterns/dependency-injection.md)), though DIP is the *architectural principle* and DI is one *wiring mechanism*.

## Why it matters
- **Contains change blast radius**: SRP and ISP prevent unrelated stakeholders from colliding in the same files or interfaces.
- **Enables safe extension**: OCP and DIP allow adding new adapters, formats, or rules without rewriting stable core domain logic.
- **Guarantees safe polymorphism**: LSP ensures callers can trust an interface/base type without defensive `instanceof` checks.
- **Improves testability**: DIP + ISP allow testing high-level policy with small, focused test doubles instead of spinning up databases or external APIs.

## Heuristics / actionable rules
1. **SRP**: Split a module when distinct stakeholders/actors drive independent changes to it — not merely because it has more than one method.
2. **OCP**: Apply polymorphism/extension points where variation is *observed* or architecturally bounded (plugins, payment gateways, storage drivers), not speculatively on every class.
3. **LSP**: Any subtype/implementation must honor the base type's preconditions, postconditions, invariants, and error contract; if a caller needs `instanceof` or type checks to handle a specific subtype, LSP is broken.
4. **ISP**: Keep interfaces narrow and role-focused (often 1–4 methods), defined around what a specific consumer needs rather than exposing every capability of a backing service.
5. **DIP**: Domain/policy code must not import concrete volatile infrastructure (DB drivers, HTTP clients, clocks, filesystems); define the port/interface on the consumer side and wire concretions at the composition root. Stable standard-library types (like `String`, `Math`, `Date` value types) do *not* need abstract wrappers (*Clean Architecture* ch. 11).

## Smells & violations
- **SRP violation**: A class whose methods serve different teams/concerns (e.g., persistence + domain calculation + HTML rendering), causing frequent merge conflicts and *Divergent Change*.
- **OCP violation**: Repeatedly editing the same central `switch (type)` / `if-else` dispatch table across multiple files every time a new variant is added.
- **LSP violation**: Subclasses throwing `NotImplementedError` / `UnsupportedOperationException` (*Refused Bequest*), silently doing nothing, requiring stricter inputs than the parent, or callers checking `if (x instanceof SpecialSub)`.
- **ISP violation**: "God interfaces" with 10+ methods where implementations leave half empty or throw; clients importing a giant `UserService` interface just to call `findById()`.
- **DIP violation**: Core business logic calling `new PostgresClient()` or `fetch(...)` directly, or "fake DIP" where `MySqlUserRepository` has a 1:1 `IMySqlUserRepository` interface that leaks SQL-specific types into the domain.

## Trade-offs, limits & counter-arguments
- **Speculative OCP / DIP vs. YAGNI**: Wrapping every concrete class in a 1:1 interface "just in case" creates indirection, shallow pass-through layers, and navigation friction without real decoupling. See [principle-conflicts.md](./principle-conflicts.md#5-ocp--dip-vs-yagni) and Ousterhout's critique of shallow modules ([deep-modules-and-complexity.md](./deep-modules-and-complexity.md)).
- **SRP misread as "tiny classes/functions"**: Splitting a cohesive abstraction into dozens of single-method classes fractures logic and increases cognitive load. See [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion).
- **Performance critique (Muratori 2023)**: Casey Muratori ("'Clean' Code, Horrible Performance", 2023) *(critique)* demonstrated that applying polymorphic OCP/virtual dispatch and object-per-entity decomposition inside tight inner loops (e.g. game/graphics/compute kernels) destroys CPU cache locality and branch prediction, causing order-of-magnitude slowdowns compared to data-oriented switch/table designs. **Takeaway**: SOLID targets architectural boundaries and volatile business logic, not performance-critical inner loops *(author's synthesis)*.
- **Structural vs. nominal languages**: In dynamically or structurally typed languages (Python, JS/TS, Go), ISP is less about avoiding recompilation and more about keeping cognitive load, documentation, and mock setup small.

## Example
```ts
// BAD: violates DIP (concrete Stripe SDK in policy), OCP (editing for each gateway), ISP (fat interface)
class CheckoutService {
  private stripe = new StripeSdk(process.env.STRIPE_KEY!); // concrete dependency
  async checkout(order: Order, provider: "stripe" | "paypal") {
    if (provider === "stripe") { /* ... */ }
    else if (provider === "paypal") { /* ... */ }
  }
}

// GOOD: narrow consumer-owned port (ISP + DIP), extensible via polymorphism (OCP + LSP)
interface PaymentGateway {
  charge(amount: Money, token: string): Promise<Receipt>;
}

class CheckoutService {
  constructor(private gateway: PaymentGateway) {} // DIP: depends on abstraction
  async checkout(order: Order, token: string): Promise<Receipt> {
    return this.gateway.charge(order.total(), token);
  }
}
```

## Language notes
- **Go**: Implicit interfaces make **ISP** and **DIP** idiomatic and zero-ceremony: consumers declare tiny 1–2 method interfaces (`io.Reader`, `io.Writer`) right where they are used (*Effective Go*). Without class inheritance, classic **LSP** subclass traps are rarer, though interface implementations must still honor behavioral contracts (e.g., `io.Reader` return conventions).
- **Rust**: Traits express ISP and DIP cleanly (`std::io::Read`, `std::fmt::Display`); static dispatch (`impl Trait` / generics) gives OCP/DIP *without* the virtual-call performance penalty critiqued by Muratori.
- **TypeScript / JavaScript**: Structural typing lets a caller declare a narrow consumer interface (`Pick<Repo, "findById">` or `{ findById(id: string): Promise<User> }`) without modifying the concrete class. First-class functions often replace single-method Strategy/DIP interfaces (`type Clock = () => Date`).
- **Python**: `typing.Protocol` (PEP 544) supports consumer-defined ISP/DIP interfaces; callables (`Callable[[Money], Receipt]`) often replace single-method interfaces.
- **PHP**: Nominal interfaces require explicit `implements`, so keep interfaces small and role-focused (ISP) from the start; avoid 1:1 `FooInterface` mirrors for classes with no second implementation or boundary role.

## Related topics
- [coupling.md](./coupling.md) — DIP and ISP directly reduce coupling; Ca/Ce package metrics.
- [cohesion.md](./cohesion.md) — SRP as actor-driven cohesion.
- [composition-over-inheritance.md](./composition-over-inheritance.md) — LSP and avoiding fragile base classes.
- [deep-modules-and-complexity.md](./deep-modules-and-complexity.md) — counter-perspective against over-fragmentation.
- [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion), [principle-conflicts.md](./principle-conflicts.md#5-ocp--dip-vs-yagni)
- [../patterns/dependency-injection.md](../patterns/dependency-injection.md), [../patterns/strategy.md](../patterns/strategy.md)

## Skill seeds
### Candidate rules
- Do not import or instantiate volatile infrastructure (DB, HTTP, filesystem, clock, randomness) directly inside domain/business logic; depend on a narrow consumer-owned interface or callable (DIP + ISP).
- Do not create 1:1 interfaces (`IFoo` for a single concrete `Foo`) unless the type sits at an architectural/I/O boundary or has multiple real implementations.
- Never make a subtype or interface implementation throw `NotImplementedError` / `UnsupportedOperationException`, weaken postconditions, or require callers to check its concrete type with `instanceof` (LSP).
- Split fat interfaces when consumers only use a subset of methods (ISP).
- Separate code owned by different business actors/stakeholders when their changes would otherwise collide in the same module (SRP), without fracturing a single cohesive abstraction.
- Avoid virtual/polymorphic dispatch inside hot computational inner loops where data-oriented code is required for performance.

### Review checklist
- Does this module mix concerns driven by unrelated stakeholders/actors (SRP)?
- Does adding a new variant require editing existing core logic in multiple places, or is an extension point warranted (OCP)?
- Can every subtype/implementation be substituted for its base type/interface without surprising callers or needing type checks (LSP)?
- Are callers forced to depend on methods they don't use (ISP)?
- Does high-level business policy depend on concrete low-level infrastructure, or on a consumer-owned abstraction (DIP)?
- Is every introduced interface justified by a real boundary or multiple implementations (not speculative YAGNI)?

### Conflicts / tensions
- SRP vs. cohesion / deep modules → [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion)
- OCP / DIP vs. YAGNI → [principle-conflicts.md](./principle-conflicts.md#5-ocp--dip-vs-yagni)
- Polymorphic OCP vs. hot-path performance → [principle-conflicts.md](./principle-conflicts.md#7-immutability-vs-performance) (and Muratori critique above)

## References
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices.* Prentice Hall, 2002 (ch. 8–12).
- Martin, R. C. *Clean Architecture: A Craftsman's Guide to Software Structure and Design.* Prentice Hall, 2017 (ch. 7–11).
- Meyer, B. *Object-Oriented Software Construction.* Prentice Hall, 1988; 2nd ed., 1997 (ch. 3 "Modularity").
- Liskov, B. "Data Abstraction and Hierarchy." *OOPSLA '87 Addendum*, pp. 17–34, 1987 (ACM SIGPLAN Notices 23(5), May 1988). https://doi.org/10.1145/62138.62141
- Liskov, B. H., Wing, J. M. "A Behavioral Notion of Subtyping." *ACM TOPLAS* 16(6):1811–1841, 1994. https://doi.org/10.1145/197320.197383
- Fowler, M. "Inversion of Control Containers and the Dependency Injection pattern." martinfowler.com, 2004. https://martinfowler.com/articles/injection.html
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- Muratori, C. "'Clean' Code, Horrible Performance." Computer, Enhance! (video/article critique), 2023. https://www.computerenhance.com/p/clean-code-horrible-performance
- Go Authors. "Effective Go." https://go.dev/doc/effective_go
- PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
