# Immutability & Minimizing Mutable State

> An immutable object is one whose observable state cannot change after construction. Joshua Bloch (*Effective Java*, Item 17 "Minimize mutability") codified the canonical rules for designing immutable classes in OO languages, while Eric Evans (*Domain-Driven Design*) made immutability the defining property of Value Objects. At the architectural level, confining mutation to a thin outer boundary — popularized by Gary Bernhardt as "Functional Core, Imperative Shell" — yields code that is easier to reason about, thread-safe by construction, free of aliasing bugs, and testable without mocks.

## Origin & definitions

### Bloch — "Minimize mutability" (*Effective Java*)
- Joshua Bloch, *Effective Java* (3rd ed., 2018, ch. 4, Item 17 "Minimize mutability") defines an immutable class as one whose instances cannot be modified: all information contained in an instance is fixed for its lifetime.
- Bloch's five rules for making a class immutable:
  1. Don't provide methods that modify the object's state (no mutators/setters).
  2. Ensure the class can't be extended (prevents careless or malicious subclasses from adding mutable state).
  3. Make all fields `final` (enforces non-reassignment and guarantees safe publication across threads in the Java Memory Model).
  4. Make all fields `private`.
  5. Ensure exclusive access to any mutable components: perform **defensive copies** in constructors and accessors when wrapping mutable arrays, dates, or collections.
- Bloch's practical summary: classes should be immutable unless there is a very good reason to make them mutable; if a class cannot be made immutable, limit its mutability as much as possible.

### Value Objects (Evans, Fowler)
- Eric Evans, *Domain-Driven Design* (2003, ch. 5 "Value Objects"), and Martin Fowler (*Patterns of Enterprise Application Architecture*, 2002, ch. 18 "Value Object"): objects defined by their attributes rather than identity (e.g., `Money`, `DateRange`, `EmailAddress`) should be **immutable** so they can be safely shared, compared by value, and used as map keys without aliasing bugs. See [../patterns/value-object.md](../patterns/value-object.md).

### Functional Core, Imperative Shell (Bernhardt, 2012)
- Popularized by Gary Bernhardt in his RubyConf 2012 talk "Boundaries" *(note: conference talk rather than a peer-reviewed paper, included here as the widely recognized source of the pattern name)*.
- Architectural split:
  - **Functional Core**: pure functions operating on immutable values that implement business logic and decisions — no I/O, no side effects, no shared mutable state. Testable with plain input/output assertions and zero mocks.
  - **Imperative Shell**: a thin outer layer that handles I/O (DB, HTTP, filesystem, clock), reads data, passes immutable inputs to the core, and executes the side effects/actions the core returns.
- Closely aligns with Parnas's information hiding, Martin's Clean Architecture boundaries, and Hunt & Thomas's advice against shared mutable state (*The Pragmatic Programmer*, 20th anniv. ed., 2019, Topic 34 "Shared State Is Incorrect State").

## Why it matters
- **Eliminates aliasing / action-at-a-distance bugs**: passing an immutable object to another function or storing it in two places cannot cause surprise mutations elsewhere.
- **Guaranteed invariants**: if an immutable object validates its invariants in its constructor, it remains valid for its entire lifetime — no half-initialized or corrupted states.
- **Failure atomicity** (Bloch Item 17): if an operation throws an exception while computing a new value, the original object remains untouched and consistent.
- **Inherent thread safety**: immutable objects can be shared freely across threads/coroutines without locks or data races.
- **Safe caching and hashing**: immutable objects make reliable map keys and set elements because their hash/equality cannot drift after insertion.
- **Local reasoning**: when bindings and data don't mutate, reading a function doesn't require tracking state transitions over time.

## Heuristics / actionable rules
1. **Default to immutable bindings and fields**: use `const`/`readonly`/`final` (or Rust's default immutable bindings) unless mutation is explicitly required.
2. **Make all Value Objects strictly immutable**: operations return a *new* instance (`money.add(other)` returns a new `Money`) rather than mutating `this`.
3. **Never mutate function arguments**: treat input objects and arrays as read-only; return new values instead of mutating caller-owned structures in place (unless the function's explicit contract and name say so, e.g. `sortInPlace`).
4. **Defensive-copy mutable boundaries**: when a class wraps a mutable collection or buffer passed from outside, copy it on ingress and return a copy or read-only view on egress.
5. **Isolate mutation to local scope or the imperative shell**: local mutation inside a pure function (e.g. building an array in a loop before returning it) is invisible to callers and keeps the function referentially transparent; shared mutation across boundaries is the real hazard *(author's synthesis)*.
6. **Eliminate two-phase initialization**: construct objects completely valid in one step (constructor, factory, or builder) rather than creating an empty object and calling setters.

## Smells & violations
- Functions that secretly mutate an input parameter (e.g. `array.sort()` or `obj.prop = ...` on a passed-in argument) while also returning a value.
- Value-like classes (`Money`, `Point`, `DateRange`, `Config`) with public setters.
- Objects created in an invalid state and populated via a sequence of `set*()` calls before `init()` / `validate()` (temporal coupling + mutability).
- Shared mutable caches, singletons, or module-level arrays/maps mutated from multiple places.
- Shallow immutability traps: marking a reference `const` or `final` while mutating the array/object it points to (`const arr = []; arr.push(1)`).
- Returning internal mutable collections directly from getters, allowing callers to corrupt class invariants (`order.getItems().push(invalidItem)`).

## Trade-offs, limits & counter-arguments
- **Allocation and GC / memory overhead**: creating a new copy for every single-step change on large structures can hurt latency and throughput (Bloch Item 17). Mitigations include companion mutable builders (like Java's `StringBuilder` for `String`), persistent/structural-sharing data structures, or keeping mutation strictly *local* inside a function and returning an immutable result. See [principle-conflicts.md](./principle-conflicts.md#7-immutability-vs-performance).
- **Naturally stateful entities and I/O**: long-lived entities with identity (network connections, file handles, UI DOM state, database transactions) inherently model changing state; forcing purely immutable wrappers around inherently stateful resources can add awkwardness without clarity.
- **Ergonomics in languages without structural sharing**: deeply nested immutable updates in languages without persistent collections or copy-with syntax (`{ ...a, b: { ...a.b, c: 1 } }`) can become verbose and error-prone.

## Example
```ts
// BAD: mutates input, exposes mutable internal array, allows invalid state
class Cart {
  items: LineItem[] = []; // public mutable array
  addDiscount(coupon: Coupon): void {
    coupon.used = true; // mutates caller's argument as a side effect
    this.items.forEach(i => { i.price *= 0.9; }); // mutates shared LineItems in place
  }
}

// GOOD: immutable value objects, defensive copy, pure transformation returning new state
class Money {
  constructor(readonly cents: number, readonly currency: string) {
    if (!Number.isInteger(cents)) throw new Error("Cents must be an integer");
  }
  scale(factor: number): Money {
    return new Money(Math.round(this.cents * factor), this.currency);
  }
}

class Cart {
  private readonly items: readonly LineItem[];
  constructor(items: readonly LineItem[]) {
    this.items = [...items]; // defensive copy
  }
  getItems(): readonly LineItem[] {
    return this.items; // read-only view; caller cannot push/mutate
  }
  withDiscount(factor: number): Cart {
    return new Cart(
      this.items.map(item => ({ ...item, price: item.price.scale(factor) })),
    );
  }
}
```

## Language notes
- **Rust**: bindings are **immutable by default** (`let x = 1;`); mutation requires explicit `mut`. The borrow checker enforces **aliasing XOR mutability** (either multiple shared `&T` references *or* one exclusive `&mut T` reference, never both), eliminating shared-mutable-state data races at compile time (*The Rust Programming Language*, ch. 3–4).
- **JavaScript / TypeScript**: `const` only prevents variable *reassignment*, not object mutation. TypeScript's `readonly` properties, `Readonly<T>`, `readonly T[]`, and `as const` enforce immutability at compile time (zero runtime cost). `Object.freeze()` enforces runtime immutability, but is **shallow** — nested objects remain mutable unless frozen recursively.
- **Python**: `@dataclass(frozen=True)` (PEP 557), `typing.NamedTuple`, `tuple`, and `frozenset` provide idiomatic immutable records and collections. Watch out for mutable defaults (`def f(items=[])`) and mutable fields inside a frozen dataclass (e.g. a `list` inside a frozen dataclass can still be mutated — prefer `tuple` for sequence fields).
- **PHP**: `readonly` properties (PHP 8.1) and `readonly class` (PHP 8.2) enforce write-once initialization; `DateTimeImmutable` should be preferred over mutable `DateTime`. Note that PHP arrays are copy-on-write values, but a `readonly` property holding a mutable *object* still allows mutating that inner object.
- **Go**: has no `const` for structs or slices and no `readonly` modifier. Passing structs *by value* gives callers an independent copy (immutability by value), except when the struct contains reference types (slices, maps, pointers), which still share backing data unless copied explicitly.

## Related topics
- [../patterns/value-object.md](../patterns/value-object.md) — Value Objects require immutability.
- [coupling.md](./coupling.md) — mutable globals/shared state are common coupling.
- [principle-conflicts.md](./principle-conflicts.md#7-immutability-vs-performance) — balancing immutability against allocation/GC costs.
- [../foundations/functions-and-methods.md](../foundations/functions-and-methods.md) — Command-Query Separation and avoiding side effects.

## Skill seeds
### Candidate rules
- Default to immutable bindings, fields, and classes (`const`, `readonly`, `final`, `frozen=True`); require a concrete reason to make state mutable.
- Never mutate function arguments in place unless the function is explicitly named and documented as an in-place mutator.
- Make all Value Objects (`Money`, `DateRange`, coordinates, IDs) strictly immutable and validate invariants in the constructor.
- Copy mutable collections on ingress and expose read-only views or copies on egress so callers cannot corrupt internal invariants.
- Keep business-logic calculations as pure functions over immutable data, pushing I/O and state updates to the outer shell.
- Never expose a `const`/`readonly` reference to a mutable collection without marking its element container read-only or copying it.

### Review checklist
- Does any function mutate its input parameters as an undocumented side effect?
- Are value-like types immutable, with operations returning new instances?
- Are internal arrays/maps/lists protected from external mutation (defensive copy or read-only type)?
- Is mutable state shared across threads, modules, or long-lived singletons without explicit synchronization or ownership?
- Could local mutation inside a hot loop be kept strictly private to the function while keeping the function's external contract pure?

### Conflicts / tensions
- Immutability vs. performance (allocation pressure in hot loops / large buffers) → [principle-conflicts.md](./principle-conflicts.md#7-immutability-vs-performance)

## References
- Bloch, J. *Effective Java*, 3rd ed. Addison-Wesley, 2018 (ch. 4, Item 17 "Minimize mutability").
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software.* Addison-Wesley, 2003 (ch. 5 "Value Objects").
- Fowler, M. *Patterns of Enterprise Application Architecture.* Addison-Wesley, 2002 (ch. 18 "Value Object").
- Hunt, A., Thomas, D. *The Pragmatic Programmer*, 20th Anniversary ed. Addison-Wesley, 2019 (Topic 34 "Shared State Is Incorrect State").
- Bernhardt, G. "Boundaries." Talk at RubyConf 2012. https://www.destroyallsoftware.com/talks/boundaries
- The Rust Programming Language ("Variables and Mutability", "Understanding Ownership"). https://doc.rust-lang.org/book/
- PEP 557 – Data Classes (`frozen=True`). https://peps.python.org/pep-0557/
- PHP Manual. "Readonly properties" / "Readonly classes." https://www.php.net/manual/en/language.oop5.properties.php#language.oop5.properties.readonly-properties
- MDN Web Docs. "Object.freeze()." https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze
