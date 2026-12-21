# Concurrency, Timeouts & Reliability

Load this reference when writing async/concurrent code, background workers, network/I/O clients, retries, database transactions, or resource-lifecycle logic.

## Timeouts, cancellation & structured concurrency
- **Put an explicit timeout on every external I/O call** (HTTP, DB queries, RPC, locks, queues). Never rely on unbounded defaults that allow hung peers to exhaust threads or connections.
- **Propagate cancellation end-to-end:** Pass cancellation tokens/contexts down the call chain so aborted requests stop downstream work immediately.
- **Use structured concurrency:** Bound spawned tasks to a lexical parent scope so child tasks cannot outlive their caller, leak silently, or drop errors.
- **Isolate failure domains:** Bound concurrency (worker pools / semaphores / bulkheads) and avoid unbounded queues or fan-outs that amplify load spikes.

## Idempotency, retries & resource cleanup
- **Make retriable operations idempotent:** Use idempotency keys, natural unique constraints, or conditional state transitions before retrying writes or processing at-least-once queue messages.
- **Retry only transient failures with exponential backoff and jitter**—and cap attempts. Never retry validation/4xx errors or non-idempotent side effects blindly.
- **Bind resource cleanup to lexical scope:** Always release files, sockets, locks, DB transactions, and event listeners on every exit path (including errors/cancellations).
- **Avoid shared mutable state across concurrent tasks:** Prefer message passing, immutable snapshots, or narrow synchronized ownership, and never hold a lock across external I/O.

## Transactions & side effects
- **Scope each transaction to one business operation** and guarantee rollback on every error path with the language's scoping construct; never share a transaction across concurrent requests.
- **Keep network I/O outside open database transactions:** Call HTTP APIs, send email, or publish to brokers before the transaction opens or after it commits, so slow peers cannot hold locks and a rollback cannot leave external effects behind.
- **Publish events only after commit:** Dispatch domain events to external systems after the Unit of Work commits, or write them to an **outbox** table in the same transaction and relay them asynchronously.

## Language idioms
- **Go:** Pass `context.Context` first, derive timeouts (`context.WithTimeout` + `defer cancel()`), bound goroutines with `errgroup.WithContext`, clean up with `defer`, and run tests with `go test -race ./...`.
- **Rust:** Rely on `Send`/`Sync` and RAII `Drop` for cleanup; be careful with `tokio::select!` cancellation safety; use explicit `tokio::time::timeout` and bounded channels (`mpsc::channel(cap)`).
- **JavaScript / TypeScript:** Thread `AbortSignal` (`AbortController` / `AbortSignal.timeout`) into `fetch` and async flows; handle every Promise rejection (`Promise.allSettled` when partial failures matter); clean up timers and listeners on teardown.
- **Python:** Use `asyncio.TaskGroup` and `asyncio.timeout` (3.11+) for structured concurrency; manage resources with `with` / `async with` context managers.
- **PHP:** Always configure explicit HTTP/DB connect & read timeouts; in long-running workers (Swoole, RoadRunner, queue consumers), clear ORM identity maps, reset per-request state, and guard against stale DB connections between jobs.
