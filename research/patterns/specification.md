# Specification

> Specification encapsulates a boolean business rule as a first-class, composable domain object (`isSatisfiedBy(candidate): boolean`) that can be combined with `and`, `or`, and `not`. Coined by Eric Evans and Martin Fowler, it lets the same named business rule be used for **validation**, **selection/querying** (e.g., passed to a [Repository](repository.md)), and **building to order**—without duplicating predicates across services and SQL queries.

## Origin & definitions

- **Sources:**
  - Eric Evans & Martin Fowler, "Specifications" (September 1997), https://www.martinfowler.com/aps/spec.pdf.
  - Eric Evans, *Domain-Driven Design* (DDD, 2003), ch. 9 "Making Implicit Concepts Explicit", section *Specification*.
- **Intent (Evans & Fowler 1997; Evans DDD ch. 9, paraphrased):** Separate the statement of *what kind* of object is required (a boolean predicate representing a business rule) from the object itself, making the rule explicit, reusable, and composable in the domain model.
- **Participants / structure (Evans & Fowler 1997; Evans DDD):**
  - **Specification**: interface declaring `isSatisfiedBy(candidate): boolean`, plus optional combinators (`and`, `or`, `not`) and subsumption checks (`isGeneralizationOf` / `isSpecialCaseOf`, discussed in Evans & Fowler 1997).
  - **Leaf / Hard-coded Specification**: implements a concrete domain predicate (e.g., `DelinquentInvoiceSpecification`, `ContainerSpecification`).
  - **Composite Specification**: `AndSpecification`, `OrSpecification`, `NotSpecification` (an application of [Composite](composite.md)).
  - **Parameterized Specification**: takes threshold/configuration values (e.g., `MinimumBalanceSpecification(amount)`).
- **Three canonical uses (Evans & Fowler 1997; Evans DDD ch. 9):**
  1. **Validation:** check whether an existing object satisfies a business rule (e.g., is this invoice overdue? can this container hold this chemical?).
  2. **Selection (Querying):** describe which objects to retrieve from a collection or [Repository](repository.md) without exploding the repository into dozens of ad-hoc finder methods.
  3. **Building to Order (Creation):** specify criteria that a newly constructed or configured object must satisfy (e.g., generating a shipping route or product configuration that meets constraints).
- **Applicability (Evans DDD ch. 9, paraphrased):**
  - a business predicate is complex, appears in multiple places (both in-memory validation and persistence querying), or needs to be combined dynamically at runtime;
  - putting the predicate directly on the entity would bloat the entity with concerns that don't belong to its core identity.

## Why it matters

- **Makes implicit business rules explicit.** A named type like `EligibleForFreeShipping` communicates domain intent far better than an inline `order.total >= 50 && !order.hasHazardousItems && customer.tier !== 'guest'` ([naming](../foundations/naming.md), [cohesion](../architecture/cohesion.md)).
- **Eliminates duplicated predicates.** When the same rule is used both to check an in-memory object and to filter a collection/query, Specification gives it one canonical home.
- **Composable without combinatorial explosion.** Instead of writing `findActiveVipOverdue()`, `findActiveNonVipOverdue()`, etc. on a [Repository](repository.md), callers compose small specifications (`active.and(vip).and(overdue)`).
- **Isolates rule testing.** Each specification is a pure predicate, trivial to unit-test with boundary values.

## Heuristics / actionable rules

1. **Name specifications in ubiquitous domain language** (`OverdueInvoice`, `EligibleForRefund`), not generic filter names (`DateLessThanSpec`).
2. **Keep specifications pure and immutable** ([immutability](../architecture/immutability.md)): `isSatisfiedBy` must have no side effects and never mutate the candidate.
3. **Solve the database-translation problem deliberately.** This is the hardest practical part of Specification (Evans DDD, ch. 9):
   - *In-memory only:* fine for validation and small collections, **never** load an entire table into memory just to run `isSatisfiedBy` in application code.
   - *Expression-tree / AST specification:* represent criteria as data (a small domain AST or Query Object) that can be both evaluated in memory *and* translated to SQL/ORM criteria by the repository.
   - *Double-dispatch / specialised repository method:* for a handful of well-known specifications, the repository can accept a specific specification type (or visitor) and generate tailored SQL.
4. **Use plain predicate functions when you don't need SQL translation or introspection.** In languages with first-class functions, `(x: T) => boolean` plus `and`/`or`/`not` combinators is far lighter than a class hierarchy. *(author's synthesis)*
5. **Return structured reasons when validation needs user-facing errors.** A bare `boolean` doesn't say *why* a rule failed; if callers need error messages, consider a validation result object or a `remainderUnsatisfiedBy` method (as Evans & Fowler 1997 discuss for partially satisfied specifications).

## Smells & violations

- **Loading the entire database table into memory** to filter with `spec.isSatisfiedBy(row)`—catastrophic performance bug.
- **SQL or ORM syntax leaked into the Specification** (`spec.toSql()` returning raw column names inside the domain layer), coupling domain rules to the database schema ([coupling](../architecture/coupling.md)).
- **Trivial one-line specs everywhere:** creating `IsPositiveNumberSpecification` for `x > 0` used in one place (shallow abstraction; Ousterhout [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **Specification with side effects** (e.g., querying the database, mutating state, or logging inside `isSatisfiedBy`).

## Trade-offs, limits & counter-arguments

- **The dual-representation tax (in-memory vs. SQL).** Writing a translator that maps arbitrary composite specifications to efficient SQL (with joins, indexes, and null semantics) is non-trivial. If you end up maintaining both `isSatisfiedBy()` *and* a separate SQL translator for every rule, the two can drift—partially undermining the single-source-of-truth benefit. *(author's synthesis)*
- **Boolean blindness.** `isSatisfiedBy` returns `true`/`false`, not *which* sub-rule failed. User-facing validation often needs richer diagnostics.
- **Extra classes and indirection** when simple named methods on the entity (`invoice.isOverdue(today)`) or plain predicate functions would be simpler.

## When NOT to use

- The rule is simple, belongs naturally to one entity, and isn't dynamically composed—put a method on the entity (`invoice.isOverdue(today)`).
- You only need a single database query and never reuse the predicate in memory—write a domain-named method on the [Repository](repository.md) (e.g., `findOverdue(asOf)`).
- You need rich per-field validation error messages for an input form—use a validator/schema library returning structured errors rather than a boolean Specification.

## Example

```ts
// Bad: business eligibility rule duplicated in two places and drifting over time
function canApplyDiscount(o: Order, now: Date): boolean {
  return o.totalCents >= 5000 && o.createdAt <= now && !o.cancelled;
}
function filterDiscountable(orders: Order[], now: Date): Order[] {
  return orders.filter(o => o.totalCents >= 5000 && !o.cancelled); // forgot createdAt check!
}

// Good: composable Specification (functional + AST-friendly for simple cases)
interface Spec<T> {
  isSatisfiedBy(candidate: T): boolean;
  and(other: Spec<T>): Spec<T>;
  or(other: Spec<T>): Spec<T>;
  not(): Spec<T>;
}

function spec<T>(pred: (candidate: T) => boolean): Spec<T> {
  return {
    isSatisfiedBy: pred,
    and: (other) => spec((c) => pred(c) && other.isSatisfiedBy(c)),
    or:  (other) => spec((c) => pred(c) || other.isSatisfiedBy(c)),
    not: ()      => spec((c) => !pred(c)),
  };
}

const minTotal = (cents: number) => spec<Order>((o) => o.totalCents >= cents);
const notCancelled = spec<Order>((o) => !o.cancelled);
const createdBy = (asOf: Date) => spec<Order>((o) => o.createdAt <= asOf);

const discountEligible = (now: Date) => minTotal(5000).and(notCancelled).and(createdBy(now));

// Reused consistently for validation and in-memory selection:
const rule = discountEligible(now);
const ok = rule.isSatisfiedBy(order);
const eligible = orders.filter((o) => rule.isSatisfiedBy(o));
```

## Language notes

- **JavaScript/TypeScript:** Plain predicate functions `(c: T) => boolean` with small `and`/`or`/`not` helpers cover in-memory Specification cleanly. When SQL translation is needed, model specifications as a discriminated union AST (`{ kind: "and", left, right } | { kind: "minTotal", cents }`) so both an in-memory evaluator and a repository SQL translator can switch exhaustively over it.
- **Python:** Use `Callable[[T], bool]` or `typing.Protocol` (PEP 544); overriding `__and__`, `__or__`, and `__invert__` on a small `@dataclass(frozen=True)` base class enables readable `active & vip & ~blocked` composition.
- **Go:** Use a `type Spec[T any] func(T) bool` (Go generics, 1.18+) with combinator methods (`And`, `Or`, `Not`), or a small interface when SQL translation via type-switch/visitor is required.
- **Rust:** A `trait Spec<T> { fn is_satisfied_by(&self, c: &T) -> bool; }` with combinator structs (`And<A, B>`, `Or<A, B>`, `Not<A>`) gives zero-cost static composition—just like `Iterator` adapters in `std`. For serialisable or SQL-translatable specs, use an `enum` AST.
- **PHP:** Implement a `SpecificationInterface` with `isSatisfiedBy(...)` and `readonly` composite classes (`AndSpecification`, `OrSpecification`, `NotSpecification`). For Doctrine ORM, keep Doctrine `Criteria` / `QueryBuilder` translation inside an infrastructure translator rather than inside the domain specification itself.

## Related topics

- [Composite](composite.md): composite specifications (`And`, `Or`, `Not`) are a direct application of Composite.
- [Strategy](strategy.md): a hard-coded specification is effectively a boolean Strategy (Evans & Fowler 1997).
- [Repository](repository.md): repositories often accept Specifications (or Query Objects) for flexible querying.
- [Value Object](value-object.md): specifications are immutable, side-effect-free value-like objects.
- Principles: [cohesion](../architecture/cohesion.md), [coupling](../architecture/coupling.md), [immutability](../architecture/immutability.md), [naming](../foundations/naming.md).

## Skill seeds

### Candidate rules
- Extract a Specification when the same non-trivial business predicate is reused across validation and selection, or must be dynamically combined with `and`/`or`/`not`.
- Keep Specifications pure, immutable, and free of database/SQL code.
- Never load an unbounded database table into memory just to evaluate `isSatisfiedBy`; translate Specifications to storage queries via an AST/Query Object or dedicated repository method.
- Prefer a simple entity method or repository finder over Specification when a predicate is used in only one place and never composed.

### Review checklist
- Is the specification named in domain language rather than generic comparison terms?
- Is `isSatisfiedBy` pure (no I/O, no mutation)?
- If used with a Repository, is filtering pushed down to the database rather than fetching all rows into memory?
- Is the specification free of SQL, table names, or ORM types?
- Does the reuse or dynamic composition justify the Specification abstraction?

### Conflicts / tensions
- Single source of truth for rules versus the cost of maintaining dual evaluation (in-memory + SQL translation).
- Composable boolean predicates versus rich user-facing validation error reporting.

## References

- Evans, E., Fowler, M. "Specifications." September 1997. https://www.martinfowler.com/aps/spec.pdf
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Addison-Wesley, 2003. Ch. 9 "Making Implicit Concepts Explicit" (Specification).
- Fowler, M. *Patterns of Enterprise Application Architecture*. Addison-Wesley, 2002 ("Query Object", "Repository"). https://martinfowler.com/eaaCatalog/queryObject.html
- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns*. Addison-Wesley, 1994. Ch. 4 "Composite", ch. 5 "Strategy".
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- Python: PEP 544 "Protocols", https://peps.python.org/pep-0544/
