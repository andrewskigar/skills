# Value Object

> A Value Object is a small, immutable domain object defined entirely by its attributes rather than by a persistent identity — two instances with the same values (e.g. two `Money(1000, "USD")` or two `DateRange(Jan 1, Jan 31)`) are equal and interchangeable. Value Objects eliminate *Primitive Obsession* by encapsulating domain invariants, units, and cohesive operations directly on the type, while immutability prevents aliasing bugs and makes values safe to share freely.

## Origin & definitions

- **Fowler (PoEAA & bliki):**
  - Fowler, *Patterns of Enterprise Application Architecture* (2002), Ch. 18 "Base Patterns", **Value Object** (and the companion **Money** pattern): "A small simple object, like money or a date range, whose equality isn't based on identity."
  - Fowler bliki, "ValueObject" (`martinfowler.com/bliki/ValueObject.html`): emphasizes value-based equality and **immutability** to avoid aliasing bugs (two references sharing one mutable object where changing one silently changes the other). Notes that some earlier J2EE literature misused "Value Object" to mean **Data Transfer Object (DTO)** — Fowler explicitly distinguishes them (DTOs exist to serialize data across process boundaries; Value Objects model domain concepts with value equality and behavior).
- **Evans (DDD):**
  - Evans, *Domain-Driven Design* (2003), Ch. 5 "A Model Expressed in Software", **Value Objects**: objects that describe some characteristic or attribute of a domain thing, with **no conceptual identity**. They answer *what*, not *who*.
  - Key properties (Evans Ch. 5): **no identity** (unlike Entities), **immutable** (to "change" an attribute, replace the whole Value Object with a new one), **interchangeable** when attributes match, **freely shareable/copyable**, and **composable** (Value Objects can contain other Value Objects, and can even hold references to Entities).
- **Intent (synthesized from Evans & Fowler):** represent a descriptive domain concept as an immutable, self-validating object with structural (attribute-based) equality, keeping domain rules and units attached to the data *(author's synthesis)*.
- **Participants / structure:**
  - `ValueObject` — immutable type holding one or more attributes, enforcing invariants on construction (often via a validated constructor or named factory), implementing value equality (`equals` / `==`) and hashing (if used as map keys), and exposing side-effect-free domain operations that return new `ValueObject` instances.
  - `Client` / `Entity` — holds and replaces `ValueObject`s rather than mutating them in place.
- **Applicability (Evans Ch. 5; Fowler PoEAA):** whenever a concept is measured, quantified, or described (money, dates/ranges, coordinates, email addresses, quantities with units, colors, postal addresses), whenever primitive types invite unit/order mix-ups (*Primitive Obsession*, Fowler *Refactoring* Ch. 3), and whenever tracking unique identity adds complexity without domain meaning.

## Why it matters

- Eliminates **Primitive Obsession** (Fowler, *Refactoring* Ch. 3): you cannot accidentally add `USD` to `EUR`, pass a `userId` where an `email` is expected, or mix meters and feet.
- Enforces **invariants once at construction** ("parse, don't validate"): once a `DateRange` (`start <= end`) or `EmailAddress` exists, downstream code never has to re-validate it.
- Prevents **aliasing bugs** through [immutability](../architecture/immutability.md) (Fowler PoEAA Ch. 18; Bloch, *Effective Java* Item 17 "Minimize mutability").
- Increases **[cohesion](../architecture/cohesion.md)** by housing domain operations (`money.add(other)`, `range.overlaps(other)`) alongside the data they operate on instead of scattering utility functions across services.
- Avoids **Entity overuse** (Evans Ch. 5): reduces unnecessary surrogate IDs, lifecycle tracking, and ORM complexity.

## Heuristics / actionable rules

1. **Always make Value Objects immutable** (Evans Ch. 5; Fowler PoEAA Ch. 18; [immutability](../architecture/immutability.md)) — including defensive copies of any mutable collections/arrays passed in or returned.
2. **Enforce all invariants at construction** (constructor or named [factory method](factory-method.md)) so an invalid Value Object can never exist in memory.
3. **Implement value equality (and consistent hashing)** across all significant attributes — never rely on default reference equality in languages where objects compare by pointer/reference.
4. **Return new instances from operations** (`money.add(other) -> Money`), never mutate `this` (Evans Ch. 5: "side-effect-free functions").
5. **Do not confuse Value Objects with DTOs** (Fowler bliki): DTOs are dumb serialization bags for boundaries; Value Objects carry domain invariants and behavior.
6. **Whole-value granularity:** group attributes that only make sense together (`amount` + `currency`, `start` + `end`, `lat` + `lon`) rather than passing them as separate primitives (Ward Cunningham's "Whole Value" concept, cited in Evans Ch. 5).

## Smells & violations

- Functions taking `amount: number, currency: string` or `startDate: Date, endDate: Date` as loose pairs everywhere (*Primitive Obsession* / *Data Clumps*, Fowler *Refactoring* Ch. 3).
- Repeated validation (`if (!email.includes("@"))`) duplicated across controllers, services, and repositories.
- A "Value Object" with public setters (`money.setAmount(50)`) — invites aliasing bugs.
- Giving a Value Object a database primary key `id` and mutating it in place when it has no independent lifecycle (Entity overuse, Evans Ch. 5).
- Comparing Value Objects with reference equality (`===` in JS/TS or PHP) when they are distinct instances with identical fields.

## Trade-offs, limits & counter-arguments

- **Allocation & GC pressure:** creating a new instance on every transformation can allocate heavily in tight inner loops (e.g. physics/graphics math — though value types/structs in Go and Rust avoid heap allocation entirely).
- **ORM / persistence friction:** mapping embedded Value Objects to relational columns requires embedded/composite mappings or serialization (Evans Ch. 5 notes persistence mapping as a pragmatic trade-off).
- **Over-wrapping trivial primitives:** wrapping every single string or integer (`FirstName`, `PageNumber`, `RetryCount`) when there are no invariants, units, or confusion risks adds boilerplate without value (Ousterhout, *A Philosophy of Software Design*, Ch. 4 — see [deep modules](../architecture/deep-modules-and-complexity.md)).

## When NOT to use

- The concept has a **continuous identity and lifecycle** that matters even when all its attributes change (e.g. a `Customer` or `Order`) — model it as an **Entity** (Evans Ch. 5).
- The object is purely a **wire/API transport shape** with no domain behavior — that is a **DTO**, not a Value Object (Fowler bliki).
- A bare primitive has no invariants, no units, and no ambiguity in its local scope (e.g. a loop counter or private helper index).
- Hot-path numeric computation in GC'd languages where profiling proves object allocation is a real bottleneck.

## Example

```ts
// Bad: Primitive Obsession — currency mismatches and negative/float rounding bugs everywhere
function addPrices(a: number, curA: string, b: number, curB: string): number {
  return a + b; // silently adds USD to EUR!
}

// Good: Immutable, self-validating Value Object with value equality & domain operations
class Money {
  private constructor(readonly cents: bigint, readonly currency: string) {
    Object.freeze(this);
  }

  static of(cents: bigint, currency: string): Money {
    if (!/^[A-Z]{3}$/.test(currency)) throw new RangeError(`Invalid currency: ${currency}`);
    return new Money(cents, currency);
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
    return new Money(this.cents + other.cents, this.currency);
  }

  equals(other: Money): boolean {
    return this.cents === other.cents && this.currency === other.currency;
  }
}
```

## Language notes

- **PHP:** PHP 8.2+ **`readonly class`** (and PHP 8.1 `readonly` properties) make immutable Value Objects concise. Note that `==` compares object properties structurally in PHP while `===` compares identity, so an explicit `equals(self $other): bool` method is still good practice for clarity and custom normalization (e.g. case-insensitive email).
- **JavaScript/TypeScript:** JS has no operator overloading or built-in value equality for objects (`{ a: 1 } === { a: 1 }` is `false`, and `Set`/`Map` key objects by reference). Value Objects therefore need an explicit `.equals()` method and `readonly` fields (plus `Object.freeze` if runtime immutability is required). For lightweight single-primitive safety with zero runtime overhead, TS **branded types** (`type Email = string & { readonly __brand: "Email" }`) are a common complement when no methods are needed.
- **Go:** **value-receiver structs** passed by value (not pointer) are natural, stack-allocated Value Objects, and comparable structs support `==` and map keys automatically. Because Go structs have zero values and exported fields are mutable, keep fields unexported and provide a `NewX(...) (X, error)` constructor when invariants must be enforced.
- **Python:** **`@dataclass(frozen=True)`** (PEP 557) automatically generates immutability, structural `__eq__`, and `__hash__` (suitable for `dict` keys and `set`s), with invariant checks in `__post_init__`.
- **Rust:** **structs and newtypes** (`#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]`) give zero-cost, stack-allocated Value Objects with compiler-derived value equality and immutability by default. Keep fields private and expose `TryFrom` / `new(...) -> Result<Self, E>` to enforce invariants (Rust API Guidelines C-CTOR, C-COMMON-TRAITS).

## Related topics

- [factory-method.md](factory-method.md) — named factories (`Money.fromCents`, `Email.parse`) are the standard validated entry points for Value Objects.
- [builder.md](builder.md) — constructs complex immutable Value Objects with many optional attributes.
- [null-object.md](null-object.md) — a Special Case value (e.g. `Money.ZERO`, `DateRange.EMPTY`) is often a constant Value Object.
- [specification.md](specification.md) — domain predicates often operate over Value Objects.
- Principles: [immutability](../architecture/immutability.md), [cohesion](../architecture/cohesion.md), [deep modules](../architecture/deep-modules-and-complexity.md), [naming](../foundations/naming.md).

## Skill seeds

### Candidate rules
- Replace recurring primitive pairs/clusters (`amount`+`currency`, `start`+`end`, `lat`+`lon`) and domain-constrained strings (email, SKU, IBAN) with immutable Value Objects.
- Make every Value Object immutable (no setters; copy mutable inputs/outputs) and enforce all invariants on construction.
- Implement explicit value equality (`.equals()` / `__eq__` / `PartialEq`) on Value Objects rather than relying on reference equality.
- Keep Value Objects distinct from Entities (no surrogate ID or mutable lifecycle) and from DTOs (Value Objects carry invariants and domain behavior).
- Use language-native immutable value constructs (`readonly class` in PHP 8.2+, `@dataclass(frozen=True)` in Python, unexported-field value structs in Go, newtype structs with `#[derive(PartialEq, Eq)]` in Rust).

### Review checklist
- Does this concept lack an independent identity and lifecycle (answering *what*, not *who*)?
- Is it strictly immutable, including any collections it wraps?
- Are all invariants enforced at construction so invalid instances cannot exist?
- Is equality based on attributes rather than object reference?
- Are related domain operations (formatting, arithmetic, overlap checks) colocated on the Value Object?

### Conflicts / tensions
- Domain safety and expressiveness vs. boilerplate / over-wrapping trivial primitives ([deep modules](../architecture/deep-modules-and-complexity.md)).
- Immutability and allocation vs. hot-loop performance in GC'd languages ([immutability](../architecture/immutability.md)).

## References

- Evans, E. (2003). *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Addison-Wesley. Ch. 5 "A Model Expressed in Software" (Value Objects).
- Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Addison-Wesley. Ch. 18 "Base Patterns" (Value Object, Money).
- Fowler, M. (2016). "ValueObject". martinfowler.com bliki. https://martinfowler.com/bliki/ValueObject.html
- Fowler, M. (2018). *Refactoring*, 2nd ed. Addison-Wesley. Ch. 3 "Bad Smells in Code" (Primitive Obsession, Data Clumps).
- Bloch, J. (2018). *Effective Java*, 3rd ed. Addison-Wesley. Item 17 "Minimize mutability".
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- Smith, E. V. (2017). PEP 557 – Data Classes. https://peps.python.org/pep-0557/
- PHP Manual, "Readonly classes". https://www.php.net/manual/en/language.oop5.basic.php#language.oop5.basic.class.readonly
- Rust API Guidelines, C-CTOR, C-COMMON-TRAITS. https://rust-lang.github.io/api-guidelines/
