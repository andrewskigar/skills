# Composition over Inheritance

> "Favor object composition over class inheritance" is one of the two foundational design principles of *Design Patterns* (GoF, 1994, ch. 1). Implementation inheritance (white-box reuse) tightly couples a subclass to its superclass's internals, giving rise to the fragile base class problem and rigid compile-time hierarchies. Object composition (black-box reuse) assembles behavior by holding references to collaborators behind narrow interfaces, preserving encapsulation, supporting runtime swapping, and avoiding Liskov Substitution Principle violations.

## Origin & definitions

### Gamma, Helm, Johnson & Vlissides (GoF, 1994)
- In *Design Patterns: Elements of Reusable Object-Oriented Software* (1994, ch. 1 §1.6 "Designing for Change"), GoF contrast the two primary OO reuse mechanisms:
  - **Class inheritance ("white-box reuse")**: the internals of parent classes are often visible to subclasses; defined statically at compile time; cannot be changed at run time.
  - **Object composition ("black-box reuse")**: objects are composed via references to other objects through well-defined interfaces; internals remain hidden; collaborators can be replaced dynamically at run time.
- GoF state the principle directly: **"Favor object composition over class inheritance."** Many GoF patterns (Strategy, Decorator, Bridge, State, Proxy) exist specifically to replace static inheritance trees with runtime composition.

### The Fragile Base Class Problem
- Studied formally by Leonid Mikhajlov and Emil Sekerinski, "A Study of the Fragile Base Class Problem" (ECOOP '98, 1998): seemingly safe modifications to a base class (such as changing whether one method calls another internally — *self-use*) can silently break independently developed subclasses.
- Joshua Bloch, *Effective Java* (3rd ed., 2018, Item 18 "Favor composition over inheritance"), illustrates this with the classic `InstrumentedHashSet` example: a subclass overriding both `add` and `addAll` to count insertions double-counts because `HashSet.addAll` is internally implemented on top of `add`. Fixing it by not overriding `addAll` couples the subclass to an undocumented implementation detail.
- Bloch's companion rule (Item 19 "Design and document for inheritance or else prohibit it"): inheritance is safe within a package under one author's control, or when a superclass is explicitly designed and documented for extension (including its self-use patterns); otherwise, use composition with forwarding/wrapper classes (Decorator).

### Delegation, Mixins, and Traits
- **Delegation** (GoF ch. 1 §1.6): a receiving object forwards requests to a helper object (its delegate), making composition as powerful as inheritance for reuse without coupling to a superclass's internals.
- **Mixins / Traits**: language mechanisms for sharing reusable behavior across unrelated classes without a single-inheritance hierarchy. They avoid deep taxonomies, though unchecked mixins can still introduce name collisions, hidden state dependencies, or diamond-inheritance ambiguity if they access private host state *(author's synthesis)*.

### Connection to the Liskov Substitution Principle (LSP)
- Inheritance creates a subtype relationship in most OO languages. If subclass `B` inherits from `A` purely for code reuse — without satisfying `A`'s behavioral contract — it violates LSP (Liskov & Wing 1994; see [solid.md](./solid.md#lsp--liskov-substitution-principle)).
- Composition avoids accidental subtyping: `Stack` *has-a* `List` rather than `Stack` *is-a* `List` (preventing callers from inserting at arbitrary indices on a `Stack`, a classic LSP violation noted in Bloch Item 18).

## Why it matters
- **Preserves encapsulation**: composed objects depend only on each other's public interfaces, not on protected fields or internal self-call order.
- **Prevents combinatorial class explosion**: if a component varies along two independent axes (e.g. `Notification` × `Channel`: `UrgentEmail`, `UrgentSms`, `DigestEmail`, `DigestSms`), inheritance multiplies classes ($M \times N$), whereas composition keeps them additive ($M + N$) (GoF ch. 1; Bridge/Strategy patterns).
- **Enables runtime flexibility**: behaviors can be injected, swapped, wrapped, or tested with fakes without creating new subclasses.
- **Avoids deep, rigid hierarchies**: shallow hierarchies are easier to reason about and refactor than multi-level inheritance chains where behavior is scattered across `super` calls.

## Heuristics / actionable rules
1. **Default to composition** when reusing behavior from another class; use inheritance only for a genuine behavioral *is-a* relationship where LSP holds completely.
2. **Keep inheritance hierarchies shallow** (prefer depth ≤ 2; interface + concrete implementation is usually enough).
3. **Never inherit solely to reuse utility methods** or a subset of a parent's API (e.g. extending `ArrayList` to build a `Stack`, or extending a `BaseController` just to get `log()` and `formatDate()`).
4. **Prohibit accidental subclassing** on classes not designed for extension (e.g. `final` in PHP/Java, sealed/closed types, or documented extension points; Bloch Item 19).
5. **Model independent axes of variation via composition**: use Strategy ([../patterns/strategy.md](../patterns/strategy.md)) for swappable algorithms and Decorator ([../patterns/decorator.md](../patterns/decorator.md)) for stackable cross-cutting behaviors.
6. **Prefer interface inheritance (subtyping) over implementation inheritance (subclassing)**: sharing a contract (`implements`) is low coupling; sharing mutable state and method bodies (`extends`) is high coupling.

## Smells & violations
- **Refused Bequest** (Fowler, *Refactoring* ch. 3): a subclass overrides a parent method to throw `NotImplementedError` / `UnsupportedOperationException` or make it a no-op because it doesn't actually support that part of the parent's contract.
- **Deep inheritance trees** (3+ levels) where understanding one method requires tracing `super` calls across multiple files (high DIT in Chidamber & Kemerer 1994).
- **Combinatorial subclass names**: `CachedRetryableLoggingHttpClient`, `AsyncEncryptedFileLogger`.
- **`Base*` / `Abstract*` god classes**: `BaseService`, `BaseController`, `AbstractEntity` accumulating unrelated shared helpers.
- Subclasses accessing `protected` mutable fields of a superclass, breaking parent invariants.

## Trade-offs, limits & counter-arguments
- **Forwarding boilerplate**: wrapping an object via composition can require writing forwarding methods for every method in the interface (Bloch Item 18 notes this cost, mitigated by a reusable forwarding class or language delegation features).
- **Self-problem (late binding)**: with delegation, calls made by the delegate to `this` invoke methods on the *delegate*, not the outer wrapper, unless `this` is explicitly passed (GoF ch. 1 §1.6; Bloch Item 18's "SELF problem").
- **Legitimate inheritance**: small, closed, well-documented hierarchies with a true *is-a* relationship — such as AST node hierarchies, UI widget frameworks designed for extension, or Template Method where the base class controls an invariant skeleton — can be cleaner and more concise than manual delegation.
- **More objects at runtime**: GoF (ch. 1 §1.6) explicitly note that designs relying heavily on composition can be harder to understand from static code alone because behavior depends on how objects are wired together at runtime.

## Example
```ts
// BAD: inheritance for reuse -> combinatorial explosion & fragile base class
class HttpClient { send(req: Request): Promise<Response> { /* ... */ } }
class RetryingHttpClient extends HttpClient { /* overrides send */ }
class LoggingRetryingHttpClient extends RetryingHttpClient { /* overrides send */ }

// GOOD: composition via a shared interface (Decorator / Strategy)
interface Transport {
  send(req: Request): Promise<Response>;
}

class RetryingTransport implements Transport {
  constructor(private inner: Transport, private maxAttempts: number) {}
  async send(req: Request): Promise<Response> { /* retry loop calling this.inner.send(req) */ }
}

class LoggingTransport implements Transport {
  constructor(private inner: Transport, private logger: Logger) {}
  async send(req: Request): Promise<Response> { /* log around this.inner.send(req) */ }
}

// Composable in any order at runtime:
const client: Transport = new LoggingTransport(new RetryingTransport(new FetchTransport(), 3), logger);
```

## Language notes
- **Go**: has **no class inheritance** at all. Behavior sharing uses **struct embedding** (which provides automatic method forwarding — syntactic composition, *not* subtyping/polymorphism) combined with implicitly satisfied interfaces (*Effective Go*, "Embedding"). Note the subtle trap: embedded methods receive the *inner* struct as receiver (the SELF problem), and embedding leaks all exported methods of the inner type onto the outer struct.
- **Rust**: has **no struct inheritance**. Polymorphism and shared behavior use **traits** (with optional default method implementations) and struct composition. This structurally prevents fragile base class hierarchies while giving zero-cost static dispatch via generics (`impl Trait`) or dynamic dispatch via trait objects (`dyn Trait`).
- **PHP**: supports single inheritance (`extends`), interfaces (`implements`), and **traits** (`use TraitName`). PHP traits are compiler-assisted copy-paste (horizontal reuse); they are useful for small stateless helpers but become a fragile-base-class equivalent if traits depend on undocumented properties or methods of the host class. Marking classes `final` by default prevents accidental inheritance.
- **JavaScript / TypeScript**: supports single prototype inheritance (`extends`), but idiomatic JS/TS heavily favors object composition, higher-order functions, and structural TypeScript `interface`s. Mixin functions (`<T extends Constructor>(Base: T) => class extends Base {}`) exist but add type complexity; prefer plain composition or functions.
- **Python**: supports multiple inheritance (resolved via C3 linearization / MRO) and mixins, as well as `typing.Protocol` (PEP 544) for structural subtyping. Multiple inheritance is powerful for small stateless mixins (e.g. standard library conventions), but complex diamond hierarchies are hard to reason about — prefer composition and `Protocol`s.

## Related topics
- [coupling.md](./coupling.md) — implementation inheritance is one of the strongest forms of OO coupling.
- [solid.md](./solid.md#lsp--liskov-substitution-principle) — LSP governs when inheritance is valid.
- [../patterns/strategy.md](../patterns/strategy.md), [../patterns/decorator.md](../patterns/decorator.md) — canonical composition patterns.
- [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md) — Refused Bequest, Replace Subclass with Delegate.

## Skill seeds
### Candidate rules
- Default to composition (injecting a collaborator behind an interface) instead of `extends` when sharing implementation.
- Do not use inheritance unless the subclass is a true behavioral subtype (LSP holds for every inherited method and invariant).
- Never extend a class just to reuse utility methods or a subset of its API; extract a helper or inject a collaborator instead.
- Avoid inheritance hierarchies deeper than 2 levels unless extending a framework explicitly designed around a deeper hierarchy.
- When two or more orthogonal features need to be combined (e.g. logging + retry + caching), use composition (Decorator/Strategy) rather than subclasses.
- Do not create `Base*` / `Abstract*` classes that bundle unrelated helper methods for subclasses.

### Review checklist
- Does this subclass satisfy the full contract of its superclass (no `NotImplementedError`, no weakened invariants)?
- Could this inheritance relationship be replaced cleanly with a composed field and an interface?
- Does the subclass rely on `protected` state or internal call order (self-use) of the superclass?
- Is the hierarchy multiplying subclasses for combinations of independent features?
- In Go/PHP, does struct embedding or a trait leak unintended methods or couple to host internals?

### Conflicts / tensions
- Composition boilerplate vs. KISS (for a tiny, closed 2-class hierarchy, simple inheritance or a plain function may be simpler than full Decorator/Strategy machinery) → [principle-conflicts.md](./principle-conflicts.md#6-design-patterns-vs-kiss)

## References
- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software.* Addison-Wesley, 1994 (ch. 1 §1.6).
- Bloch, J. *Effective Java*, 3rd ed. Addison-Wesley, 2018 (ch. 4, Item 18 "Favor composition over inheritance", Item 19 "Design and document for inheritance or else prohibit it").
- Mikhajlov, L., Sekerinski, E. "A Study of the Fragile Base Class Problem." *ECOOP '98*, LNCS 1445, pp. 355–382, 1998. https://doi.org/10.1007/BFb0054099
- Liskov, B. H., Wing, J. M. "A Behavioral Notion of Subtyping." *ACM TOPLAS* 16(6):1811–1841, 1994. https://doi.org/10.1145/197320.197383
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018 (ch. 3 "Refused Bequest", ch. 12 "Replace Subclass with Delegate").
- Chidamber, S. R., Kemerer, C. F. "A Metrics Suite for Object Oriented Design." *IEEE TSE* 20(6):476–493, 1994. https://doi.org/10.1109/32.295895
- Go Authors. "Effective Go" ("Embedding"). https://go.dev/doc/effective_go#embedding
- The Rust Programming Language ("Traits: Defining Shared Behavior"). https://doc.rust-lang.org/book/ch10-02-traits.html
- PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
