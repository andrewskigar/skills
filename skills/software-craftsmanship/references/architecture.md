# Architecture Principles — Coupling, Cohesion, Composition & Law of Demeter

Load this reference when designing module/package boundaries, decomposing a feature, or diagnosing structural coupling and cohesion issues. Composition over inheritance, Tell-Don't-Ask, boundary parsing, and control-flow rules live in `SKILL.md`; this file adds the structural detail behind them.

## Coupling (minimize & localize)
Aim for **data coupling** (passing only the values a unit needs) and avoid stronger forms:
- **Avoid common/global coupling:** Replace mutable singletons, shared module-level state, and ambient globals with explicit parameters or constructor injection.
- **Avoid control coupling:** Replace boolean/mode flags that steer internal branches with separate functions or polymorphism.
- **Avoid stamp coupling:** Pass only the narrow fields or interface a function needs instead of an entire fat context/request object—unless the wider value is a cohesive Value Object.
- **Eliminate temporal coupling:** When methods must be called in a secret order (`init()` → `configure()` → `run()`), enforce order via construction, a single entry point, or compile-time typestate.
- **Weaken connascence across boundaries:** Across modules, prefer static, name-based contracts (named args, typed structs, narrow interfaces) over positional order, magic values, or duplicated algorithms (connascence of algorithm).
- **Respect module privacy:** Reach other modules only through their public surface—no reflection, `_private` access, or deep imports of internal files outside tests designed for it.

## Cohesion (keep related secrets together)
- **Target functional or informational cohesion:** Group functions that accomplish one clear task or operate on one hidden data representation/invariant (e.g. `encode` + `decode` for one wire format).
- **Eliminate coincidental and temporal cohesion:** Break up `utils`/`helpers` grab bags and avoid grouping unrelated steps solely because they run at the same time (e.g. a giant `startup()` mixing config, DB migrations, and cache warming—orchestrate them instead of entangling their internals).
- **Split disjoint state clusters:** When a class's methods partition into subsets that share no fields, split it into separate cohesive classes.
- **Guard against information leakage:** If two modules both know the same file format, schema detail, or parsing rule, merge that secret into one *deep module* rather than splitting it for artificial brevity.

## Composition (object & functional)
- **Favor functional composition for data transformations:** Build complex logic by composing small, pure, single-purpose functions (`parse -> validate -> price -> format`) instead of stateful object graphs that mutate shared fields across steps.
- **Apply Functional Core, Imperative Shell:** Keep business rules, calculations, and state transitions in a pure, side-effect-free core (easy to test without mocks); push I/O, clocks, randomness, and persistence to a thin imperative shell at the edges.
- **Keep hierarchies shallow:** Limit inheritance to 2 levels unless extending a framework designed around deeper hierarchies; never extend a class just to reuse its helper methods, and avoid `Base*`/`Abstract*` classes that bundle unrelated helpers.

## Law of Demeter
- **Talk only to immediate collaborators** on behavioral objects: `self`, method parameters, objects constructed locally, and direct fields—avoid train wrecks (`order.getCustomer().getWallet().deduct(amount)`).
- **Fix violations with domain operations, not forwarding getters:** Expose a meaningful operation (`order.charge(amount)`) rather than `getCustomerWalletBalance()`-style pass-throughs.
- **Balance Hide Delegate vs. Remove Middle Man:** If enforcing Demeter creates a class full of trivial 1-line forwarding getters, expose the collaborator or rethink the domain boundary instead of keeping a shallow Middle Man.

## SOLID specifics
SRP, OCP, and DIP trade-offs are resolved in the `SKILL.md` tie-breaker table. The remaining two:
- **LSP (Liskov Substitution):** Subtypes and interface implementations honor the caller's behavioral contract, not just the type signature—callers never need `instanceof` checks on the concrete type.
- **ISP (Interface Segregation):** Define narrow, consumer-owned interfaces (1–3 methods) so callers never depend on methods they don't use; split fat interfaces when consumers use only a subset.
