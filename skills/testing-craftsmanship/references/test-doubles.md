# Test Doubles, Smells & Language Idioms

## Meszaros test-double ladder (prefer higher on the list)

1. **Real implementation** — fastest and highest fidelity when deterministic and hermetic.
2. **Fake** — working lightweight implementation (e.g., in-memory `UserRepository` backed by a map, SQLite/test container). Verifies state/behavior without coupling to call counts.
3. **Stub** — returns canned answers for indirect inputs (e.g., fixed `Clock` returning `2026-01-01T00:00:00Z`). Avoid asserting calls on stubs.
4. **Spy** — records outbound calls (e.g., captured emails/events) so tests assert *what* was sent at a boundary without brittle mock frameworks.
5. **Mock** — pre-programmed expectations on exact method calls and arguments. Use sparingly at true side-effecting boundaries where no state can be inspected; never verify every internal collaborator call.
6. **Dummy** — placeholder passed only to satisfy a parameter signature and never used.

## Test smells to eliminate

- **Overspecified Software / Fragile Test**: asserting exact call counts/order on internal collaborators (`expect(repo.find).toHaveBeenCalledTimes(1)`) so harmless refactoring breaks the suite.
- **Mystery Guest**: test relies on hidden external files, global DB seeds, or distant `beforeEach` mutations so the reader cannot see why the assertion passes.
- **Tautological Test**: mirroring the implementation's formula or mocking the unit under test so the test always passes even when the logic is wrong.
- **Flaky Test**: depends on `sleep()`, system clock, random values, port collisions, or shared mutable fixtures across parallel tests.
- **Mocking what you don't own**: directly mocking third-party HTTP/ORM SDK internals instead of testing your own thin adapter boundary.

## Language idioms

- **PHP (PHPUnit / Pest):** Prefer small hand-written fakes implementing narrow boundary interfaces over heavy `$this->createMock()` expectations; use `#[DataProvider]` for edge-case matrices; reset static/container state between tests.
- **JavaScript / TypeScript / React (Vitest / Jest / Testing Library):** For React, query by accessible role/label/text and assert user-visible behavior (`Testing Library` principles)—never assert component internal state, hook call counts, or private implementation details. Use fake timers (`vi.useFakeTimers()`) instead of real `setTimeout` waits; prefer MSW / in-memory fakes over mocking `fetch` internals.
- **Go (`testing`):** Use table-driven tests with `t.Run(tc.name, ...)` and `t.Helper()` in assertion helpers. Use `net/http/httptest` for HTTP handlers/clients, `t.TempDir()` for filesystem tests, and consumer-defined interfaces for lightweight struct fakes. Run with `go test -race ./...`.
- **Python (`pytest`):** Prefer explicit `pytest` fixtures and `@pytest.mark.parametrize` over unittest inheritance boilerplate. Pass fakes/protocols via dependency injection rather than deep `unittest.mock.patch` strings that break on module renames; use `tmp_path` and `monkeypatch` cleanly.
- **Rust (`#[cfg(test)]` & `tests/`):** Place focused unit tests in `#[cfg(test)] mod tests` alongside private logic when testing invariants, and black-box public-API tests in `tests/`. Use generic trait bounds (`impl Clock`, `impl Store`) with lightweight fake structs instead of macro mock libraries.
