---
name: testing-craftsmanship
description: Behavior-first testing discipline, test doubles, deterministic seams, and test-suite maintainability in any language. Use when writing unit or integration tests, fixing flaky tests, adding characterization tests before refactoring, practicing TDD, or reviewing test code; includes idiom references for PHP, JavaScript/TypeScript/React, Go, Python, and Rust.
license: MIT
metadata:
  version: "1.3.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Behavior-first testing discipline for producing fast, deterministic, refactoring-resilient test suites.

## Workflow

1. **Match the repository's test harness.** Inspect existing test files, fixtures, helpers, and run commands first. Reuse the project's test runner, assertion style, file placement, naming convention, and factories.
2. **Choose the right test scope.**
   - *Pure domain logic & transformations*: fast, hermetic unit tests with zero I/O.
   - *Parsers, serializers, Value Object invariants, round-trips (`decode(encode(x)) == x`)*: add **property-based tests** alongside a few example-based cases.
   - *Persistence, serialization, HTTP handlers, or third-party adapters*: focused integration tests against real engines (in-memory/test DB, local HTTP server) rather than mocking the database driver.
   - *UI-heavy or CRUD-heavy features*: weight coverage toward component/integration tests that exercise real wiring; reserve end-to-end tests for a few critical user journeys.
   - *Legacy code lacking coverage*: write **characterization tests** around the observable boundary before refactoring internals.
   - *Flaky test*: reproduce the failure (repeat runs, randomized order, parallel mode), identify the nondeterminism source (time, randomness, ordering, shared state, network, concurrency), and fix the seam—never by raising timeouts or adding sleeps or retries.
3. **Load references for the current branch.**
   - Choosing between real implementations, fakes, stubs, spies, and mocks, or writing a fake → read [`references/test-doubles.md`](references/test-doubles.md).
   - Writing tests in a specific language or framework → read [`references/test-lang-idioms.md`](references/test-lang-idioms.md) (for other languages, follow the repository's test harness and official language testing guide).
   - Reviewing or refactoring existing test code → read [`references/test-smells.md`](references/test-smells.md).
4. **Write clear, self-contained tests.** Structure each test in **Arrange → Act → Assert** with a name describing the scenario and expected outcome.
5. **Run and verify.** Execute the test suite and confirm every new test fails when the behavior it protects is broken (for bug fixes and TDD, observe *red* before *green*). Answer every question in **Self-check** before finishing.

## Core testing heuristics

- **Test public behavior, never private internals.** Assert observable outputs, state transitions, and boundary effects through the unit's public API so internal refactoring never breaks valid tests.
- **Prefer real implementations, then fakes, over mocks.** Use real collaborators whenever they are fast and deterministic. When crossing an I/O or external boundary, prefer a lightweight in-memory *fake* over interaction-verifying *mocks* that lock tests to exact call sequences.
- **Make every test deterministic and hermetic.** Inject clocks, randomness, ID generators, and network/filesystem boundaries through seams. Await asynchronous work explicitly, and wait for eventual outcomes by polling with a deadline. Keep tests independent of wall-clock sleeps, external internet access, shared mutable test state, and execution order.
- **Prefer DAMP over DRY in test bodies.** Keep each test readable on its own (Descriptive And Meaningful Phrases). Extract noisy object-construction boilerplate into explicit test-data builders with sensible defaults, while keeping the inputs that matter and the assertions visible in the test body—avoid *Mystery Guest* hidden fixtures.
- **Test one logical behavior per test.** Each test should fail for one clear reason with an assertion message that explains what broke without reading the implementation. Assert on error types or codes rather than message text.
- **Cover boundaries and failure modes.** Test happy paths, empty/zero/max edges, invalid boundary inputs, time-zone/locale/precision edges where relevant, and error propagation—not trivial getters or language-guaranteed behavior.
- **Treat coverage as a floor, not a goal.** Use coverage reports to find untested behavior; a covered line without a meaningful assertion protects nothing.

## Test integrity

- **Keep existing tests authoritative.** When an existing test fails, fix the production code or raise the conflict with the user. Never delete, skip (`.skip`, `xfail`, `#[ignore]`, `t.Skip`), or loosen a test's assertions to get green; if you believe the test itself is wrong, explain why before changing it.
- **Derive expected values independently.** Compute expected outputs from the requirement, spec, or a hand calculation rather than running the code and pasting its current output. Characterization tests are the deliberate exception: they lock in current behavior before a refactor.
- **Create seams through injection.** Make code testable by passing collaborators through constructors or parameters, keeping production code free of test-only branches (`if (process.env.TEST)`), internals exported solely for tests, and single-implementation interfaces that exist only to be mocked. When code is hard to isolate (hidden globals, `new` inside domain logic), fix the design with the `software-craftsmanship` skill (consumer-owned interfaces at I/O boundaries, Composition Root) instead of mocking around it.

## Self-check before finishing

Re-read the test diff and answer each question. Fix every "no" before reporting the task complete.

1. **Behavior-focused**: If internal helper names or call order changed while behavior stayed the same, would every new test stay green?
2. **Real code exercised**: Does the code under test actually execute, with doubles replacing only true external boundaries—and is each fake covered by a contract test or kept trivially simple?
3. **Deterministic**: Is the diff free of sleeps, real clocks or randomness, shared mutable state, order dependence, and live network calls?
4. **Clear failure signal**: Do the test name and assertion alone identify the broken contract? For each new test, can you name the production line that, if broken, makes it fail?
5. **Integrity**: Were all existing tests kept intact (none deleted, skipped, or weakened), expected values derived from requirements, and production code kept free of test-only branches?
6. **Verified**: Did the relevant suite run and pass—and for bug fixes or TDD, did you observe the new test fail first?
