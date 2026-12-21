# Observability & Performance Hygiene

Load this reference when adding logging/telemetry, writing database queries in loops, or handling growing collections and list endpoints.

## Logging & observability
- **Use structured key-value logging:** Emit a stable, low-cardinality event message plus structured context fields (`logger.error("charge failed", { orderId, err })`) instead of string-interpolated prose or `print()`/`console.log()`.
- **Log or rethrow—never both:** Wrap and propagate errors with operation context internally; log once at the top-level boundary (HTTP handler, job worker, CLI entry point) that handles or terminates the failure.
- **Match log levels to actionability:** `ERROR` for failed work needing attention, `WARN` for recoverable anomalies/fallbacks, `INFO` for coarse boundary milestones (never per-item in tight loops), `DEBUG` for high-volume diagnostics.
- **Propagate correlation IDs and protect privacy:** Thread request/trace IDs through context and outbound headers; log opaque IDs (`userId`, `orderId`), never secrets, tokens, or raw PII.

## Performance hygiene
- **Eliminate N+1 I/O in loops:** Batch database queries (`WHERE id IN (...)`, `JOIN`, ORM eager loading) and external calls instead of querying per item inside a loop.
- **Bound every list query and batch:** Paginate endpoints and cap query sizes (`LIMIT`); stream large exports or files with cursors/iterators rather than loading unbounded tables into memory.
- **Avoid accidental $O(n^2)$ loops:** Index lookup collections into a `Set` or `Map`/dict before looping instead of calling `.includes()`/`in list` inside a loop; use localized mutation (local array/buffer, `strings.Builder`, `"".join()`) instead of copying arrays or strings on every iteration.
- **Project only needed fields:** Select required columns on wide tables and disable ORM change tracking for read-only queries.
- **Measure before micro-optimizing:** Fix algorithmic and I/O scaling upfront; do not trade readability or immutability for low-level speedups without a profile or benchmark.
