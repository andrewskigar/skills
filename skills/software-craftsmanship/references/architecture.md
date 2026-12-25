# Architecture Principles — Coupling, Cohesion, Composition & Law of Demeter

Load this reference when designing module/package boundaries, decomposing a feature, modeling domain primitives, or diagnosing structural coupling and cohesion issues.

## Coupling (minimize & localize)
Aim for **data coupling** (passing only the values a unit needs):
- **Eliminate common/global coupling:** Pass dependencies through explicit parameters or constructor injection instead of mutable singletons, shared module-level state, or ambient globals.
- **Eliminate control coupling:** Split boolean/mode flags that steer internal branches into separate functions or polymorphic collaborators.
- **Narrow stamp coupling:** Pass only the fields or narrow interface a function needs instead of an entire fat context/request object—unless the wider value is a cohesive Value Object.
- **Make call order structural (no temporal coupling):** Enforce required sequences (`init()` → `configure()` → `run()`) through construction, a single entry point, or compile-time typestate.
- **Weaken connascence across boundaries:** Prefer static, name-based contracts (named args, typed structs, narrow interfaces) over positional order, magic values, or duplicated algorithms across modules.
- **Respect module privacy:** Access other modules exclusively through their public surface rather than reflection, `_private` fields, or deep internal imports.

## Cohesion (keep related secrets together)
- **Target functional or informational cohesion:** Group functions that accomplish one clear task or share one hidden representation/invariant (e.g. `encode` + `decode` for one wire format).
- **Replace coincidental and temporal grab bags:** Split generic `utils`/`helpers` files into domain modules, and orchestrate distinct lifecycle phases (config, migrations, cache warming) as separate units instead of entangling them inside one `startup()` body.
- **Split disjoint state clusters:** When a class's methods partition into subsets sharing no fields, extract separate cohesive classes.
- **Contain information leakage:** When two modules share knowledge of a file format, schema detail, or parsing rule, consolidate that secret into one *deep module*.

## Domain primitives (money, time & identity)
- **Model money with exact precision:** Store and compute currency amounts in integer minor units (e.g. `priceCents`) or arbitrary-precision `Decimal` paired with currency and explicit rounding rules—never binary floating-point numbers (`float`/`double`/JS `number` dollars).
- **Store UTC; convert timezones at edges:** Persist and transmit timestamps in UTC (ISO-8601 with offset or epoch units) and convert to IANA timezones only at UI/presentation boundaries; treat calendar arithmetic as timezone-aware (days are not always 24 hours across DST).
- **Type opaque IDs and quantities:** Distinguish domain identifiers (`OrderId`, `CustomerId`) with newtypes/branded types or Value Objects when swapping two raw strings/ints would cause silent bugs.

## Composition (object & functional)
- **Compose pure data transformations:** Build pipelines from small, pure functions (`parse -> validate -> price -> format`) instead of stateful object graphs mutating shared fields across steps.
- **Apply Functional Core, Imperative Shell:** Keep business rules, calculations, and state transitions in a pure, side-effect-free core (testable without mocks); push I/O, clocks, randomness, and persistence to a thin imperative shell at the edges.
- **Keep hierarchies shallow:** Limit inheritance to 2 levels unless extending a framework built around deeper hierarchies; share helper logic through composition rather than `Base*`/`Abstract*` utility superclasses.

## Law of Demeter
- **Talk only to immediate collaborators** on behavioral objects (`self`, method parameters, locally constructed objects, direct fields) rather than chaining through nested internals (`order.getCustomer().getWallet().deduct(amount)`).
- **Fix violations with domain operations:** Expose a meaningful operation (`order.charge(amount)`) instead of forwarding getters like `getCustomerWalletBalance()`.
- **Balance Hide Delegate vs. Remove Middle Man:** When enforcing Demeter produces a class full of trivial 1-line forwarding getters, expose the collaborator or reshape the domain boundary instead of keeping a shallow Middle Man.

## SOLID specifics
SRP, OCP, and DIP trade-offs live in the `SKILL.md` tie-breaker table. The remaining two:
- **LSP (Liskov Substitution):** Subtypes and implementations honor the caller's full behavioral contract (preconditions, postconditions, invariants) so callers operate solely through the interface without concrete type checks.
- **ISP (Interface Segregation):** Define narrow, consumer-owned interfaces (1–3 methods) so callers depend only on operations they actually use; split fat interfaces by consumer role.
