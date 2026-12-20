# Null Object (and Special Case)

> Null Object replaces a `null` reference with a polymorphic stand-in object implementing the same interface with neutral, "do-nothing" or default behavior, eliminating repetitive `if (x != null)` checks across callers. Fowler generalized this as **Special Case** (e.g. `UnknownCustomer`, `MissingBillingPlan`). It shines for optional collaborators (loggers, event sinks, empty collections) where "do nothing" is genuinely valid — and is dangerous when used to silently swallow missing data or errors that callers *must* handle, especially in modern languages with non-nullable types or `Option<T>`.

## Origin & definitions

- **Woolf (Null Object) — Source:** Woolf, B. (1998), "Null Object", in Martin, Riehle, Buschmann (eds.), *Pattern Languages of Program Design 3* (PLoP 3), Addison-Wesley (originally workshopped at PLoP 1996).
  - **Intent (Woolf, paraphrased):** provide an object as a surrogate for the lack of an object of a given type, offering intelligent "do-nothing" behavior so clients do not have to check for `null` before every call.
  - **Participants / structure (Woolf):**
    - `Client` — requires a collaborator of `AbstractObject` type.
    - `AbstractObject` — declares the interface for `Client`'s collaborator.
    - `RealObject` — provides real, operational behavior.
    - `NullObject` — conforms to `AbstractObject` and implements neutral/no-op/default behavior (often a stateless singleton).
  - **Applicability (Woolf, paraphrased):** an object requires a collaborator that may be absent; clients would otherwise check for `null` repeatedly before invoking the collaborator, and the "do-nothing" / default behavior is the *same* across most callers.
- **Fowler (Special Case) — Source:**
  - Fowler, *Patterns of Enterprise Application Architecture* (2002), Ch. 18 "Base Patterns", **Special Case**: "A subclass that provides special behavior for particular cases." Fowler notes that Null Object is a specific instance of Special Case, alongside domain special cases like `UnknownCustomer` or `MissingBillingPlan` (and `NaN` / `Infinity` in floating-point arithmetic).
  - Fowler, *Refactoring* (1999), "Introduce Null Object"; broadened in 2nd ed. (2018), Ch. 10 to **"Introduce Special Case"**, observing that the same refactoring eliminates repeated checks for *any* special value (`null`, `"unknown"`, `-1`).
- **Martin (*Clean Code*):** Ch. 7 "Error Handling" ("Don't Return Null", "Don't Pass Null") recommends returning a Special Case object or an empty collection (`Collections.emptyList()`) instead of `null` so callers don't drown in null checks.

## Why it matters

- Eliminates scattered, duplicated `if (x !== null)` guard clauses across callers — reducing cyclomatic complexity and the risk of `NullPointerException` / `TypeError: Cannot read properties of null`.
- Preserves **polymorphism**: callers interact with one uniform interface (`logger.info(...)`, `discount.apply(price)`) without special-case branching.
- Centralizes the **default/absent semantics** in one named type (`NullLogger`, `GuestUser`, `NoDiscount`) instead of repeating fallback literals (`customer?.name ?? "occupant"`) in ten places (Fowler 2018, Ch. 10).

## Heuristics / actionable rules

1. **Use Null Object only when most callers want the *same* neutral/default behavior** (Woolf 1998; Fowler 2018). If different callers must react differently to absence, return an explicit `Option` / nullable type so the type system forces each caller to decide.
2. **Return empty collections, never `null`** (Martin, *Clean Code* Ch. 7; Bloch, *Effective Java* Item 54 "Return empty collections or arrays, not nulls") — an empty list/array/map is the universal, built-in Null Object.
3. **Make Null Objects stateless and immutable** (often a single shared instance like `NullLogger.INSTANCE` or `Discount.NONE`), and never allow mutation on them *(author's synthesis)*.
4. **Never use Null Object to hide genuine errors or missing required data** — silently returning a `NullUser` when a database lookup fails or an ID is invalid masks bugs and corrupts downstream state *(author's synthesis)*.
5. **If callers need to branch on absence occasionally**, provide an explicit predicate (`isUnknown` / `isMissing`) or prefer an algebraic `Option` / discriminated union over `instanceof NullObject` (Fowler 2018 Ch. 10 notes `isUnknown` as a pragmatic escape hatch when a minority of callers differ).

## Smells & violations

- The exact same `if (x == null) { return defaultVal; }` check repeated across 4+ call sites (candidate for Special Case, Fowler 2018).
- A `NullObject` silently swallowing failures (e.g. `NullPaymentGateway` accidentally wired in production, or `NullOrder` saved to the database).
- Callers checking `if (x instanceof NullLogger)` everywhere — defeats polymorphism and means absence wasn't actually uniform.
- Returning `null` for an empty list/array/string collection when `[]` or `""` works seamlessly with every loop.
- A Null Object with mutable state (shared singleton getting mutated by one caller, poisoning others).

## Trade-offs, limits & counter-arguments

- **Silent failure risk:** the biggest hazard of Null Object is turning loud, fail-fast bugs (missing config, broken lookup) into silent no-ops that surface far from the root cause (Hunt & Thomas, *The Pragmatic Programmer*, "Crash Early").
- **Modern type systems reduce the need:** Woolf (1998) and Fowler (1999) wrote when Java, C++, and Smalltalk had pervasive unchecked `null`s. In languages with **non-nullable types / strict null checks** (TypeScript `strictNullChecks`, Kotlin, Swift) or **`Option<T>`** (Rust), the compiler already prevents accidental null dereferencing — so `Option<T>` is often safer and more explicit than a Null Object for absent *data*, while Null Object remains best for optional *behavior/collaborators* (e.g. `NullLogger`, `NoOpMetrics`) *(author's synthesis)*.
- **Extra class per interface:** creating a `NullFoo` for every interface adds clutter when only one call site checks for absence.

## When NOT to use

- **Absence is an error or requires caller-specific handling** (e.g. `findUserById` not finding a user): return `Option<User>` / `User | null` / `Result` / error — do not return a fake `NullUser` that pretends the lookup succeeded.
- **Only one call site** checks for absence — a simple `if` or `??` is clearer than a new class.
- **Different callers need different fallbacks** for the missing case — polymorphism cannot express conflicting defaults.
- You are modeling a **rich state machine** where behavior changes over time rather than a fixed absent/special case: use [State](state.md).

## Example

```ts
// Bad: null checks duplicated across every caller of an optional collaborator
class OrderService {
  constructor(private readonly metrics: Metrics | null) {}
  place(order: Order) {
    if (this.metrics !== null) this.metrics.increment("orders.placed");
    // ...
    if (this.metrics !== null) this.metrics.timing("orders.ms", elapsed);
  }
}

// Good: Null Object for optional behavior (stateless, shared, no-op)
interface Metrics {
  increment(name: string): void;
  timing(name: string, ms: number): void;
}
const NoOpMetrics: Metrics = Object.freeze({
  increment() {},
  timing() {},
});

class CleanOrderService {
  constructor(private readonly metrics: Metrics = NoOpMetrics) {}
  place(order: Order) {
    this.metrics.increment("orders.placed");
    // ...
    this.metrics.timing("orders.ms", elapsed);
  }
}
```

## Language notes

- **PHP:** PSR-3 ships `Psr\Log\NullLogger` as a textbook Null Object. For absent *data*, PHP 8+'s nullable types (`?User`) and nullsafe operator (`$user?->email`) handle one-off absence cleanly; reserve Null Object / Special Case for optional behavioral collaborators or domain concepts with uniform default behavior across many call sites.
- **JavaScript/TypeScript:** with `strictNullChecks`, `T | null` / `T | undefined` plus optional chaining (`?.`) and nullish coalescing (`??`) eliminate unchecked null crashes. Still use Null Objects (often a frozen plain object literal like `NoOpLogger`) for optional behavioral dependencies so business logic isn't littered with `logger?.info(...)` everywhere.
- **Go:** **`io.Discard`** (`io.Writer` that succeeds doing nothing) and `slog.DiscardHandler` are idiomatic standard-library Null Objects. Go also encourages **making the zero value useful** (*Effective Go*, "Allocation with new") — e.g. a `nil` slice has `len == 0` and can be ranged over, and a `nil` receiver method can even act as a Null Object when designed intentionally. For absent values, Go's comma-ok `(T, bool)` idiom is preferred over fake sentinel objects.
- **Python:** `logging.NullHandler` is a standard-library Null Object. For absent data, `T | None` (with type checkers like mypy/pyright) is idiomatic; for empty collections, return `()` or `[]` instead of `None`.
- **Rust:** Rust has **no `null` reference**; **`Option<T>`** forces explicit handling of absence at compile time and is the default for absent data (*The Rust Programming Language*, Ch. 6). Null Object is therefore *not* used to avoid null-pointer exceptions, but **no-op trait implementations** (e.g. `std::io::sink()` implementing `Write`, `std::io::empty()` implementing `Read`, or a zero-sized `struct NoopTracer; impl Tracer for NoopTracer {}`) are idiomatic, zero-cost Null Objects for optional behavioral collaborators.

## Related topics

- [strategy.md](strategy.md) — a Null Object is often a neutral Strategy (e.g. `NoDiscountStrategy`, `NullLogger`).
- [state.md](state.md) — Special Case can be seen as a fixed, non-transitioning State.
- [value-object.md](value-object.md) — Special Cases for values (`Money.ZERO`, `EmptyRange`) are immutable Value Objects.
- [proxy.md](proxy.md) — Proxy stands in for a real object to control access; Null Object stands in for the *absence* of an object.
- Principles: [SOLID (LSP, OCP)](../architecture/solid.md), [immutability](../architecture/immutability.md), [coupling](../architecture/coupling.md).

## Skill seeds

### Candidate rules
- Use a stateless, immutable Null Object for optional behavioral collaborators (loggers, metrics, tracers, event sinks) when "do nothing" is valid across callers.
- Return empty collections (`[]`, `Map()`, `()`) instead of `null`/`None` when a query produces zero items.
- Use `Option<T>` / nullable types / `(T, bool)` — NOT a Null Object — when absence represents a lookup miss or error that callers must handle explicitly.
- Never allow a Null Object to hold mutable state or silently mask a configuration/runtime failure.
- Introduce a Fowler Special Case (`UnknownCustomer`) only when the same absence-handling fallback logic is duplicated across multiple call sites.

### Review checklist
- Do all (or nearly all) callers want the exact same default/no-op behavior when this collaborator is absent?
- Could this Null Object silently hide a bug, failed lookup, or misconfiguration?
- Is the Null Object stateless and immutable?
- Is any caller checking `instanceof NullX` to undo the polymorphism?
- Would `Option<T>` / strict nullable typing or an empty collection be clearer and safer here?

### Conflicts / tensions
- Polymorphic convenience (eliminating null checks) vs. fail-fast error visibility (Hunt & Thomas, *The Pragmatic Programmer*, "Crash Early").
- OO Null Object vs. algebraic `Option<T>` / strict nullability in modern typed languages.

## References

- Woolf, B. (1998). "Null Object". In Martin, R. C., Riehle, D., Buschmann, F. (eds.), *Pattern Languages of Program Design 3*. Addison-Wesley.
- Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Addison-Wesley. Ch. 18 "Base Patterns" (Special Case).
- Fowler, M. (1999). *Refactoring*. Addison-Wesley. "Introduce Null Object". (2018) 2nd ed., Ch. 10 "Introduce Special Case".
- Martin, R. C. (2008). *Clean Code*. Prentice Hall. Ch. 7 "Error Handling".
- Bloch, J. (2018). *Effective Java*, 3rd ed. Addison-Wesley. Item 54 "Return empty collections or arrays, not nulls".
- Hunt, A., Thomas, D. (2019). *The Pragmatic Programmer*, 20th Anniversary Edition. Addison-Wesley. "Crash Early".
- PHP-FIG. PSR-3: Logger Interface (`NullLogger`). https://www.php-fig.org/psr/psr-3/
- The Go Authors. *Effective Go* ("Allocation with new") https://go.dev/doc/effective_go ; `io.Discard` https://pkg.go.dev/io#Discard
- Python Documentation, `logging.NullHandler`. https://docs.python.org/3/library/logging.handlers.html#nullhandler
- Klabnik, S., Nichols, C. *The Rust Programming Language*, Ch. 6 "Enums and Pattern Matching" (`Option<T>`) https://doc.rust-lang.org/book/ch06-01-defining-an-enum.html ; `std::io::sink` https://doc.rust-lang.org/std/io/fn.sink.html
