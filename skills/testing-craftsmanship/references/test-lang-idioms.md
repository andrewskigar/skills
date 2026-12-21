# Language-Specific Testing Idioms

Load this reference when writing or reviewing tests in PHP, JavaScript/TypeScript/React, Go, Python, or Rust.

- **PHP (PHPUnit / Pest):**
  - Use `createStub()` vs. `createMock()` intentionally, and prefer small hand-written fakes implementing narrow boundary interfaces over heavy `$this->createMock()` expectations.
  - Inject `Psr\Clock\ClockInterface` (PSR-20) for deterministic time; use `#[DataProvider]` for edge-case matrices; reset static/container state between tests.
  - For property-based tests (parsers, Value Objects), use Eris or PhpQuickCheck when available.

- **JavaScript / TypeScript / React (Vitest / Jest / Testing Library / Playwright):**
  - For React, query by accessible role/label/text and assert user-visible behavior (`Testing Library` principles)—never assert component internal state, hook call counts, or CSS class names.
  - Use fake timers (`vi.useFakeTimers()`) instead of real `setTimeout` waits; prefer MSW or in-memory fakes over mocking `fetch` or internal modules with `vi.mock()`/`jest.mock()`.
  - For E2E tests (Playwright/Cypress), use role-based locators and auto-waiting assertions rather than fixed sleeps; keep E2E suites to a few critical journeys.
  - For property-based tests (parsers, serializers, invariants), use `fast-check`.

- **Go (`testing`):**
  - Use table-driven tests with `t.Run(tc.name, ...)` and mark assertion helpers with `t.Helper()`.
  - Use `net/http/httptest` for HTTP handlers/clients, `t.TempDir()` for filesystem tests, and consumer-defined interfaces for lightweight struct fakes.
  - Run with `go test -race ./...`; use `t.Parallel()` when tests are hermetic.
  - For property-based / fuzz tests, use built-in `testing.F` (`go test -fuzz`) or `rapid`.

- **Python (`pytest`):**
  - Prefer explicit `pytest` fixtures and `@pytest.mark.parametrize` over `unittest` inheritance boilerplate.
  - Pass fakes/protocols via dependency injection rather than deep `unittest.mock.patch` target strings that break on module renames; use `tmp_path` and `monkeypatch` cleanly.
  - For property-based tests, use `hypothesis`.

- **Rust (`#[cfg(test)]` & `tests/`):**
  - Place focused unit tests in `#[cfg(test)] mod tests` alongside private logic when testing invariants, and black-box public-API tests in `tests/`.
  - Use generic trait bounds (`impl Clock`, `impl Store`) with lightweight fake structs instead of macro mock libraries.
  - For property-based tests, use `proptest` or `quickcheck`.

## Database & async isolation (all languages)
- **Isolate database tests:** Wrap each test in a rolled-back transaction, or use a dedicated ephemeral schema/container with unique per-test IDs so tests can run in parallel without interfering.
- **Await all async work:** Never leave detached promises, goroutines, or background tasks running past test teardown; poll with a bounded deadline when verifying eventual outcomes.
