---
name: testing-craftsmanship
description: Behavior-first testing discipline, test doubles, deterministic seams, and test-suite maintainability. Use when writing unit or integration tests, fixing flaky tests, adding characterization tests before refactoring, practicing TDD, or reviewing test code across PHP, JavaScript/TypeScript/React, Go, Python, or Rust.
license: MIT
metadata:
  version: "1.1.0"
  compatibility: "Agent Skills spec (Claude Code, Antigravity, Pi, Codex)"
---

Behavior-first testing discipline for producing fast, deterministic, refactoring-resilient test suites.

## Workflow

1. **Match the repository's test harness.** Inspect existing test files, fixtures, helpers, and run commands first. Reuse the project's test runner, assertion style, and factories.
2. **Choose the right test scope.**
   - *Pure domain logic & transformations*: fast, hermetic unit tests with zero I/O.
   - *Persistence, serialization, HTTP handlers, or third-party adapters*: focused integration tests against real engines (in-memory/test DB, local HTTP server) rather than mocking the database driver.
   - *Legacy code lacking coverage*: write **characterization tests** around the observable boundary before refactoring internals.
3. **Load test-double & language guidance when needed.**
   - Choosing between real implementations, fakes, stubs, spies, and mocks, or checking language-specific test idioms → read [`references/test-doubles.md`](references/test-doubles.md).
4. **Write clear, self-contained tests.** Structure each test in **Arrange → Act → Assert** with a name describing the scenario and expected outcome.
5. **Run and verify.** Execute the test suite and confirm every new test fails when the behavior it protects is broken (for bug fixes and TDD, observe *red* before *green*). Complete the **Self-check** below before finishing.

## Core testing heuristics

- **Test public behavior, never private internals.** Assert observable outputs, state transitions, and boundary effects through the unit's public API so internal refactoring never breaks valid tests.
- **Prefer real implementations, then fakes, over mocks.** Use real collaborators whenever they are fast and deterministic. When crossing an I/O or external boundary, prefer a lightweight in-memory *fake* over interaction-verifying *mocks* that lock tests to exact call sequences.
- **Make every test deterministic and hermetic.** Inject clocks, randomness, ID generators, and network/filesystem boundaries through seams. Never rely on wall-clock sleeps, external internet access, shared mutable test state, or execution order.
- **Prefer DAMP over DRY in test bodies.** Keep each test readable on its own (Descriptive And Meaningful Phrases). Extract noisy object-construction boilerplate into explicit builder/factory helpers with sensible defaults, while keeping the relevant inputs and assertions visible in the test body—avoid *Mystery Guest* hidden fixtures.
- **Test one logical behavior per test.** Each test should fail for one clear reason with an assertion message that explains what broke without reading the implementation.
- **Cover boundaries and failure modes.** Test happy paths, empty/zero/max edges, invalid boundary inputs, and error propagation—not trivial getters or language-guaranteed behavior.

## Test integrity

- **Keep existing tests authoritative.** When an existing test fails, fix the production code or raise the conflict with the user. Never delete, skip (`.skip`, `xfail`, `#[ignore]`, `t.Skip`), or loosen a test's assertions to get green; if you believe the test itself is wrong, explain why before changing it.
- **Derive expected values independently.** Compute expected outputs from the requirement, spec, or a hand calculation rather than running the code and pasting its current output. Characterization tests are the deliberate exception: they lock in current behavior before a refactor.
- **Create seams through injection.** Make code testable by passing collaborators through constructors or parameters, keeping production code free of test-only branches (`if (process.env.TEST)`) and internals exported solely for tests. When code is hard to isolate (hidden globals, `new` inside domain logic), fix the design with the `software-craftsmanship` skill (consumer-owned interfaces at I/O boundaries, Composition Root) instead of mocking around it.

## Self-check before finishing

1. **Behavior-focused**: Refactoring internal helper names or call order would leave these tests green.
2. **Minimal mocking**: No mocks of pure value objects, data structures, or internals; mocks are used only at true external boundaries when a fake or real dependency is impractical.
3. **Deterministic**: Zero wall-clock sleeps, zero shared mutable state between tests, zero dependence on test order or live external networks.
4. **Clear failure signal**: Test names and assertions immediately identify the broken contract.
5. **Integrity**: No existing test was deleted, skipped, or weakened; expected values come from requirements rather than observed output; production code carries no test-only branches.
6. **Verified**: Ran the relevant test suite and confirmed all tests pass (and observed a failing test first when fixing a bug).
