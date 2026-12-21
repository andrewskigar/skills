# Logging & Observability

> Maintainable systems are easy to diagnose when they fail in production. Structured, contextual logs, consistent severity levels, propagated correlation IDs, and the "log or rethrow, never both" rule turn telemetry into clear signal instead of noisy, duplicate, or privacy-leaking text.

## Origin & definitions
- **Site Reliability Engineering & Monitoring:** Betsy Beyer, Chris Jones, Jennifer Petoff, and Niall Richard Murphy (eds.) in *Site Reliability Engineering* (O'Reilly, 2016, ch. 6 "Monitoring Distributed Systems") define the **Four Golden Signals** (latency, traffic, errors, saturation) and distinguish actionable alerts from noisy diagnostic output.
- **OpenTelemetry** (`https://opentelemetry.io/docs/concepts/signals/`) standardizes the three core telemetry signals—**logs**, **metrics**, and **traces**—linked by shared trace/request context (W3C Trace Context, `https://www.w3.org/TR/trace-context/`).
- **Structured logging:** Emitting machine-parseable key-value fields (`{"event":"payment_failed","orderId":"ord-1","err":"timeout"}`) rather than interpolated prose strings so logs can be filtered, aggregated, and alerted on reliably.

## Why it matters
- **Fast root-cause analysis:** When an incident happens, structured fields (`requestId`, `userId`, `orderId`, `durationMs`) let engineers isolate a failing request across services in seconds.
- **Avoids log-and-throw noise:** Catching an error, logging it at `ERROR`, and rethrowing it causes every layer up the stack to log the same failure again, flooding alerts and obscuring the real failure count.
- **Protects privacy and performance:** Logging full request/response bodies leaks PII/credentials and can blow up storage budgets or block hot paths.

## Heuristics / actionable rules
- **Use structured key-value logging:** Emit a stable, low-cardinality event message plus structured context fields (`logger.error("charge failed", { orderId, provider, err })`) rather than string-interpolated prose.
- **Log or rethrow—never both:** Wrap and propagate errors with domain context as they travel up the call stack; log once at the top-level boundary (HTTP handler, job worker, CLI entry point) that actually handles or terminates the failure.
- **Choose log levels deliberately:**
  - `ERROR`: operation failed and requires attention or dropped user work.
  - `WARN`: recoverable anomaly or degraded fallback (e.g., retry triggered, stale cache served).
  - `INFO`: coarse lifecycle and business-boundary milestones (service start, job completed)—never per-item inside tight loops.
  - `DEBUG`: high-volume diagnostic detail disabled by default in production.
- **Propagate correlation / trace IDs:** Thread request or trace IDs through context objects and outbound HTTP/queue headers so downstream logs and errors tie back to the originating request.
- **Keep secrets and PII out of logs:** Log opaque IDs (`userId`, `accountId`), never passwords, auth tokens, API keys, credit card numbers, or raw personal data.
- **Instrument I/O boundaries:** Record latency and error outcomes around external calls (DB, HTTP, queues) rather than sprinkling ad-hoc `print()` statements.

## Smells & violations
- **Log-and-rethrow cascades:** Every layer catches, calls `logger.error(e)`, and rethrows, producing 5 duplicate alerts for 1 failure.
- **`print()` / `console.log()` in production paths:** Unstructured, unlevelled stdout noise that bypasses log routing and sinks.
- **High-cardinality message strings:** `logger.info("Processed order " + id + " for " + email)`—impossible to group or count cleanly and leaks PII.
- **Loop logging at `INFO`/`WARN`:** Logging once per row in a 100k-record batch, drowning out real errors and saturating disk/network I/O.
- **Silent catch with only a log:** Catching an exception, logging it, and returning `null`/success so callers proceed with corrupted state.

## Trade-offs, limits & counter-arguments
- **Volume vs. visibility:** Over-logging at `INFO` increases cost and hides signal; under-logging boundary failures makes incidents un-debuggable. Log at boundaries and state transitions, not every internal helper call *(author's synthesis)*.
- **Metrics vs. logs:** High-frequency counts and latencies belong in metrics (counters, histograms) rather than per-event log lines; logs are for discrete, contextual events and failures.

## Example
```ts
// Bad: log-and-rethrow + interpolated PII + no correlation context
async function chargeOrder(order: Order) {
  try {
    return await gateway.charge(order.id, order.total);
  } catch (err) {
    console.error(`Failed charging ${order.customerEmail} for ${order.id}: ${err}`);
    throw err; // caller will log this again
  }
}

// Good: wrap with domain context internally; log once with structured fields at the boundary
async function chargeOrder(order: Order) {
  try {
    return await gateway.charge(order.id, order.total);
  } catch (err) {
    throw new PaymentError(`charge order ${order.id}`, { cause: err });
  }
}
// At the HTTP/worker boundary:
// logger.error('checkout failed', { requestId, orderId, err });
```

## Language notes
- **Go:** Use the standard `log/slog` structured logger (`slog.ErrorContext(ctx, "checkout failed", "order_id", id, "err", err)`); avoid `fmt.Println` in production code.
- **Rust:** Use `tracing` (`#[tracing::instrument]`, structured fields) so spans, logs, and OpenTelemetry traces share one context.
- **Python:** Use `logging` (or `structlog`) with `extra={...}` structured fields and lazy formatting (`logger.error("charge failed", extra={"order_id": id}, exc_info=True)`); never use `print()` in libraries or services.
- **JavaScript / TypeScript:** Use a structured JSON logger (Pino, Winston) passed via DI or request context; avoid `console.log` in backend services.
- **PHP:** Depend on PSR-3 (`Psr\Log\LoggerInterface`) with message placeholders and a structured `$context` array (`$logger->error('Charge failed', ['order_id' => $id, 'exception' => $e])`).

## Related topics
- [error-handling.md](./error-handling.md), [security-baseline.md](./security-baseline.md)
- [../architecture/concurrency-and-reliability.md](../architecture/concurrency-and-reliability.md)

## Skill seeds
### Candidate rules
- Use structured key-value logging with stable event names; avoid `print()`/`console.log()` in production code.
- Log or rethrow, never both: wrap and propagate errors with context internally, and log once at the top-level handling boundary.
- Propagate request/trace correlation IDs across async and network boundaries.
- Never log secrets, credentials, tokens, or raw PII; log opaque IDs instead.
- Match log levels to actionability (`ERROR` for failures, `WARN` for recoverable anomalies, `INFO` for coarse boundary milestones, `DEBUG` for high-volume diagnostics—never `INFO` inside tight loops).

### Review checklist
- Does any catch block both log an error and rethrow it?
- Are production paths free of ad-hoc `print()`/`console.log()` calls?
- Could any logged object or message leak credentials, tokens, or PII?
- Do boundary logs include stable event names and correlation/domain IDs?

### Conflicts / tensions
- **Observability vs. security/privacy:** Rich diagnostic context accelerates debugging, but dumping raw inputs or headers leaks secrets and PII; log explicit allowlisted fields instead ([security-baseline.md](./security-baseline.md)).

## References
- Beyer, B., Jones, C., Petoff, J., Murphy, N. R. (eds.). *Site Reliability Engineering: How Google Runs Production Systems*. O'Reilly Media, 2016 (ch. 6 "Monitoring Distributed Systems"). https://sre.google/sre-book/monitoring-distributed-systems/
- OpenTelemetry Documentation. "Signals (Traces, Metrics, Logs)." https://opentelemetry.io/docs/concepts/signals/
- W3C. "Trace Context." https://www.w3.org/TR/trace-context/
