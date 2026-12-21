# Test Doubles & Contract Testing

Load this reference when choosing between real implementations, fakes, stubs, spies, and mocks, or when writing a fake.

## Meszaros test-double ladder (prefer higher on the list)

1. **Real implementation** — fastest and highest fidelity when deterministic and hermetic.
2. **Fake** — working lightweight implementation (e.g., in-memory `UserRepository` backed by a map, SQLite/test container). Verifies state/behavior without coupling to call counts.
3. **Stub** — returns canned answers for indirect inputs (e.g., fixed `Clock` returning `2026-01-01T00:00:00Z`). Avoid asserting calls on stubs.
4. **Spy** — records outbound calls (e.g., captured emails/events) so tests assert *what* was sent at a boundary without brittle mock frameworks.
5. **Mock** — pre-programmed expectations on exact method calls and arguments. Use sparingly at true side-effecting boundaries where no state can be inspected (e.g., payment gateway, outbound webhook); never verify every internal collaborator call.
6. **Dummy** — placeholder passed only to satisfy a parameter signature and never used.

## Keeping fakes faithful (contract tests)

A fake that drifts from the real implementation creates false confidence (e.g., an in-memory repository ignoring uniqueness constraints or transaction rollbacks that PostgreSQL enforces).

- **Own the fake beside the real implementation.** Treat the fake as production-grade test infrastructure maintained by the same module, not an ad-hoc stub copied across test files.
- **Run a shared contract test suite** against both the real implementation (in integration tests) and the fake (in unit tests) so both honor the same edge cases, errors, and invariants.
- **Keep fakes narrow.** If a fake starts re-implementing a query engine or complex third-party semantics, replace it with a focused integration test against the real engine (e.g., SQLite, test container, local HTTP server).

## Guardrails

- **Never mock what you don't own.** Wrap third-party HTTP/ORM/SDK clients behind a thin consumer-owned adapter and fake or integration-test your boundary instead of mocking SDK internals.
- **Treat chained mocks (`mockA.getB().getC()`) as a design smell.** Rather than building deeper mock chains, fix the Law of Demeter violation in production code (`software-craftsmanship`).
- **Avoid test-induced design damage.** Do not introduce single-implementation `IFoo`/`FooImpl` interfaces solely to satisfy a mockist unit test; place seams at natural I/O and architectural boundaries.
