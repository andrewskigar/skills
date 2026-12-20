# Factory Method (and factory functions)

> Factory Method (GoF) defers the choice of which concrete class to instantiate to subclasses by routing creation through an overridable method. In modern codebases the term is used loosely for any named creation function ("static factory", "factory function", `NewX` in Go). Both share one goal: callers depend on *what* they get (an interface or a well-named result), not on *how* or *which class* is constructed. The GoF inheritance-based form is rarely needed in languages where classes or functions are first-class values.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 3 "Creational Patterns", Factory Method (p. 107).
- **Intent (GoF):** "Define an interface for creating an object, but let subclasses decide which class to instantiate. Factory Method lets a class defer instantiation to subclasses." Also known as *Virtual Constructor*.
- **Participants / structure (GoF):**
  - `Product` — interface of objects the factory method creates.
  - `ConcreteProduct` — implements `Product`.
  - `Creator` — declares the factory method returning a `Product`; may provide a default; calls it from its own operations (often inside a Template Method).
  - `ConcreteCreator` — overrides the factory method to return a `ConcreteProduct`.
- **Applicability (GoF, paraphrased):** a class can't anticipate the class of objects it must create; a class wants subclasses to specify what it creates; classes delegate responsibility to one of several helper subclasses and you want to localize knowledge of which helper is the delegate.
- **Variants noted by GoF:** *parameterized* factory methods (one method, an identifier argument selects the product); connecting *parallel class hierarchies* (e.g. `Figure.createManipulator()`).
- **Related but distinct — static factory method:** Bloch, *Effective Java* 3rd ed., Item 1 "Consider static factory methods instead of constructors": a named static method returning an instance. Advantages Bloch lists include having names, not being required to create a new object each call, being able to return any subtype, and varying the returned class by input. Bloch explicitly notes this is *not* the GoF Factory Method.
- **Refactoring:** Fowler, *Refactoring* (1999) "Replace Constructor with Factory Method"; 2nd ed. (2018) Ch. 11 "Replace Constructor with Factory Function".
- **Separating construction from use:** Martin, *Clean Code* (2008), Ch. 11 "Systems" (factories as one way to keep construction out of application logic).

## Why it matters

- Removes `new ConcreteClass()` from code that should only know an abstraction → lower coupling (see [coupling](../architecture/coupling.md), Dependency Inversion in [SOLID](../architecture/solid.md)).
- Gives construction a **name** that expresses intent (`Money.fromCents(…)`, `Color.fromHex(…)`) where constructors cannot be overloaded or named.
- Centralizes validation, caching/interning, and choice of subtype in one place.
- Lets frameworks call user-supplied creation logic (the classic GoF motivation: an application framework creating documents it doesn't know).

## Heuristics / actionable rules

1. Prefer a **named factory function/static method** over the full GoF subclass hierarchy unless a framework genuinely needs subclasses to plug in creation *(author's synthesis)*.
2. Return the **narrowest useful abstraction** only when you need freedom to change the concrete type; otherwise return the concrete type (Go guidance: "accept interfaces, return structs" is a community proverb; Go Code Review Comments says producers should generally return concrete types — see Language notes).
3. Name factories by *what they mean*: `fromX`, `of`, `parse`, `create`, `newX`; reserve "factory" in class names for objects whose sole job is creation.
4. Put validation in the factory and keep the constructor private/internal when you want "parse, don't validate"-style guarantees *(author's synthesis)*.
5. A parameterized factory with a `switch` on a type code is acceptable in **one place**; if the same switch appears in several places, use polymorphism or a registry instead (Fowler 2018, smell "Repeated Switches").
6. Do not introduce a factory just to make code "testable" when dependency injection of the collaborator itself suffices (see [dependency-injection](dependency-injection.md)).

## Smells & violations

- `new Concrete…` scattered through business logic for a type that has several implementations.
- The same `switch (type)` → `new …` block duplicated in several modules.
- Constructors with boolean flags selecting behaviour (`new Shape(true, false)`) — a named factory per case reads better.
- A `XFactory` class with one method that only calls `new X()` and adds nothing (speculative generality).
- Subclass created only to override `createY()` once — a passed-in function/class would do.

## Trade-offs, limits & counter-arguments

- GoF note a cost: clients may have to subclass `Creator` just to create a particular `ConcreteProduct`.
- Each added indirection makes the code path harder to follow; Ousterhout warns against shallow classes ("classitis") that add interface without hiding complexity — *A Philosophy of Software Design*, Ch. 4 (see [deep modules](../architecture/deep-modules-and-complexity.md)).
- Static factories are harder to find in docs than constructors and (in Java) classes without public constructors can't be subclassed (Bloch Item 1 lists both as disadvantages).
- Returning an interface hides useful concrete methods from callers.

## When NOT to use

- There is exactly one implementation and no realistic prospect of more — call the constructor.
- Your language lets you pass a class or closure as a value: pass it instead of building a `Creator` subclass hierarchy.
- The "factory" just forwards arguments unchanged — it is a pass-through layer with no hidden decision.
- Object graphs wired at startup: use a composition root / DI rather than a factory per class.

## Example

```ts
// Bad: business logic chooses and constructs concrete types
function export(report: Report, kind: string) {
  const w = kind === "pdf" ? new PdfWriter(opts) : new CsvWriter(opts);
  w.write(report);
}

// Good (factory function; no subclass hierarchy needed)
type WriterFactory = (opts: Opts) => Writer;
const writers: Record<Format, WriterFactory> = {
  pdf: (o) => new PdfWriter(o),
  csv: (o) => new CsvWriter(o),
};
function exportReport(report: Report, format: Format, make = writers[format]) {
  make(opts).write(report);
}

// Good (named static factory expressing intent + validation)
class Money {
  private constructor(readonly cents: bigint, readonly currency: Currency) {}
  static fromCents(c: bigint, cur: Currency) { /* validate */ return new Money(c, cur); }
}
```

## Language notes

- **PHP:** constructors cannot be overloaded, so *named static constructors* (`Uuid::fromString()`, `DateTimeImmutable::createFromFormat()`) are the idiom; a private `__construct` enforces their use. `new $className()` with a class-string makes a class itself a factory value. PSR-17 (HTTP Factories) standardizes factory interfaces so libraries don't hard-code a PSR-7 implementation.
- **JavaScript/TypeScript:** classes are values; a factory is just a function returning an object (closures can replace classes entirely). `document.createElement(tag)` is a parameterized factory. TS cannot overload constructors meaningfully beyond signatures, so static `from…` methods are common. Use a private constructor (`private constructor`) or `#private` brand to force factory use.
- **Go:** no constructors; the idiom is a package-level `NewT(...) *T` (or `New` when the package exports one main type) — *Effective Go*, "Constructors and composite literals". Effective Go ("Generality") notes that if a type exists only to implement an interface, the constructor can return the interface and the type need not be exported (e.g. `crc32.NewIEEE`). Go Code Review Comments ("Interfaces") advises the opposite default for most producers: return concrete types and let consumers define interfaces. Prefer making the zero value useful so a factory isn't required at all (Effective Go, "Allocation with new").
- **Python:** classes are callables, so passing a class *is* passing a factory; the GoF subclass form is rarely warranted. Alternative constructors use `@classmethod` (`datetime.fromisoformat`, `dict.fromkeys`). Module-level functions are idiomatic factories.
- **Rust:** no constructors in the language; convention is an inherent associated function `new` plus named variants (`with_capacity`, `from_…`) — Rust API Guidelines C-CTOR "Constructors are static, inherent methods". Conversions should use `From`/`TryFrom` (C-CONV-TRAITS) rather than ad hoc factories. Return `Result<Self, E>` when construction can fail. Generic code can take `F: Fn() -> T` as a factory.

## Related topics

- [abstract-factory.md](abstract-factory.md) — often implemented with a set of factory methods (GoF).
- [template-method.md](template-method.md) — factory methods are usually called by template methods (GoF).
- [builder.md](builder.md) — step-by-step construction rather than one call.
- [dependency-injection.md](dependency-injection.md) — often removes the need for hand-written factories.
- [value-object.md](value-object.md) — named factories as validated entry points.
- Principles: [coupling](../architecture/coupling.md), [SOLID (OCP, DIP)](../architecture/solid.md), [deep modules](../architecture/deep-modules-and-complexity.md), [composition over inheritance](../architecture/composition-over-inheritance.md).

## Skill seeds

### Candidate rules
- Use a named factory (static method / factory function / `NewT`) when a constructor would need flags or overloading to express intent.
- Do not create a `Creator` subclass solely to override a factory method; inject a function or class value instead.
- Keep any `type → concrete class` selection in exactly one place.
- Validate inputs in the factory and make the raw constructor non-public when invariants matter.
- In Go, name constructors `NewT`/`New` and return concrete types unless the type exists only to satisfy an interface.
- In Rust, provide `new` (or `Default`) and use `From`/`TryFrom` for conversions instead of custom factory names.

### Review checklist
- Does business logic instantiate concrete classes that have (or will have) alternatives?
- Is the same creation `switch` duplicated?
- Does each factory hide a real decision (subtype choice, validation, caching), or is it a pass-through?
- Is the factory's name intention-revealing?
- Could a plain constructor or an injected function replace a factory class?

### Conflicts / tensions
- Indirection vs. simplicity/YAGNI — see [deep modules](../architecture/deep-modules-and-complexity.md).
- Returning interfaces (flexibility, DIP in [SOLID](../architecture/solid.md)) vs. returning concrete types (Go idiom, discoverability).
- Factories vs. DI containers — overlapping responsibilities ([dependency-injection](dependency-injection.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 3, Factory Method.
- Bloch, J. (2018). *Effective Java*, 3rd ed. Addison-Wesley. Item 1.
- Fowler, M. (1999). *Refactoring*. Addison-Wesley. "Replace Constructor with Factory Method". (2018) 2nd ed., Ch. 11 "Replace Constructor with Factory Function"; Ch. 3 "Repeated Switches".
- Martin, R. C. (2008). *Clean Code*. Prentice Hall. Ch. 11 "Systems".
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- The Go Authors. *Effective Go*. https://go.dev/doc/effective_go
- The Go Authors. *Go Code Review Comments*, "Interfaces". https://go.dev/wiki/CodeReviewComments
- Rust API Guidelines, C-CTOR, C-CONV-TRAITS. https://rust-lang.github.io/api-guidelines/
- PHP-FIG. PSR-17: HTTP Factories. https://www.php-fig.org/psr/psr-17/
