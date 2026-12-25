# Test Doubles & Contract Testing

Load this reference when choosing between real implementations, fakes, stubs, spies, and mocks, or when writing a fake or contract test.

## Meszaros test-double ladder (prefer higher on the list)

1. **Real implementation** — fastest and highest fidelity when deterministic and hermetic.
2. **Fake** — working lightweight implementation (e.g., in-memory `UserRepository` backed by a map, SQLite/test container). Verifies observable state and behavior without coupling to call counts.
3. **Stub** — returns canned answers for indirect inputs (e.g., fixed `Clock` returning `2026-01-01T00:00:00Z`). Keep stubs free of interaction assertions.
4. **Spy** — records outbound calls (captured emails, events, notifications) so tests assert *what* was sent at a boundary without brittle mock frameworks.
5. **Mock** — pre-programmed expectations on exact method calls and arguments. Reserve mocks strictly for side-effecting external boundaries where no state can be inspected (e.g., payment gateway, outbound webhook); verify boundary behavior rather than internal collaborator wiring.
6. **Dummy** — placeholder passed solely to satisfy a parameter signature and never used.

## Keeping fakes faithful (contract tests & anti-drift)

A fake that drifts from the real implementation creates false confidence (e.g., an in-memory repository ignoring uniqueness constraints or transaction rollbacks that PostgreSQL enforces).

- **Own the fake beside the real implementation.** Maintain it as shared test infrastructure owned by the same module rather than duplicating ad-hoc stubs across test files.
- **Run one shared contract suite against both Fake and Real:**
  ```ts
  // Shared contract suite executed in unit tests (Fake) and integration tests (Real)
  export function runOrderStoreContract(createStore: () => Promise<OrderStore>) {
    test('rejects duplicate idempotency key', async () => {
      const store = await createStore();
      await store.insert(order('key-1'));
      await assert.rejects(() => store.insert(order('key-1')), DuplicateKeyError);
    });
  }
  ```
- **Ground doubles in real evidence:** Base fake/stub responses on recorded fixtures, schema definitions, or real API docs rather than assumptions about third-party behavior.
- **Keep fakes narrow:** When a fake starts re-implementing a query planner or complex third-party semantics, replace it with a focused integration test against the real engine (SQLite, test container, local HTTP server).

## Guardrails

- **Wrap third-party SDKs before faking ("never mock what you don't own").** Isolate external HTTP/ORM/SDK clients behind a thin consumer-owned adapter and fake or integration-test your boundary instead of mocking SDK internals.
- **Fix chained mocks at the source:** When a test requires chained mocks (`mockA.getB().getC()`), fix the Law of Demeter violation in production code instead of building deeper mock chains.
- **Keep production design clean of mock-only interfaces:** Place seams at natural external I/O and architectural boundaries rather than introducing single-implementation `IFoo`/`FooImpl` interfaces solely to satisfy mockist unit tests.
