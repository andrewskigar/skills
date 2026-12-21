# Test Smells & Review Checklist

Load this reference when reviewing or refactoring existing test code.

## Test smells to eliminate

- **Overspecified Software / Fragile Test:** Asserting exact call counts, call order, or private state on internal collaborators (`expect(repo.find).toHaveBeenCalledTimes(1)`) so harmless refactoring breaks the suite.
- **Mystery Guest:** Test relies on hidden external files, global DB seeds, or distant `beforeEach` mutations so the reader cannot tell why an assertion passes. Replace with explicit test-data builders with sensible defaults, keeping relevant inputs visible in the test body.
- **Tautological / Change-Detector Test:** Mirroring the implementation's formula or mocking the unit under test so the test always passes even when the logic is wrong.
- **Flaky Test:** Depends on `sleep()`, system clock, random values, port collisions, live networks, or shared mutable fixtures across parallel tests. Fix the seam—never paper over flakiness with larger timeouts or retries.
- **Mocking what you don't own:** Directly mocking third-party HTTP/ORM SDK internals instead of testing your own thin adapter boundary.
- **Mock train wrecks (`mockA.getB().getC()`):** Signals a Law of Demeter violation in production code rather than a need for deeper mocks.
- **Brittle error-string assertions:** Asserting exact human-readable error message text instead of error type, code, or structured fields.
- **Unreviewed snapshot bloat:** Huge auto-updated snapshots (`-u`) that nobody reads and that fail on irrelevant formatting changes. Keep snapshots small, focused, and reviewed like any other assertion.
- **Assertion-free / coverage-chasing tests:** Executing code solely to hit a line-coverage target without asserting observable behavior.

## Test code review checklist

1. **Refactoring resilience:** If internal helper names, data structures, or call sequences changed while external behavior stayed the same, would these tests still pass?
2. **Double discipline:** Are mocks or patches verifying internal wiring where a real object or lightweight fake would suffice?
3. **Hermetic & deterministic:** Are tests free of sleeps, ambient clocks/randomness, shared mutable state, and live network calls?
4. **Readable on failure:** Does each test read top-to-bottom (Arrange → Act → Assert) without hunting through hidden setup, and does a failure immediately name the broken behavior?
5. **UI / E2E discipline:** Do UI tests query by accessible role/label/text and assert user-visible outcomes rather than internal state, hooks, or CSS classes?
