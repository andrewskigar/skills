# Language-Specific Testing Idioms

Load this reference when writing or reviewing tests in PHP, JavaScript/TypeScript/React, Go, Python, or Rust. For cross-language database, async, authz, and concurrency testing, see [`integration-and-boundaries.md`](integration-and-boundaries.md).

## PHP (PHPUnit / Pest)
- Choose `createStub()` vs. `createMock()` intentionally, and prefer small hand-written fakes implementing narrow boundary interfaces over heavy mock expectations.
- Inject `Psr\Clock\ClockInterface` (PSR-20) for deterministic time; use `#[DataProvider]` (PHPUnit) or `with(...)` datasets (Pest) for edge-case matrices; use framework DB transaction-rollback traits and reset fake clocks or static singletons in `tearDown()`.
- For property-based tests (parsers, Value Objects), use Eris or PhpQuickCheck when available.

## JavaScript / TypeScript / React (`node:test` / Vitest / Jest / Testing Library / Playwright)
- In Node.js projects without a third-party runner, use built-in `node:test` with `node:assert/strict` (always `await assert.rejects(...)` for async errors).
- For React, simulate real user interactions with `@testing-library/user-event` (over low-level `fireEvent`), query by accessible role/label/text, and await async UI transitions with `findBy*` / `waitFor` rather than manual timers or inspecting internal component state/hooks/CSS classes.
- Use fake timers (`vi.useFakeTimers()`) with mandatory restoration (`vi.useRealTimers()` in `afterEach`) instead of real `setTimeout` waits; prefer MSW or in-memory fakes over mocking `fetch` or internal modules with `vi.mock()`/`jest.mock()`.
- For E2E tests (Playwright/Cypress), use role-based locators and auto-waiting assertions for a few critical user journeys.
- For property-based tests (parsers, serializers, invariants), use `fast-check`.

## Go (`testing`)
- Use table-driven tests with `t.Run(tc.name, ...)` and mark assertion helpers with `t.Helper()`; use `go-cmp` (`cmp.Diff`) for readable structural diffs when available.
- Use `net/http/httptest` for HTTP handlers/clients, `t.TempDir()` for filesystem isolation, `t.Setenv()` for scoped env vars, `t.Cleanup()` for guaranteed teardown, and consumer-defined interfaces for lightweight struct fakes.
- Run with `go test -race ./...`; enable `t.Parallel()` only when tests share zero mutable package/fixture state (and never alongside `t.Setenv()`).
- For property-based and fuzz tests, use built-in `testing.F` (`go test -fuzz`) or `rapid`.

## Python (`pytest`)
- Prefer explicit `pytest` fixtures and `@pytest.mark.parametrize` over `unittest` class boilerplate; use factory fixtures instead of mutable session-scoped fixtures that leak state between tests.
- Pass fakes/protocols via dependency injection rather than brittle `unittest.mock.patch` target strings; use `tmp_path`, `monkeypatch`, `pytest.raises(ExpectedError, match=...)`, and an injected clock (or `time-machine`/`freezegun`).
- Configure `pytest-asyncio` in strict mode so async tests explicitly declare async execution and never silently pass unawaited.
- For property-based tests, use `hypothesis`.

## Rust (`#[cfg(test)]` & `tests/`)
- Place focused invariant tests in `#[cfg(test)] mod tests` alongside private helpers when needed, and black-box public-API integration tests in `tests/`.
- Use generic trait bounds (`impl Clock`, `impl Store`) with lightweight fake structs instead of macro mock libraries; prefer returning `Result` and asserting `Err(...)` variants over `#[should_panic]` unless testing a true panic contract (`#[should_panic(expected = "...")]`).
- For async and HTTP tests, use `tokio::time::pause()`/`advance()` for deterministic timers, `wiremock`/`httpmock` for local HTTP servers, and reviewed `insta` snapshots when asserting complex structured output.
- For property-based tests, use `proptest` or `quickcheck`.
