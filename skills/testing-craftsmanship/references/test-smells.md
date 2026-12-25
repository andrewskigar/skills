# Test Smells & Review Guide

Load this reference when reviewing or refactoring existing test code. Core self-check gates live in `SKILL.md`; this catalog targets recurring structural smells in existing suites.

## Test smells to eliminate

- **Overspecified / Fragile Test:** Asserting exact call counts, call order, or private state on internal collaborators (`expect(repo.find).toHaveBeenCalledTimes(1)`) so harmless refactoring breaks the suite. Replace with observable state or output assertions.
- **Vacuous / False-Green Test:** Unawaited async assertions, bare `try { act(); } catch (e) { assert(e); }` blocks that pass if nothing throws, or loops over empty result sets (`for (const x of rows) assert(x)`). Replace with awaited runner matchers and explicit length/exact-value assertions.
- **Mystery Guest:** Tests depending on hidden external files, global DB seeds, or distant `beforeEach` mutations so failures cannot be diagnosed in place. Replace with explicit test-data builders with sensible defaults, keeping decisive inputs visible in the test body.
- **Tautological / Change-Detector Test:** Re-implementing the production formula inside the test or mocking the unit under test so bugs stay green. Derive expected outputs independently from the specification.
- **Shared-Fixture Poisoning & Flaky Tests:** Tests coupled by shared mutable state, uncleaned fake timers/env vars, fixed ports, wall-clock `sleep()`, or live networks. Isolate per test with guaranteed teardown (`integration-and-boundaries.md`) and injected seams.
- **Mocking What You Don't Own & Mock Train Wrecks:** Directly mocking third-party HTTP/ORM SDK internals or chaining mocks (`mockA.getB().getC()`). Wrap external SDKs behind thin adapters and fix Law of Demeter violations in production code.
- **Brittle UI / E2E Locators & Error-String Assertions:** Querying DOM elements by CSS class/internal structure or matching exact human-readable error prose. Query by accessible role/label/text and assert error types, codes, or structured fields.
- **Unreviewed Snapshot Bloat:** Oversized auto-updated snapshots (`-u`) that mask regressions and fail on irrelevant formatting noise. Keep snapshots small, focused, and reviewed line-by-line.
- **Slow-Suite Creep:** Running full browser/E2E or heavyweight container boot for pure business-rule variations. Push combinatorial edge cases down to fast unit/component tests and keep E2E suites to critical user journeys.

## Review focus for test PRs

1. **Failure diagnosis speed:** When any single test fails in CI, does its name and diff immediately pinpoint the broken user/API contract without reading distant setup?
2. **Vacuous-test audit:** Could deleting or inverting the production code under test still leave any new test green?
3. **Suite velocity & scope:** Are fast unit tests covering pure branching logic, focused integration tests covering real boundaries, and E2E tests reserved for critical paths?
4. **UI & snapshot hygiene:** Do UI tests assert accessible user-visible outcomes, and are any snapshots minimal and intentional?
