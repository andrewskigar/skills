# Abstract Factory

> Abstract Factory provides one interface for creating a *family* of related objects, so client code can be switched between whole families (e.g. UI themes, database drivers, cloud providers) by swapping a single factory object, and can never accidentally mix products from different families. It is valuable when the family constraint is real; otherwise it is ceremony that a few injected functions or a DI container already provide.

## Origin & definitions

- **Source:** Gamma et al., *Design Patterns* (1994), Ch. 3 "Creational Patterns", Abstract Factory (p. 87). Also known as *Kit*.
- **Intent (GoF):** "Provide an interface for creating families of related or dependent objects without specifying their concrete classes."
- **Participants / structure (GoF):**
  - `AbstractFactory` — declares an operation per abstract product (`createWindow()`, `createScrollBar()`).
  - `ConcreteFactory` — implements creation for one family (`MotifWidgetFactory`, `PMWidgetFactory`).
  - `AbstractProduct` — interface for one kind of product.
  - `ConcreteProduct` — product of one family, created by the matching concrete factory.
  - `Client` — uses only the abstract interfaces.
- **Applicability (GoF, paraphrased):** a system should be independent of how its products are created, composed and represented; it should be configured with one of multiple families; a family of related products is designed to be used together and you must enforce this; you want to reveal only interfaces of a product library, not implementations.
- **Consequences (GoF):** isolates concrete classes; makes exchanging product families easy; promotes consistency among products; *supporting new kinds of products is difficult* (the interface fixes the set of products).
- **Implementation notes (GoF):** concrete factories are often singletons; products are usually created via factory methods, or via Prototype when many families exist; an "extensible" variant uses one `make(kind)` operation at the cost of type safety.

## Why it matters

- Enforces a **consistency invariant across objects** (all widgets from one look-and-feel; all repositories over the same connection/transaction) that would otherwise be convention.
- Concentrates the single "which family?" decision at configuration time instead of spreading `if (provider === "aws")` throughout the code — reduces [coupling](../architecture/coupling.md) and supports the Open/Closed and Dependency Inversion principles ([SOLID](../architecture/solid.md)).
- Enables test doubles for a whole subsystem by swapping one object.

## Heuristics / actionable rules

1. Use only when there is a **real family constraint** (products must match) *and* at least two families exist or are planned with evidence *(author's synthesis)*.
2. Decide the concrete factory **once**, at the composition root; pass the factory (or its products) down — never re-decide deeper in the call graph.
3. Keep the factory interface small; every new product kind changes every concrete factory (GoF consequence). If kinds change often, prefer separate injected factories.
4. Products of one family should not be type-checked against other families; if you find downcasts (`as PostgresConnection`) the abstraction is leaking.
5. If the factory holds no state and creates one thing, it is a function — inject the function.
6. A PSR-17-style set of factory *interfaces* is the lightweight modern form: callers depend on interfaces, implementations are bound by configuration.

## Smells & violations

- Provider/platform conditionals (`switch (cloud)`) repeated in many modules.
- Objects from different families combined at runtime causing subtle bugs (e.g. a MySQL dialect with a Postgres connection).
- A "factory of factories" hierarchy with one concrete family (speculative generality).
- Concrete factory methods returning concrete types, forcing clients to depend on them anyway.
- Clients downcasting products to reach family-specific features.

## Trade-offs, limits & counter-arguments

- Adding a product kind is expensive (GoF). This is the classic "expression problem" trade-off: easy to add families, hard to add operations *(author's synthesis)*.
- Adds parallel hierarchies (factory per family × product per kind) — many small classes; Ousterhout's "classitis" critique applies when the family constraint is hypothetical (*A Philosophy of Software Design*, Ch. 4).
- DI containers (see [dependency-injection](dependency-injection.md)) often fulfil the same role declaratively; a hand-written abstract factory can duplicate container configuration.
- Runtime family switching is rare; often a build-time or startup-time choice suffices.

## When NOT to use

- Only one family exists ("we might support Oracle one day").
- Products are independent — nothing breaks if they are mixed; inject them separately.
- You need to create one kind of object: use a factory function ([factory-method](factory-method.md)).
- The product set changes frequently while families are stable.

## Example

```ts
// Bad: family choice repeated and mixable
const conn = cfg.db === "pg" ? new PgConn(url) : new SqliteConn(path);
const dialect = cfg.db === "pg" ? new SqliteDialect() : new PgDialect(); // bug: mixed families

// Good: one decision, consistent family
interface SqlKit {
  connection(): Connection;
  dialect(): Dialect;
  migrator(): Migrator;
}
class PgKit implements SqlKit { /* all Pg* products */ }
class SqliteKit implements SqlKit { /* all Sqlite* products */ }

// composition root
const kit: SqlKit = cfg.db === "pg" ? new PgKit(cfg) : new SqliteKit(cfg);
const app = new App(kit); // App never names a concrete product
```

## Language notes

- **PHP:** PSR-17 (HTTP Factories) is a standard family of factory interfaces (`RequestFactoryInterface`, `ResponseFactoryInterface`, `StreamFactoryInterface`, …) letting libraries create PSR-7 objects without choosing an implementation. Bind concrete factories through a PSR-11 container.
- **JavaScript/TypeScript:** a factory "kit" is commonly a plain object of functions (`{ connection: () => …, dialect: () => … }`) typed by an interface; structural typing means no `implements` is required. Avoid class hierarchies purely for factories.
- **Go:** define a small interface in the consuming package (Go Code Review Comments, "Interfaces") or a struct of function fields; the `database/sql` package shows the related *driver registration* approach (`sql.Register` + `sql.Open(driverName, …)`), where the driver supplies the family of connection/statement/rows implementations behind `database/sql/driver` interfaces.
- **Python:** modules and classes are first-class, so a "family" can be a module or a namespace object passed in; `typing.Protocol` (PEP 544) types it structurally. Heavy factory hierarchies are unidiomatic.
- **Rust:** either a trait with associated types tying the family together at compile time (`trait Backend { type Conn: Connection; type Dialect: Dialect; fn conn(&self) -> Self::Conn; … }`), which makes mixing families a type error, or trait objects (`Box<dyn …>`) for runtime selection. Generics give zero-cost static families.

## Related topics

- [factory-method.md](factory-method.md) — GoF: abstract factories are often implemented with factory methods.
- [builder.md](builder.md) — GoF contrast: Builder focuses on step-by-step construction of one complex object; Abstract Factory on families, returning each product immediately.
- [facade.md](facade.md) — GoF: Abstract Factory can be used with Facade to hide platform-specific classes.
- [dependency-injection.md](dependency-injection.md), [strategy.md](strategy.md).
- Principles: [coupling](../architecture/coupling.md), [SOLID](../architecture/solid.md), [deep modules](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Introduce an Abstract Factory only when two or more product families exist and products must not be mixed.
- Select the concrete factory once, at the composition root.
- Never downcast products returned by an abstract factory.
- If a factory interface has a single creation method, replace it with an injected function.
- In Rust, prefer a trait with associated types to enforce family consistency at compile time.

### Review checklist
- Is there a demonstrable invariant that products must come from the same family?
- How many concrete families exist today?
- Is the family decision made in exactly one place?
- Would adding a new product kind require touching every concrete factory — and how often does that happen?
- Does a DI container already provide the same switching?

### Conflicts / tensions
- Open/Closed for families vs. closed for new product kinds ([SOLID](../architecture/solid.md)).
- Flexibility vs. YAGNI / shallow-class proliferation ([deep modules](../architecture/deep-modules-and-complexity.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns*. Addison-Wesley. Ch. 3, Abstract Factory.
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Ch. 4.
- PHP-FIG. PSR-17: HTTP Factories. https://www.php-fig.org/psr/psr-17/ ; PSR-11: Container Interface. https://www.php-fig.org/psr/psr-11/
- The Go Authors. *Go Code Review Comments*. https://go.dev/wiki/CodeReviewComments ; package `database/sql`. https://pkg.go.dev/database/sql
- Levkivskyi, I., Lehtosalo, J., Langa, Ł. (2017). PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
