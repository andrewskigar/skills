# Repository

> Repository mediates between the domain layer and data-mapping / persistence infrastructure by presenting a collection-like interface for retrieving and persisting domain objects (specifically **Aggregate Roots** in Domain-Driven Design). It keeps SQL, ORM APIs, and storage details out of domain logic and makes domain services testable with in-memory fakes. Over-abstracting it into a bloated "generic repository" (`IRepository<T>`) that merely wraps an ORM is a widely criticised anti-pattern.

## Origin & definitions

- **Sources:**
  - Martin Fowler, *Patterns of Enterprise Application Architecture* (PoEAA, 2002), ch. 10 "Object-Relational Metadata Mapping Patterns" / catalog entry *Repository* (https://martinfowler.com/eaaCatalog/repository.html).
  - Eric Evans, *Domain-Driven Design* (DDD, 2003), ch. 6 "The Life Cycle of a Domain Object", section *Repositories*.
- **Intent (Fowler PoEAA):** "Mediates between the domain and data mapping layers using a collection-like interface for accessing domain objects."
- **Participants / structure (Fowler & Evans):**
  - **Repository interface** (defined in the domain layer): offers collection-like operations (`add`, `remove`, `findById`, and domain-specific query methods or [Specification](specification.md) / Query Object lookups) in terms of domain types.
  - **Concrete Repository** (in the infrastructure/data layer): translates requests into Data Mapper, ORM, or SQL operations and reconstitutes domain objects.
  - **Aggregate Root** (Evans DDD): the unit of retrieval and persistence.
  - **Data Mapper / Query Object** (Fowler PoEAA): optional lower-level mechanisms the repository delegates to.
- **Applicability (Fowler PoEAA & Evans DDD, paraphrased):**
  - systems with a rich Domain Model (as opposed to simple Transaction Script / Table Module CRUD) where query logic would otherwise be duplicated across services;
  - applications that need to decouple domain logic from database technology, schema details, or multiple data sources;
  - DDD systems where clients must access only **Aggregate Roots** through repositories so aggregate invariants are never bypassed (Evans, ch. 6).

## Why it matters

- **Decouples domain from persistence.** Domain code depends on a narrow domain-owned interface rather than SQL or ORM classes (Dependency Inversion Principle in [solid](../architecture/solid.md); [coupling](../architecture/coupling.md)).
- **Centralises query logic.** Complex queries live in one place instead of being duplicated across controllers and services (Fowler PoEAA).
- **Enforces Aggregate boundaries.** Providing repositories *only* for Aggregate Roots prevents callers from loading and mutating child entities behind the root's back (Evans DDD, ch. 6).
- **Improves testability.** Domain use cases can be tested against an in-memory repository fake without booting a database, while repository implementations themselves are verified with integration tests against the real database.

## Heuristics / actionable rules

1. **One repository per Aggregate Root, never per database table** (Evans DDD, ch. 6). Child entities (e.g., `OrderLine`) are accessed and saved through their root (`OrderRepository`).
2. **Express the interface in domain language, not storage language.** Prefer `orders.findOverdueFor(customerId)` over `orders.selectWhere("status = ?")`.
3. **Keep persistence details out of the interface.** Don't leak ORM query builders (`IQueryable`, Eloquent `Builder`, SQLAlchemy `Query`) or SQL clauses through the repository contract; returning a leaky queryable defeats the abstraction and breaks in-memory fakes. *(author's synthesis)*
4. **Leave transaction control outside the repository.** Evans (DDD, ch. 6) explicitly advises keeping transaction management in the client / application layer (or a [Unit of Work](unit-of-work.md)), not buried inside individual repository methods, because a business operation may span multiple repositories.
5. **Use [Specification](specification.md) or Query Objects** when ad-hoc filter combinations threaten to explode the repository into dozens of `findByXAndYOrZ` methods (Fowler PoEAA; Evans DDD, ch. 9).
6. **Test concrete repositories against a real database.** Mocking the database driver inside a repository unit test proves nothing about your SQL or ORM mappings. *(author's synthesis)*

## Smells & violations

- **Generic Repository (`Repository<T>`) wrapping an ORM:** exposes `getAll()`, `find(predicate)`, `add(T)`, `update(T)`, `delete(T)` for every entity/table. This is a widely noted anti-pattern:
  - It violates Evans' rule of repositories only for Aggregate Roots (ch. 6), exposing internal child tables directly.
  - It either hides the ORM's real power behind a lowest-common-denominator CRUD wrapper (shallow abstraction, Ousterhout [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)), or leaks `IQueryable`/expression trees so callers still depend on ORM translation quirks.
  - Every domain type ends up with `delete()` or `getAll()` even when the domain forbids deleting or unbounded table scans (ISP violation, [solid](../architecture/solid.md)). *(author's synthesis grounded in Evans DDD ch. 6 and Ousterhout)*
- **Repository calling `commit()` internally** on every `save()`, preventing atomic multi-repository operations (Evans DDD, ch. 6).
- **Anemic pass-through repository in a simple CRUD app:** a 1-to-1 wrapper around Active Record / ORM methods with no domain model behind it.
- **Repository containing business rules** (pricing, state transitions) instead of delegating them to domain entities.
- **Read/reporting queries forced through domain repositories:** loading full aggregate graphs just to render a paginated dashboard table causes N+1 queries and heavy memory use. Use dedicated read queries / projections instead (Fowler bliki "CQRS").

## Trade-offs, limits & counter-arguments

- **Extra abstraction layer.** Fowler (PoEAA) notes that Repository is most valuable in systems with a rich Domain Model and many queries; for simple CRUD / Transaction Script apps, Active Record or direct SQL/ORM queries are simpler and avoid shallow pass-through layers (Ousterhout [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **The "swap your database" myth.** Rarely do teams swap Postgres for MongoDB behind a repository without changing query semantics, indexing, or transaction guarantees. The real benefits are domain isolation, centralised queries, and testability—not database portability. *(author's synthesis)*
- **Collection illusion vs. database reality.** Treating a remote database as an in-memory collection can hide pagination, N+1 loading, and locking costs unless the repository interface is designed with explicit bounds (e.g., pagination parameters, explicit aggregate loading).

## When NOT to use

- Simple CRUD / admin applications with no rich Domain Model—using the ORM, query builder, or SQL directly is clearer (Fowler PoEAA).
- Complex analytical or read-only reporting views—query the database directly into read DTOs instead of hydrating full domain aggregates.
- For child entities inside an Aggregate—access them through the Aggregate Root's repository (Evans DDD, ch. 6).
- As a generic `IRepository<T>` wrapper on top of an ORM that already implements Repository + Unit of Work (such as Entity Framework's `DbSet`/`DbContext` or Doctrine's `EntityManager`).

## Example

```ts
// Bad: generic CRUD repository exposing every table and leaking raw query filters
interface GenericRepo<T> {
  getAll(): Promise<T[]>;
  findWhere(sqlClause: string, params: unknown[]): Promise<T[]>;
  save(entity: T): Promise<void>;
  delete(id: string): Promise<void>;
}
// Caller reaches directly into child table OrderLine and embeds SQL:
const lines = await orderLineRepo.findWhere("order_id = $1 AND qty > 0", [orderId]);

// Good: aggregate-scoped, domain-named repository interface (no SQL, no child-entity repo)
interface OrderRepository {
  findById(id: OrderId): Promise<Order | null>;
  findOverdue(asOf: Date, limit: number): Promise<Order[]>;
  save(order: Order): Promise<void>; // persists Order and its OrderLines as one aggregate
}

// Infrastructure implementation translates to SQL/Data Mapper; tests can use InMemoryOrderRepository
class PostgresOrderRepository implements OrderRepository {
  constructor(private readonly db: DbClient) {}
  async findById(id: OrderId): Promise<Order | null> { /* SQL + map to Order aggregate */ return null; }
  async findOverdue(asOf: Date, limit: number): Promise<Order[]> { /* SQL */ return []; }
  async save(order: Order): Promise<void> { /* upsert order + lines within caller's tx */ }
}
```

## Language notes

- **PHP:** Doctrine ORM already provides `EntityRepository` and `EntityManager` (Unit of Work). Rather than exposing `EntityRepository` directly to domain code, define a narrow domain interface (`OrderRepository`) and implement it using Doctrine's `EntityManager` or DBAL.
- **JavaScript/TypeScript:** Define the repository as a plain TypeScript `interface` (structural typing means fakes and implementations don't need inheritance). With Prisma/Drizzle/Knex, keep the query builder inside the concrete repository class and map rows to domain objects.
- **Go:** Define small, consumer-side interfaces (`type OrderFinder interface { FindById(ctx context.Context, id OrderID) (Order, error) }`) rather than huge repository interfaces (Effective Go, "Interfaces and other types"). Always pass `context.Context` as the first parameter for cancellation and transaction propagation.
- **Python:** Use `typing.Protocol` (PEP 544) for repository contracts so SQLAlchemy or raw-SQL implementations and in-memory fakes don't need a shared base class. Keep SQLAlchemy `Session` lifecycle in a [Unit of Work](unit-of-work.md) outside the repository.
- **Rust:** Model repositories as traits (`trait OrderRepository`) with `async` methods (or sync methods) returning `Result<Option<Order>, RepoError>`. Because async traits and dynamic dispatch have ergonomic trade-offs, prefer generic bounds (`R: OrderRepository`) where possible, or `#[async_trait]` / boxed futures when runtime polymorphism is needed.

## Related topics

- [Unit of Work](unit-of-work.md): coordinates transactions and dirty tracking across one or more repositories.
- [Specification](specification.md): encapsulates reusable query/selection predicates passed into a repository.
- [Factory Method](factory-method.md) / [Abstract Factory](abstract-factory.md): Evans (DDD, ch. 6) contrasts Factories (creating *new* domain objects) with Repositories (reconstituting *existing* ones).
- [Facade](facade.md): a repository acts as a domain-shaped facade over data mapping and querying.
- Principles: [coupling](../architecture/coupling.md), [solid](../architecture/solid.md) (DIP, ISP), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Create repositories only for Aggregate Roots, never for child entities or 1-to-1 with every database table.
- Do not introduce a generic `IRepository<T>` wrapper over an ORM; define narrow, domain-specific repository interfaces with only the methods the domain actually needs.
- Never return ORM query builders or accept raw SQL strings in a repository interface.
- Keep transaction commit/rollback outside individual repository methods; manage transactions at the application / Unit of Work boundary.
- For read-only reporting or dashboard queries, bypass domain repositories and query directly into read DTOs.

### Review checklist
- Does each repository correspond to an Aggregate Root rather than a raw table?
- Is the repository interface free of SQL, ORM types, and unused CRUD methods (like `getAll()` or `delete()`)?
- Does the repository avoid committing transactions internally?
- Are concrete repositories covered by integration tests against a real database?
- Is there a real Domain Model justifying the repository layer, rather than simple CRUD pass-through?

### Conflicts / tensions
- Domain isolation (DIP) versus shallow pass-through wrappers in CRUD apps ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- Collection-like abstraction versus database performance concerns (pagination, projections, N+1).

## References

- Fowler, M. *Patterns of Enterprise Application Architecture*. Addison-Wesley, 2002. "Repository", "Data Mapper", "Query Object". https://martinfowler.com/eaaCatalog/repository.html
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Addison-Wesley, 2003. Ch. 6 "The Life Cycle of a Domain Object" (Repositories, Aggregates, Factories); ch. 9 (Specification).
- Fowler, M. "CQRS." bliki, 2011. https://martinfowler.com/bliki/CQRS.html
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- Go: *Effective Go*, "Interfaces and other types", https://go.dev/doc/effective_go#interfaces
- Python: PEP 544 "Protocols", https://peps.python.org/pep-0544/
