# Concurrency & Reliability

> Reliable software assumes that networks stall, downstream services fail, and concurrent tasks race or get cancelled mid-flight. Bounding every I/O wait with timeouts, scoping concurrent lifetimes with structured concurrency, making retried operations idempotent, cleaning up resources deterministically, and minimizing shared mutable state prevent local faults from escalating into cascading outages.

## Origin & definitions
- **Stability patterns (Nygard):** Michael T. Nygard's *Release It!* (1st ed. 2007; 2nd ed. 2018, ch. 4–5) codifies production failure modes ("Stability Antipatterns" such as Unbounded Result Sets, Blocked Threads, Cascading Failures, and Dogpile) alongside their countermeasures:
  - **Timeouts:** Bounding how long a caller waits for an external call or resource acquisition so hung dependencies cannot exhaust threads, sockets, or memory.
  - **Circuit Breakers:** Detecting repeated failures to a downstream dependency and short-circuiting subsequent calls (Closed → Open → Half-Open) to shed load and let the dependency recover.
  - **Bulkheads:** Partitioning resource pools (threads, connections, queues) so a failure in one subsystem cannot starve unrelated subsystems.
  - **Fail Fast:** Rejecting work immediately when preconditions are unmet or a dependency is already known to be unhealthy, instead of queuing doomed requests.
- **Distributed failure modes & idempotency (Kleppmann):** Martin Kleppmann's *Designing Data-Intensive Applications* (2017, ch. 8 & ch. 11) shows that asynchronous networks cannot distinguish a slow node, a dropped request, and a dropped response. Consequently, at-least-once delivery and retries are unavoidable, making **idempotency** (an operation producing the same state whether applied once or multiple times) and **exponential backoff with jitter** essential to avoid duplicate side effects and synchronized retry storms.
- **Structured concurrency:** Coined by Martin Sústrik ("Structured Concurrency," 2016) and popularized by Nathaniel J. Smith ("Notes on structured concurrency, or: Go statement considered harmful," 2018) *(practitioner essays)*. Just as structured programming replaced arbitrary `goto` with lexical control blocks, structured concurrency binds the lifetime of spawned child tasks to a lexical parent scope: the parent cannot exit until all children finish or are cancelled, and errors or cancellations propagate deterministically across the task tree.
- **Resource & shared-state discipline (Bloch):** Joshua Bloch's *Effective Java* (3rd ed., 2018) formalizes deterministic resource cleanup (Item 9, `try`-with-resources over `try`-`finally`), disciplined synchronization of shared mutable data (Items 78–79), and preferring higher-level task/executor abstractions over raw threads (Item 80).

## Why it matters
- **Prevents cascading failures:** A single external HTTP or database call without a timeout can pin a worker indefinitely. Under steady traffic, hung workers exhaust the thread/connection pool and take down healthy endpoints that share the same process (Nygard 2018, ch. 4).
- **Stops resource leaks and zombie work:** Unstructured "fire-and-forget" tasks outlive the request that spawned them, silently swallow errors, hold open sockets or DB transactions, and keep burning CPU after the caller has already disconnected (Smith 2018).
- **Makes retries safe instead of destructive:** Retrying a non-idempotent charge, email, or inventory decrement after a network timeout causes double-billing or data corruption; retrying without jitter amplifies partial outages into thundering herds (Kleppmann 2017, ch. 8).
- **Eliminates data races and Heisenbugs:** Shared mutable state mutated across concurrent tasks introduces timing-dependent corruption and deadlocks that rarely reproduce in unit tests.

## Heuristics / actionable rules
- **Put explicit timeouts on every external I/O boundary:** Never rely on library defaults (many default to infinite wait). Set both connection and overall request/operation deadlines, and propagate remaining budget across downstream hops rather than resetting a fresh timeout at each layer (Nygard 2018, ch. 5).
- **Propagate cancellation end-to-end:** Pass a cancellation token/context through every async or blocking I/O boundary so client disconnects, parent timeouts, or sibling failures abort in-flight work promptly.
- **Scope concurrent tasks with structured concurrency:** Spawn child tasks inside an explicit task group/nursery/scope that awaits completion, cancels siblings on fatal error, and surfaces exceptions to the parent; avoid detached fire-and-forget tasks unless a supervised background queue owns their lifecycle (Smith 2018).
- **Design retried operations and queue consumers to be idempotent:** Attach caller-generated idempotency keys, use unique constraints or conditional updates (`WHERE version = ?`), and pair bounded retries with exponential backoff plus randomized jitter. Never retry non-transient errors (e.g., HTTP 400/401/403/422) (Kleppmann 2017, ch. 8 & 11).
- **Release resources deterministically on every path:** Acquire files, sockets, locks, DB transactions, and timers inside RAII scopes, `defer`, `with`, or `try`/`finally` blocks so early returns, exceptions, and cancellations never leak handles (Bloch 2018, Item 9).
- **Avoid shared mutable state across concurrent tasks:** Prefer immutable data, thread/task confinement, or message passing over shared locks. When shared mutation is unavoidable, keep critical sections minimal and never invoke alien callbacks or external I/O while holding a lock (Bloch 2018, Items 78–79).
- **Isolate pools and shed load at saturation:** Separate slow or flaky third-party integrations into dedicated connection/worker pools (bulkheads) and cap queue depths so overload fails fast instead of exhausting memory (Nygard 2018, ch. 5).

## Smells & violations
- **Infinite or missing timeouts:** `http.Get(url)`, `fetch(url)` without a signal, or DB queries with no statement timeout.
- **Fire-and-forget spawning:** Unawaited promises, detached goroutines (`go doWork()`), or raw threads with no cancellation handle, error channel, or shutdown hook.
- **Blind retries:** Fixed-interval `for i := 0; i < 5; i++` retry loops without jitter, without distinguishing transient vs. permanent errors, or wrapping non-idempotent writes.
- **Swallowed cancellation or errors:** Catching and ignoring cancellation exceptions or failing to check `ctx.Err()` in long loops.
- **Holding locks across I/O:** Acquiring a mutex and then performing a network call, disk sync, or callback inside the locked section.
- **Leaked handles on error paths:** Opening a connection or transaction and closing it only at the bottom of the happy path instead of in a scoped cleanup construct.
- **Unbounded concurrency or queues:** Launching `Promise.all(items.map(fetchItem))` or unbounded goroutines over an unpaginated list, overwhelming downstream services.

## Trade-offs, limits & counter-arguments
- **Timeouts vs. false aborts:** Aggressive timeouts fail legitimate slow requests and can trigger duplicate work if the server still completes the operation; overly generous timeouts delay failure detection and tie up pools. Tune timeouts to observed tail latency (p99) and pair them with idempotency *(author's synthesis)*.
- **Circuit breakers add state and operational complexity:** In small or low-traffic services, a poorly tuned circuit breaker can trip on a brief blip and cause self-inflicted downtime. Start with timeouts, bounded concurrency, and bulkheads before adding stateful circuit breakers *(author's synthesis)*.
- **Structured concurrency vs. intentionally decoupled work:** Some side effects (audit logging, webhook delivery, email sending) should outlive an HTTP response. Rather than spawning detached in-process tasks that die on process restart, hand them off to a durable, supervised queue or outbox (Kleppmann 2017, ch. 11).
- **Cancellation safety is non-trivial:** Aborting a task mid-operation can leave partially written state if the operation is not atomic or rollback-safe; cleanup paths themselves must be bounded and panic-free.

## Example
```go
// Bad: no timeout, detached goroutines, shared mutable map without sync, swallowed errors
func fetchAllBad(urls []string) map[string][]byte {
    results := map[string][]byte{}
    for _, u := range urls {
        go func(url string) {
            resp, err := http.Get(url) // infinite timeout, uncancelled
            if err != nil {
                return // error silently dropped
            }
            body, _ := io.ReadAll(resp.Body)
            resp.Body.Close()
            results[url] = body // data race on shared map
        }(u)
    }
    return results // returns before goroutines finish
}

// Good: deadline via context, structured concurrency (errgroup), bounded concurrency,
// explicit cleanup (defer), and race-free per-index writes
func fetchAll(ctx context.Context, client *http.Client, urls []string) ([][]byte, error) {
    ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
    defer cancel()

    g, ctx := errgroup.WithContext(ctx)
    g.SetLimit(8) // bulkhead / bounded concurrency

    results := make([][]byte, len(urls))
    for i, u := range urls {
        g.Go(func() error {
            req, err := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
            if err != nil {
                return err
            }
            resp, err := client.Do(req)
            if err != nil {
                return err
            }
            defer resp.Body.Close() // deterministic cleanup on every path

            if resp.StatusCode >= 400 {
                return fmt.Errorf("fetch %s: status %d", u, resp.StatusCode)
            }
            body, err := io.ReadAll(resp.Body)
            if err != nil {
                return err
            }
            results[i] = body // disjoint slot per task; no shared mutable contention
            return nil
        })
    }
    if err := g.Wait(); err != nil {
        return nil, err
    }
    return results, nil
}
```

## Language notes
- **Go:** Thread `context.Context` as the first parameter to propagate deadlines and cancellation across RPCs, HTTP requests, and DB queries (`QueryContext`). Use `golang.org/x/sync/errgroup` (with `SetLimit`) for structured concurrency, `defer` for deterministic cleanup (never inside unbounded loops without scoping), and run tests with `go test -race` to catch data races. Always configure `http.Client{Timeout: ...}` or request contexts instead of calling `http.Get`.
- **Rust:** Ownership and the `Send`/`Sync` marker traits prevent data races at compile time, while RAII (`Drop`) guarantees deterministic resource cleanup on unwind or early return. In async Rust (`tokio`), dropping a future cancels it at the next `.await` point—use `tokio::task::JoinSet` for structured task lifecycles, `tokio::time::timeout` for deadlines, and audit `tokio::select!` branches for **cancellation safety** so partial reads or state updates are not lost mid-await.
- **JavaScript / TypeScript:** Use `AbortController`, `AbortSignal`, and `AbortSignal.timeout(ms)` (combinable via `AbortSignal.any(...)`) to propagate cancellation and timeouts into `fetch`, timers, and streams. Prefer `Promise.allSettled` when independent tasks should report individual outcomes without losing errors, never leave promises unawaited (which triggers unhandled rejections), and always remove event listeners or `clearTimeout`/`clearInterval` handles on teardown.
- **Python:** Use `asyncio.TaskGroup` (Python 3.11+) for structured concurrency and `asyncio.timeout()` for deadlines; always re-raise `asyncio.CancelledError` after cleanup rather than swallowing it in broad `except BaseException:` blocks. Use `with` / `async with` and `contextlib.ExitStack` / `AsyncExitStack` for deterministic resource release, and set explicit `timeout=` arguments on `requests`/`httpx` calls.
- **PHP:** Traditional PHP-FPM isolates each request in a fresh memory space, masking state leaks—but long-running PHP workers (Swoole, RoadRunner, FrankenPHP, Symfony Messenger, Laravel Horizon queue consumers) keep processes alive across thousands of jobs. In long-running workers, reset per-request singletons, clear ORM identity maps (e.g., Doctrine `EntityManager::clear()`), reconnect stale DB sockets, and bound memory/job counts; in all modes, configure explicit connect and total timeouts on cURL, Guzzle, or PSR-18 HTTP clients.

## Related topics
- [immutability.md](./immutability.md), [deep-modules-and-complexity.md](./deep-modules-and-complexity.md), [evolution-and-backward-compatibility.md](./evolution-and-backward-compatibility.md)
- [../foundations/error-handling.md](../foundations/error-handling.md)
- [../patterns/proxy.md](../patterns/proxy.md), [../patterns/observer-pub-sub.md](../patterns/observer-pub-sub.md), [../patterns/unit-of-work.md](../patterns/unit-of-work.md)

## Skill seeds
### Candidate rules
- Set explicit connection and overall timeouts on every external network, database, and queue I/O call; never rely on unbounded defaults.
- Propagate cancellation tokens/contexts through all async and I/O call chains so abandoned requests stop consuming resources.
- Manage concurrent child tasks inside structured scopes (`errgroup`, `TaskGroup`, `JoinSet`, awaited groups) with bounded concurrency rather than detached fire-and-forget spawns.
- Make retried operations and message consumers idempotent (via idempotency keys or conditional writes) and use bounded exponential backoff with jitter on transient errors only.
- Acquire and release files, connections, locks, and timers via scoped cleanup (`defer`, `with`, RAII `Drop`, `try`/`finally`) so error and cancellation paths cannot leak resources.
- Avoid shared mutable state across concurrent tasks; prefer immutable data, disjoint ownership, or message passing, and never hold locks across external I/O.

### Review checklist
- Does every external HTTP, RPC, cache, and database call have an explicit timeout and cancellation signal?
- Can any spawned goroutine, async task, promise, or listener outlive its parent scope or silently drop errors?
- If this write or queue handler runs twice due to a timeout or redelivery, will it produce duplicate side effects?
- Are all opened handles, transactions, and locks guaranteed to close on early return, exception, and cancellation?
- Is any mutable state accessed concurrently without compile-time ownership, confinement, or minimal synchronization?

### Conflicts / tensions
- **Reliability safeguards vs. KISS / latency:** Adding retries, circuit breakers, and bulkheads introduces state and tuning surface; apply timeouts, idempotency, and bounded concurrency universally, and reserve stateful circuit breakers for high-fanout or flaky dependencies ([principle-conflicts.md](./principle-conflicts.md)).
- **Structured concurrency vs. fire-and-forget responsiveness:** Work that must outlive a user request should be offloaded to a durable queue rather than an unsupervised in-process task.

## References
- Bloch, J. *Effective Java*, 3rd ed. Addison-Wesley, 2018 (Items 9, 78–80).
- Kleppmann, M. *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media, 2017 (ch. 8 "The Trouble with Distributed Systems", ch. 11 "Stream Processing").
- Nygard, M. T. *Release It!: Design and Deploy Production-Ready Software*, 2nd ed. The Pragmatic Bookshelf, 2018 (ch. 4 "Stability Antipatterns", ch. 5 "Stability Patterns").
- Smith, N. J. "Notes on structured concurrency, or: Go statement considered harmful." vorpus.org, April 2018. https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/ *(practitioner essay)*
- Sústrik, M. "Structured Concurrency." 250bpm, 2016. https://www.250bpm.com/blog:71/ *(practitioner essay)*
- The Go Authors. "Go Concurrency Patterns: Context" / `context` package. https://pkg.go.dev/context
- Python Documentation. `asyncio` — Coroutines and Tasks (`TaskGroup`, `timeout`). https://docs.python.org/3/library/asyncio-task.html
- MDN Web Docs. `AbortController` / `AbortSignal`. https://developer.mozilla.org/en-US/docs/Web/API/AbortController
- Tokio Documentation. `tokio::select!` (Cancellation safety). https://docs.rs/tokio/latest/tokio/macro.select.html
