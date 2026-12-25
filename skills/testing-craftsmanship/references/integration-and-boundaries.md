# Integration, Isolation & Boundary Testing

Load this reference when testing databases, async workflows, HTTP/API boundaries, authorization, transactions, idempotency, or concurrency in any language.

## Database & local resource isolation
- **Isolate database tests per test case:** Wrap each test in a rolled-back transaction, or run against an ephemeral per-test schema/container with unique per-test IDs so tests execute safely in parallel without cross-test interference.
- **Keep local resources hermetic:** Bind test HTTP servers to ephemeral ports (`:0`), write filesystem fixtures only inside per-test temp directories (`t.TempDir()`, `tmp_path`, `mkdtemp`), and generate unique identifiers per test instead of fixed global IDs.
- **Guarantee teardown restoration:** Always register cleanup in a guaranteed teardown hook (`t.Cleanup`, `afterEach`, `yield` fixture, RAII `Drop`) whenever a test mutates environment variables, clocks, fake timers, or module state so a failing assertion never poisons subsequent tests.

## Async completion & eventual outcomes
- **Await every async operation before the test exits:** Ensure zero detached promises, goroutines, background workers, or open handles outlive the test case.
- **Poll eventual outcomes with a bounded deadline:** When verifying genuinely asynchronous transitions (queue consumers, async DOM updates), poll an observable state change until a short deadline rather than sleeping a fixed duration.

## Security, authorization & negative boundary tests
- **Test authorization negatively on every protected endpoint/use case:** Verify unauthenticated callers receive `401`, authenticated callers targeting another user's or tenant's resource receive `403`/`404` (object-level authz), and unauthorized requests leave persisted state unchanged.
- **Verify invalid boundary inputs cause zero side effects:** Confirm malformed payloads (`400`/validation error) neither persist partial rows nor emit outbound events/notifications.

## Rollbacks, idempotency & concurrency
- **Verify atomic rollbacks:** Force a downstream failure mid-transaction and assert persisted state remains completely unchanged and no post-commit side effects (emails, webhooks, events) fired.
- **Verify idempotency under replay:** Submit the same operation twice with identical idempotency keys and assert one stored record, one side effect, and consistent return output.
- **Test concurrency with synchronization, not sleeps:** Coordinate overlapping operations with barriers/latches/channels and run with the language's race detector (`go test -race`, TS/Rust concurrency checks) to expose lost updates or double-writes deterministically.
