# Facade

> Facade provides a unified, higher-level interface to a set of interfaces in a subsystem, making the common use cases simple while shielding clients from internal wiring and class structure. Unlike Adapter (which makes one existing interface match another), Facade defines a *new*, simpler interface over multiple collaborating components — and is a classic way to create a **deep module** that hides complexity behind a small surface.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 4 "Structural Patterns", Facade.
- **Intent (GoF):** "Provide a unified interface to a set of interfaces in a subsystem. Facade defines a higher-level interface that makes the subsystem easier to use."
- **Participants / structure (GoF):**
  - `Facade` — knows which subsystem classes are responsible for a request and delegates client requests to the appropriate subsystem objects.
  - `Subsystem classes` — implement subsystem functionality, handle work assigned by `Facade`, and have **no knowledge of the facade** (no references back to it).
- **Applicability (GoF, paraphrased):** you want to provide a simple interface to a complex subsystem that has grown many small classes; there are many dependencies between clients and implementation classes of an abstraction (decoupling them improves independence and portability); you want to layer your subsystems, using a facade as the entry point to each level.
- **Implementation notes (GoF):** clients that need advanced control can still access subsystem classes directly if the subsystem is public; alternatively, hiding subsystem classes behind module/package privacy makes the facade the *only* entry point, further reducing coupling.
- **Related architectural concepts:** Parnas (1972) information hiding; Ousterhout (*A Philosophy of Software Design*, Ch. 4) **deep modules** (simple interface hiding substantial implementation); Evans (*Domain-Driven Design*, Ch. 14) **Anti-Corruption Layer** (often uses a Facade to simplify a foreign subsystem).

## Why it matters

- Cuts **coupling** between callers and subsystem internals: clients depend on one facade instead of N collaborating classes ([coupling](../architecture/coupling.md), [Law of Demeter](../architecture/law-of-demeter.md)).
- Eliminates **duplicated orchestration** (initializing 5 objects in the right sequence across every caller).
- Establishes clear **layer/package boundaries** so internal subsystem refactorings don't ripple out to callers (Parnas 1972; [deep modules](../architecture/deep-modules-and-complexity.md)).

## Heuristics / actionable rules

1. **Hide real orchestration complexity:** a good facade coordinates multiple subsystem objects or enforces a workflow; if it merely forwards every method of one class unchanged, it is a shallow pass-through (Ousterhout Ch. 4 & Ch. 7).
2. **Keep the subsystem unaware of the facade** (GoF): dependencies point strictly `Client -> Facade -> Subsystem`, never `Subsystem -> Facade`.
3. **Keep facades cohesive, not God Objects:** if a facade grows dozens of unrelated methods, split it into role-specific facades by use case or subsystem boundary ([cohesion](../architecture/cohesion.md), Interface Segregation in [SOLID](../architecture/solid.md)).
4. **Decide explicitly whether subsystem classes are private or escape-hatched:** in most application boundaries, keeping subsystem internals package-private prevents callers from bypassing invariants *(author's synthesis)*.
5. **Prefer plain module exports over a `FooFacade` class** in languages where modules/packages already serve as namespaces (Go, Python, JS/TS, Rust) *(author's synthesis)*.

## Smells & violations

- **God Facade:** a single `AppFacade` or `ServiceManager` with 40 methods touching every domain concept — low [cohesion](../architecture/cohesion.md).
- **Pass-through facade:** a facade whose methods are 1-line forwards to a single underlying object with identical signatures (Ousterhout's "pass-through methods", *A Philosophy of Software Design*, Ch. 7).
- **Cyclic dependency:** subsystem classes importing or calling back into the facade.
- **Bypassed invariants:** callers reaching past the facade into internal subsystem objects when the facade was meant to enforce ordering/transactions.
- **Laravel-style static "Facades" confusion:** note that Laravel's `Facade` is actually a **static Service Locator / Proxy** to a DI container binding, not the GoF Facade pattern *(author's synthesis)*.

## Trade-offs, limits & counter-arguments

- **Over-simplification / leaky escape hatches:** if advanced callers constantly need options the facade doesn't expose, the facade either bloats into a mirror of the subsystem or forces callers to bypass it.
- **Indirection cost:** wrapping an already simple 1–2 class subsystem adds a layer without reducing cognitive load.
- **God-object gravity:** facades tend to accumulate unrelated convenience methods over time unless bounded by a clear domain concept.

## When NOT to use

- The "subsystem" is a single class with a clean API — calling it directly is simpler.
- You need to **conform to an existing interface** expected by a client ([adapter](adapter.md)) rather than invent a simpler new one.
- You need to **add composable behavior** to an existing interface ([decorator](decorator.md)).
- Callers genuinely need fine-grained control over every subsystem detail and there is no common high-level workflow.

## Example

```ts
// Bad: every caller orchestrates 4 subsystem classes in the exact right order
const parsed = parser.parse(rawOrder);
const validated = validator.check(parsed);
const priced = pricer.calculate(validated, taxTable);
await warehouse.reserve(priced.items);
await ledger.record(priced);

// Good: Facade exposes one cohesive, high-level operation hiding subsystem wiring
class OrderCheckoutFacade {
  constructor(
    private readonly parser: OrderParser,
    private readonly validator: OrderValidator,
    private readonly pricer: OrderPricer,
    private readonly warehouse: Warehouse,
    private readonly ledger: Ledger,
  ) {}

  async placeOrder(rawOrder: RawOrder): Promise<OrderReceipt> {
    const validated = this.validator.check(this.parser.parse(rawOrder));
    const priced = this.pricer.calculate(validated);
    await this.warehouse.reserve(priced.items);
    return this.ledger.record(priced);
  }
}
```

## Language notes

- **PHP:** classes/namespaces provide facades for subsystems. Distinguish GoF Facade from **Laravel Facades**, which use `__callStatic` to resolve services from a container (a static service locator, not a subsystem simplifier).
- **JavaScript/TypeScript:** an **ES module entry point** (`index.ts` / package `exports` in `package.json`) is the idiomatic Facade — exporting only high-level functions/types while keeping internal modules unexported. Avoid creating a stateless `FooFacade` class when exported functions suffice.
- **Go:** **packages** are Go's primary Facade mechanism: export a small set of high-level functions/types from the package while keeping helper types unexported (lowercase) or inside `internal/`. *Effective Go* emphasizes clean, minimal package APIs.
- **Python:** a package's `__init__.py` (with `__all__`) or a top-level module function (e.g. `requests.get`, `json.loads` hiding `JSONDecoder`) is the idiomatic Facade; a dedicated `Facade` class is rarely needed unless holding configured subsystem instances.
- **Rust:** **module/crate visibility** (`pub` vs. private, `pub(crate)`, and re-exports in `lib.rs`) acts as a compile-time-enforced Facade. A `struct` Facade is used when state or configured handles (pools, clients) must be owned together.

## Related topics

- **GoF Structural Wrapper distinctions:**
  - **Facade** defines a *new, simplified* interface over a *subsystem* of multiple objects.
  - **[Adapter](adapter.md)** converts one existing interface to match another expected interface (usually 1:1).
  - **[Decorator](decorator.md)** keeps the same interface and adds composable responsibilities.
  - **[Proxy](proxy.md)** keeps the same interface and controls access to one subject.
- [abstract-factory.md](abstract-factory.md) — GoF: can be used with Facade to provide an interface for creating subsystem objects in a subsystem-independent way.
- **Mediator** (GoF): Mediator coordinates bidirectional communication among peers; Facade provides a unidirectional simplified entry point to a subsystem (GoF).
- Principles: [deep modules](../architecture/deep-modules-and-complexity.md), [coupling](../architecture/coupling.md), [cohesion](../architecture/cohesion.md), [Law of Demeter](../architecture/law-of-demeter.md), [SOLID](../architecture/solid.md).

## Skill seeds

### Candidate rules
- Introduce a Facade when callers repeatedly orchestrate 3+ subsystem components in a fixed sequence or couple to subsystem internals.
- Keep subsystem components completely unaware of the Facade (no reverse references).
- Prefer module/package-level public exports over a stateless `*Facade` class in JS/TS, Go, Python, and Rust.
- Split a Facade when it accumulates unrelated responsibilities across multiple domain concepts.
- Never write a pass-through Facade that merely forwards every method of a single class with identical signatures.

### Review checklist
- Does the Facade hide genuine multi-component coordination or invariants (making the module deeper)?
- Are subsystem classes free of references back to the Facade?
- Are subsystem internals restricted (unexported/`internal`/private) where callers shouldn't bypass the Facade?
- Is the Facade cohesive around one workflow or boundary rather than becoming a God Object?
- Could a module entry point replace a Facade class?

### Conflicts / tensions
- Simplified surface ([deep modules](../architecture/deep-modules-and-complexity.md)) vs. power-user flexibility and avoiding God Facades ([cohesion](../architecture/cohesion.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 4, Facade.
- Parnas, D. L. (1972). "On the Criteria To Be Used in Decomposing Systems into Modules". *Communications of the ACM*, 15(12), 1053–1058. https://doi.org/10.1145/361598.361623
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4 "Modules Should Be Deep", Ch. 7 "Different Layer, Different Abstraction".
- Evans, E. (2003). *Domain-Driven Design*. Addison-Wesley. Ch. 14 "Maintaining Model Integrity".
- The Go Authors. *Effective Go*. https://go.dev/doc/effective_go
