# Unit of Work

> Unit of Work tracks all domain objects created, modified, or deleted during a business transaction and writes those changes out in a single, coordinated database transaction at commit time—handling write ordering, batching, and concurrency checks in one place. Modern ORMs (Hibernate `Session`, Doctrine `EntityManager`, Entity Framework `DbContext`, SQLAlchemy `Session`) implement it out of the box; in non-ORM or explicit-SQL codebases, a lightweight transaction-scoped boundary serves the same role.

## Origin & definitions

- **Source:** Martin Fowler, *Patterns of Enterprise Application Architecture* (PoEAA, 2002), ch. 11 "Object-Relational Behavioral Patterns", *Unit of Work* (https://martinfowler.com/eaaCatalog/unitOfWork.html).
- **Intent (Fowler PoEAA):** "Maintains a list of objects affected by a business transaction and coordinates the writing out of changes and the resolution of concurrency problems."
- **Participants / structure (Fowler PoEAA):**
  - **Unit of Work**: maintains lists (or sets) of `new`, `dirty`, and `removed` objects, exposes `registerNew`, `registerDirty`, `registerClean`, `registerRemoved`, `commit()`, and `rollback()`. Often paired with an **Identity Map** (PoEAA, ch. 11) so each database row is loaded into at most one in-memory object per transaction.
  - **Domain Objects / Repositories**: register changes with the Unit of Work (either explicitly by callers, via the objects themselves, or via ORM change-tracking / proxies).
  - **Data Mappers**: invoked by `commit()` to emit `INSERT`, `UPDATE`, and `DELETE` statements in referential-integrity order inside a single database transaction.
- **Applicability (Fowler PoEAA, paraphrased):**
  - a business transaction modifies multiple domain objects across one or more repositories and must succeed or fail atomically;
  - issuing a database call on every field mutation would be too chatty and leave the database in a half-updated state on failure;
  - you need to coordinate write order (e.g., insert parent before child, delete child before parent) or enforce Optimistic Offline Lock checks at commit time.

## Why it matters

- **Atomic business transactions.** Multiple repository operations commit or roll back together, preventing partial writes when a step fails midway.
- **Keeps database round-trips short and batched.** Instead of holding a database transaction open across user think-time or issuing dozens of premature writes, Unit of Work buffers changes in memory and flushes them in a single short database transaction at `commit()` (Fowler PoEAA).
- **Centralises concurrency and referential-order logic.** Optimistic locking version checks, deadlock-reducing write ordering, and post-commit domain-event dispatch all have one natural home.
- **Decouples domain logic from transaction plumbing.** Domain objects and [Repositories](repository.md) don't open or commit database transactions themselves ([cohesion](../architecture/cohesion.md), [coupling](../architecture/coupling.md)).

## Heuristics / actionable rules

1. **Scope a Unit of Work to a single business transaction** (one HTTP request, one [Command](command.md) handler, or one background job)—never share a Unit of Work across concurrent requests or hold it open indefinitely. *(author's synthesis; standard consequence of Fowler's Identity Map + transaction-scoped lifecycle)*
2. **Keep the database transaction short.** Do slow I/O (external HTTP calls, email sending) *outside* the database transaction; open the DB transaction only for the read/validate/flush window or flush at `commit()`.
3. **Always roll back on error and release resources** (`try/finally`, `defer`, `with`, RAII `Drop`) so connections never leak back to the pool in an open transaction.
4. **Choose change-tracking consciously** (Fowler PoEAA lists three registration mechanisms):
   - *Caller registration* (explicit `uow.registerDirty(obj)`): transparent, no magic, easy to forget.
   - *Object registration* (domain objects notify the UoW): couples domain objects to UoW.
   - *Unit of Work controller / ORM dirty checking* (snapshots or proxies): convenient, can surprise callers with implicit flushes or memory bloat on large batches.
5. **Dispatch out-of-process events only after `commit()` succeeds** (or persist them to an outbox table inside the same Unit of Work). See [Observer / Pub-Sub](observer-pub-sub.md).
6. **Don't wrap an ORM's built-in Unit of Work in a redundant custom UoW** unless you genuinely need an application-level transaction boundary abstraction (e.g., to isolate domain handlers from the ORM type). *(author's synthesis)*

## Smells & violations

- **Long-lived / global Unit of Work:** a single ORM `Session` or `EntityManager` reused across requests, causing stale reads from the Identity Map, memory leaks, and cross-request transaction corruption.
- **Nested or hidden commits inside repositories:** a repository calls `commit()` inside `save()`, breaking atomicity when a use case touches two repositories.
- **External I/O inside an open DB transaction:** calling a payment gateway or sending an email while holding database row locks, causing lock contention and non-rollbackable side effects.
- **Forgetting to clear/chunk on bulk jobs:** loading 100,000 rows into an ORM Unit of Work blows up memory and slows dirty-checking to a crawl.
- **Over-application:** building a full hand-rolled dirty-tracking `UnitOfWork` class when a simple `db.transaction(async tx => ...)` closure suffices.

## Trade-offs, limits & counter-arguments

- **Hidden complexity in ORM dirty checking.** Automatic change tracking (proxies, snapshots, lazy loading) can cause unexpected SQL queries or accidental updates when an entity is mutated in memory without intending to persist it.
- **Memory overhead of the Identity Map.** Every loaded object stays referenced until the Unit of Work is cleared or closed.
- **Not a distributed transaction.** Unit of Work coordinates a *single* transactional store; spanning multiple microservices or brokers requires sagas or an outbox, not a 2PC Unit of Work. *(author's synthesis)*

## When NOT to use

- Read-only queries—don't pay for change tracking or an Identity Map when you're only reading data (use read-only / no-tracking queries).
- Simple single-statement updates where a direct SQL query or single `db.transaction(...)` callback is already atomic and clear.
- Bulk ETL / batch migrations—use streaming, chunked transactions, or set-based SQL instead of loading entities into an in-memory Unit of Work.

## Example

```ts
// Bad: each repository commits its own transaction; failure in step 2 leaves inconsistent state
async function transfer(fromId: string, toId: string, amount: number) {
  const from = await accountRepo.findById(fromId);
  const to = await accountRepo.findById(toId);
  from.debit(amount);
  await accountRepo.saveAndCommit(from); // committed!
  to.credit(amount);                     // throws if account is frozen -> money vanished
  await accountRepo.saveAndCommit(to);
}

// Good: explicit Unit of Work / transaction boundary coordinating all repositories
interface UnitOfWork {
  run<T>(work: (repos: { accounts: AccountRepository; ledger: LedgerRepository }) => Promise<T>): Promise<T>;
}

async function transfer(uow: UnitOfWork, fromId: string, toId: string, amount: number) {
  await uow.run(async ({ accounts, ledger }) => {
    const from = await accounts.findById(fromId);
    const to = await accounts.findById(toId);
    from.debit(amount);
    to.credit(amount);
    await accounts.save(from);
    await accounts.save(to);
    await ledger.append(new TransferEntry(fromId, toId, amount));
    // All writes commit atomically on return, or roll back if anything throws.
  });
}
```

## Language notes

- **PHP:** Doctrine ORM's `EntityManager` implements Unit of Work + Identity Map (`persist()`, `remove()`, `flush()`, `wrapInTransaction()`). In long-running workers (RoadRunner, Swoole, queue consumers), always `clear()` the `EntityManager` between jobs and reset it if an exception closes it.
- **JavaScript/TypeScript:** Callback-scoped transactions (`prisma.$transaction(async tx => ...)`, `db.transaction(async tx => ...)`, Knex/Drizzle) are more idiomatic than mutable `registerDirty()` objects. Passing `tx` (or a `tx`-bound repo bag) explicitly avoids thread-local / `AsyncLocalStorage` magic unless cross-cutting propagation is truly required.
- **Go:** Standard `database/sql` uses explicit `tx, err := db.BeginTx(ctx, nil)` with `defer tx.Rollback()` followed by `return tx.Commit()` (Go `database/sql` docs). Wrap this in a small `WithTx(ctx, fn)` helper so callers cannot forget rollback.
- **Python:** Context managers (`with uow:` / `async with uow:`) are the idiomatic Unit of Work (`__enter__` / `__exit__` committing on clean exit or rolling back on exception; PEP 343). SQLAlchemy's `Session` is a full PoEAA Unit of Work + Identity Map.
- **Rust:** RAII (`Drop`) enforces rollback automatically if a transaction guard (`sqlx::Transaction`, `rusqlite::Transaction`) is dropped without calling `.commit().await?`. Rust's borrow checker also prevents accidentally holding references into a dropped transaction.

## Related topics

- [Repository](repository.md): repositories participate in a Unit of Work rather than committing on their own.
- [Command](command.md): a command handler is typically the Unit of Work boundary.
- [Observer / Pub-Sub](observer-pub-sub.md): domain events collected during a Unit of Work should be dispatched or outboxed only upon commit.
- [Proxy](proxy.md): ORMs use proxies for lazy loading and dirty tracking inside a Unit of Work.
- Principles: [cohesion](../architecture/cohesion.md), [coupling](../architecture/coupling.md), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Scope every Unit of Work / database transaction to a single business operation; never share it across concurrent requests.
- Guarantee rollback on error using the language's scoping construct (`try/finally`, `defer`, `with`, or RAII `Drop`).
- Keep external network I/O (HTTP APIs, emails, message brokers) outside open database transactions.
- Disable change tracking / Identity Map overhead for read-only queries and bulk batch jobs.
- Dispatch or relay domain events to external systems only after the Unit of Work commits (or via an outbox table in the same transaction).

### Review checklist
- Does a failure midway through a multi-repository operation roll back all earlier writes?
- Is the Unit of Work guaranteed to close/release its connection on every exit path?
- Are individual repositories free of internal `commit()` calls?
- Is any slow external I/O happening while the database transaction is open?
- For long-running workers or batch jobs, is the Unit of Work / Identity Map cleared between units?

### Conflicts / tensions
- Transparent ORM dirty-tracking convenience versus explicit, predictable SQL writes.
- Strong single-store atomicity (Unit of Work) versus asynchronous cross-service decoupling ([Observer / Pub-Sub](observer-pub-sub.md)).

## References

- Fowler, M. *Patterns of Enterprise Application Architecture*. Addison-Wesley, 2002. Ch. 11 "Unit of Work", "Identity Map"; ch. 16 "Optimistic Offline Lock". https://martinfowler.com/eaaCatalog/unitOfWork.html
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Addison-Wesley, 2003. Ch. 6 "The Life Cycle of a Domain Object".
- Go. `database/sql` (`Tx`, `BeginTx`), https://pkg.go.dev/database/sql
- Python. PEP 343 "The 'with' Statement", https://peps.python.org/pep-0343/
