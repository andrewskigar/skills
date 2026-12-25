# Concurrency, Timeouts & Reliability

Load this reference when writing async/concurrent code, background workers, network/I/O clients, retries, database transactions, or resource-lifecycle logic.

## Timeouts, cancellation & structured concurrency
- **Put an explicit timeout on every external I/O call** (HTTP, DB queries, RPC, locks, queues) so hung peers cannot exhaust threads or connections.
- **Propagate cancellation end-to-end:** Thread cancellation tokens/contexts through the call chain so aborted requests stop downstream work immediately.
- **Use structured concurrency:** Bind spawned tasks to a lexical parent scope so child tasks finish, cancel, and propagate errors within their caller's lifetime.
- **Isolate failure domains:** Bound concurrency with worker pools, semaphores, or bulkheads, and cap queue sizes and fan-outs to keep load spikes contained.
- **Drain gracefully on shutdown:** Handle `SIGTERM`/`SIGINT` at service entry points by stopping new ingress, draining in-flight work within a bounded deadline, and closing pools cleanly.

## Idempotency, concurrency safety & retries
- **Make retriable operations idempotent:** Use idempotency keys, natural unique constraints, or conditional state transitions before retrying writes or processing at-least-once queue messages.
- **Guard against lost updates and TOCTOU races:** Use optimistic locking (version/ETag columns), atomic conditional updates (`UPDATE ... WHERE status = 'pending'`), or database unique constraints as the final arbiter instead of application-level check-then-insert or read-modify-write sequences.
- **Retry only transient failures with exponential backoff, jitter, and a cap.** Fail fast on validation/4xx errors and non-idempotent side effects.
- **Bind resource cleanup to lexical scope:** Release files, sockets, locks, DB transactions, and event listeners on every exit path, including errors and cancellations.
- **Isolate concurrent state:** Prefer message passing, immutable snapshots, or narrow synchronized ownership, and release locks before performing any external I/O.

## Transactions & side effects
- **Scope each transaction to one business operation** with guaranteed rollback on every error path via the language's scoping construct, keeping each transaction exclusive to a single request/task.
- **Keep network I/O outside open database transactions:** Execute HTTP calls, emails, or broker publishes before opening a transaction or after it commits so slow peers never hold DB locks and rollbacks never leave orphaned external effects.
- **Publish events only after commit:** Dispatch domain events to external systems after the Unit of Work commits, or persist them to an **outbox** table inside the same transaction for asynchronous relay.

## Language idioms
- **Go:** Pass `context.Context` first, derive timeouts (`context.WithTimeout` + `defer cancel()`), bound goroutines with `errgroup.WithContext`, clean up with `defer`, and run `go test -race ./...`.
- **Rust:** Rely on `Send`/`Sync` and RAII `Drop` for cleanup; verify `tokio::select!` cancellation safety; use `tokio::time::timeout` and bounded channels (`mpsc::channel(cap)`).
- **JavaScript / TypeScript:** Thread `AbortSignal` (`AbortController` / `AbortSignal.timeout`) into `fetch` and async flows; handle every Promise rejection (`Promise.allSettled` when partial failures matter); clean up timers and listeners on teardown.
- **Python:** Use `asyncio.TaskGroup` and `asyncio.timeout` (Python 3.11+; `asyncio.wait_for` on 3.10) for structured concurrency; manage resources with `with` / `async with` context managers.
- **PHP:** Configure explicit HTTP/DB connect and read timeouts; in long-running workers (Swoole, RoadRunner, queue consumers), clear ORM identity maps, reset per-request state, and guard against stale DB connections between jobs.
