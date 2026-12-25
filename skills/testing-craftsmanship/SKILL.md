---
name: testing-craftsmanship
description: Behavior-first testing discipline, deterministic seams, test doubles, and suite maintainability in any language. Use when writing unit, integration, regression, property, or characterization tests, practicing TDD, diagnosing failing or flaky tests, choosing test doubles/fakes, or reviewing test code; includes idiom references for PHP, JavaScript/TypeScript/React, Go, Python, and Rust.
license: MIT
metadata:
  version: "1.4.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Behavior-first discipline for fast, deterministic, refactoring-resilient test suites.

## Workflow

1. **Match the repository's test harness.** Inspect existing test files, fixtures, helpers, and run commands first, and reuse the project's runner, assertion style, file placement, naming convention, and builders. Done when you know the exact test command, 1–2 analogue test files, and existing fixtures/builders to reuse.
2. **Choose scope and workflow branch.**
   - *Pure domain logic & transformations*: fast, hermetic unit tests with zero I/O.
   - *Parsers, serializers, Value Object invariants, round-trips (`decode(encode(x)) == x`)*: pair **property-based tests** with focused example cases.
   - *Persistence, serialization, HTTP handlers, or third-party adapters*: focused integration tests against real engines (in-memory/test DB, local HTTP server) rather than mocking the database driver.
   - *UI-heavy or CRUD-heavy features*: weight coverage toward component/integration tests exercising real wiring; reserve end-to-end tests for critical user journeys.
   - *Bug-fix regression*: reproduce at the lowest public seam first, confirm failure **for the reported defect** (not an import/setup error), fix the root cause, then cover adjacent boundary cases.
   - *TDD (vertical slices)*: write one failing test → minimal implementation → verify green → repeat, instead of writing a batch of speculative tests upfront before the design settles.
   - *Legacy code lacking coverage*: write **characterization tests** around the observable public seam before refactoring, explicitly label accidental/quirky behaviors as characterization tests, refactor under green, and replace them when behavior intentionally changes.
   - *Flaky test*: reproduce the failure (repeat runs, randomized order, parallel mode), pinpoint the nondeterminism source (time, randomness, ordering, shared state, network, concurrency), and fix the seam—never by raising timeouts, adding sleeps, or retrying.
3. **Load branch references before writing or reviewing.**
   - Choosing between real implementations, fakes, stubs, spies, and mocks, or writing a fake/contract test → [`references/test-doubles.md`](references/test-doubles.md).
   - Testing databases, async workflows, HTTP/authz boundaries, rollbacks, idempotency, or concurrency → [`references/integration-and-boundaries.md`](references/integration-and-boundaries.md).
   - Writing tests in PHP, JS/TS/React, Go, Python, or Rust → [`references/test-lang-idioms.md`](references/test-lang-idioms.md) (for other languages, follow the repository's test harness and official language testing guide).
   - Reviewing or refactoring existing test code → [`references/test-smells.md`](references/test-smells.md).
4. **Write clear, self-contained tests.** Structure each test in **Arrange → Act → Assert** with a name describing the scenario and expected outcome.
5. **Run and verify.** Execute the test suite **after your final edit** and confirm relevant tests ran (>0). For bug fixes and TDD, observe *red* on the real failure before turning *green*; for test-after authoring, verify each new test makes a non-vacuous assertion tied to a specific production behavior. Answer every question in **Self-check before finishing** before reporting done.

## Core testing heuristics

- **Test public behavior, never private internals.** Assert observable outputs, state transitions, and boundary effects through the public API so internal refactoring keeps valid tests green.
- **Prefer real implementations, then fakes, over mocks.** Use real collaborators whenever they are fast and deterministic; across external I/O boundaries, prefer lightweight in-memory *fakes* over interaction-verifying *mocks* that couple tests to call order.
- **Make every test deterministic and hermetic.** Inject clocks, randomness, ID generators, and network/filesystem boundaries through explicit seams. Await all async work, poll eventual outcomes with a bounded deadline, and restore patched globals/timers in teardown so tests run reliably in any order and in parallel without wall-clock sleeps or external network calls.
- **Guard against vacuous (false-green) tests.**
  - Always `await` async assertions and rejection matchers (unawaited promises pass silently).
  - Use the runner's rejection/exception matcher (`assert.rejects`, `expect(...).rejects`, `pytest.raises`, `expectException`)—never bare `try { act(); } catch (e) { assert(e); }`, which passes silently if `act()` stops throwing.
  - Assert non-emptiness or exact length before asserting inside a loop (`for (const x of rows) assert(x)` passes vacuously on `[]`).
- **Prefer DAMP over DRY in test bodies.** Keep each test readable top-to-bottom (Descriptive And Meaningful Phrases): extract noisy construction boilerplate into explicit test-data builders with sensible defaults while keeping relevant inputs and assertions visible in the test body.
- **Test one logical behavior per test.** Each test fails for one clear reason with a message naming the broken contract; assert error types, codes, or structured fields instead of brittle prose.
- **Cover boundaries and failure modes.** Test happy paths, empty/zero/max edges, invalid boundary inputs, timezone/locale/precision edges where relevant, and error propagation—skip trivial getters and language-guaranteed behavior.
- **Treat coverage as a floor, not a goal.** Use coverage to locate untested behavior; every covered line needs a meaningful assertion on observable behavior.

## Test integrity

- **Keep existing tests authoritative.** When an existing test fails, fix the production code or surface the conflict to the user. Never delete, skip (`.skip`, `xfail`, `#[ignore]`, `t.Skip`), or weaken assertions to get green; if a test genuinely contradicts requirements, explain why before modifying it.
- **Derive expected values independently.** Compute expected outputs from the requirement, spec, or a hand calculation instead of copying the code's current output (characterization tests before a refactor are the explicit exception).
- **Create seams through injection.** Pass collaborators through constructors or parameters so production code stays free of test-only branches (`if (process.env.TEST)`), test-only exports, and single-implementation interfaces created solely for mocking. When hidden globals or embedded `new` calls block isolation, fix the design with `software-craftsmanship` (if installed; otherwise extract narrow consumer-owned interfaces at external I/O edges and wire them at the Composition Root).

## Self-check before finishing

Re-read the test diff after your final edit and answer each question. Fix every "no" before reporting done.

1. **Behavior-focused**: If internal helper names or call order changed while behavior stayed the same, would every new test stay green?
2. **Real code exercised**: Does the code under test actually run, with doubles replacing only external boundaries—and is each fake covered by a contract test or kept trivially simple?
3. **Deterministic & isolated**: Is the diff free of sleeps, real clocks/randomness, shared mutable state, leaked patches/timers, order dependence, and live network calls?
4. **Clear, non-vacuous failure signal**: Are all async assertions awaited, error paths verified with runner matchers (zero bare `try/catch`), looped assertions guarded by exact-length/non-empty checks, and can you name the production line that breaks each new test?
5. **Integrity**: Were existing tests kept intact, expected values derived independently, and production code kept free of test-only branches?
6. **Verified**: Did the relevant suite run and pass **after the final edit** (with >0 relevant tests executing)—and for bug fixes or TDD, did you observe *red* on the real defect first?
