# Testing & Testability

> Effective automated tests verify observable behavior through public boundaries so teams can refactor with confidence, while testability is a design property that makes dependencies injectable and logic easy to exercise in isolation. Choosing the right scope and test double—preferring real implementations and lightweight fakes over brittle mock expectations—keeps a test suite fast, trustworthy, and resilient to internal change.

## Origin & definitions
- **Test-Driven Development (TDD):** Codified by Kent Beck in *Test-Driven Development: By Example* (2002) around the Red-Green-Refactor cycle: write a failing test for a small piece of behavior, make it pass with minimal code, and refactor while keeping tests green. Beck emphasized that writing tests first exerts continuous design pressure toward modular, loosely coupled interfaces.
- **Test Doubles taxonomy:** Standardized by Gerard Meszaros in *xUnit Test Patterns: Refactoring Test Code* (2007) and popularized by Martin Fowler in "Mocks Aren't Stubs" (2007) (`https://martinfowler.com/articles/mocksArentStubs.html`):
  - **Dummy:** Passed to satisfy a parameter signature but never actually used.
  - **Stub:** Returns canned answers to calls made during the test (supports state verification).
  - **Spy:** A stub that also records information about how it was called (e.g., whether an email was sent and with what recipient).
  - **Mock:** Pre-programmed with expectations specifying the exact calls it must receive; fails the test if interactions differ (behavior/interaction verification).
  - **Fake:** A working, simplified implementation of a dependency (e.g., an in-memory repository or fake clock) suitable for tests but not production.
- **Classical vs. Mockist schools:** Fowler (2007) distinguishes *classical* (Detroit/Chicago) TDD—which uses real collaborators where fast and deterministic, verifying final state—from *mockist* (London) TDD—which isolates the unit under test with mocks and verifies collaborator interactions.
- **The Test Pyramid:** Described by Mike Cohn and popularized by Martin Fowler in "TestPyramid" (2012) (`https://martinfowler.com/bliki/TestPyramid.html`): a healthy suite has many fast, focused unit tests at the base, fewer integration/service tests in the middle, and a small number of slow, high-level end-to-end UI tests at the top.
- **Google's testing principles:** Titus Winters, Tom Manshreck, and Hyrum Wright (eds.) in *Software Engineering at Google* (2020, ch. 11–13: *Testing Overview*, *Unit Testing*, *Test Doubles*) organize tests by *size* (small, medium, large—defined by resource constraints like network/disk) and *scope* (unit, integration, end-to-end), and distill two core rules for maintainable suites: **test behaviors, not implementations**, and **prefer real implementations (or fakes) over mocks**.
- **Seams and Characterization Tests:** Michael C. Feathers in *Working Effectively with Legacy Code* (2004) defines legacy code as code without tests, and introduces two foundational concepts for retrofitting testability:
  - **Seam:** A place where you can alter behavior in a program without editing in that place (e.g., object seams via polymorphism/injection, link seams, preprocessing seams).
  - **Characterization Test:** A test that documents and locks in the *actual* current behavior of existing code before refactoring, even when the original specification is unknown.

## Why it matters
- **Refactoring safety net:** Tests coupled to observable behavior stay green when you restructure internals, extract modules, or change algorithms; tests coupled to internal calls break on every refactor and turn the suite into an anchor (Winters et al., ch. 12; Meszaros, *Fragile Test*).
- **Design feedback:** Hard-to-test code (hidden globals, `new` inside business logic, tight framework coupling, giant parameter lists) almost always signals poor modularity. Designing for testability improves separation of concerns and dependency inversion in production code too (Beck 2002; Feathers 2004).
- **Fast, deterministic feedback loops:** Fast unit tests with controlled seams (clocks, random generators, I/O) run on every save and in CI without flakiness, catching defects minutes after introduction instead of in staging or production.
- **Executable documentation:** Well-named behavior tests (Arrange–Act–Assert / Given–When–Then) show how a module is intended to be called, what edge cases it handles, and what invariants it preserves.

## Heuristics / actionable rules
- **Test behaviors through public APIs, not private methods:** Assert on return values, observable state changes, or boundary side effects rather than calling private helpers or asserting internal call sequences (Winters et al., ch. 12).
- **Prefer real implementations first, then fakes, then stubs, and mocks last:** Use the real collaborator when it is fast, deterministic, and hermetic. When it crosses a slow or nondeterministic boundary (DB, network, clock), prefer a faithful in-memory *fake* (maintained alongside the real implementation and verified against a shared contract test) over ad-hoc mocks (Winters et al., ch. 13).
- **Reserve interaction verification (mocks/spies) for true side-effect boundaries:** Verify outgoing calls only when the side effect *is* the observable contract (e.g., publishing a domain event, charging a payment gateway, sending an email)—not for internal collaborator wiring *(author's synthesis)*.
- **Keep tests DAMP, not overly DRY:** Prefer *Descriptive And Meaningful Phrases* over deep inheritance hierarchies or shared mutable fixtures; each test should be readable top-to-bottom without jumping across helper layers (Winters et al., ch. 12).
- **One behavior per test, clear Arrange–Act–Assert:** Structure each test into setup, a single stimulus, and focused assertions on the resulting behavior so failures pinpoint the exact broken requirement (Meszaros 2007).
- **Eliminate nondeterminism at the seam:** Inject clocks, RNGs, ID generators, and network clients rather than calling `Date.now()` / `time.Now()` / `random()` directly inside domain logic.
- **Pin legacy behavior with characterization tests before touching it:** When modifying untested code, introduce the minimal seam needed to put it in a test harness, write characterization tests covering current behavior, and only then refactor or change features (Feathers 2004).

## Smells & violations
- **Overspecified Software (Meszaros 2007):** Tests assert exact internal method call order, call counts, or private state—causing valid refactorings to fail dozens of tests.
- **Fragile Test (Meszaros 2007):** Tests break due to unrelated UI markup tweaks, incidental data-format changes, shared mutable state, or wall-clock timing rather than genuine behavior regressions.
- **Mocking what you don't own / mocking the subject's internals:** Patching internal functions or third-party SDK internals creates tests that pass while production is broken because the mock drifts from real behavior.
- **Ice-Cream Cone (inverted pyramid):** A suite dominated by slow, flaky end-to-end browser tests with few fast unit or component tests, yielding slow CI and poor failure localization (Fowler 2012).
- **Mystery Guest & Obscure Test (Meszaros 2007):** Tests rely on hidden external fixtures, global database seeds, or sprawling `beforeEach` hooks so a reader cannot tell why an assertion should pass.
- **Tautological / Change-Detector Tests:** Tests that mirror the production implementation line-by-line (often via mocks returning mocked values) and merely verify that the code calls what it was written to call.
- **Flaky Tests:** Tests that intermittently fail due to sleeps, real network calls, race conditions, or test-order dependencies, eroding team trust in the entire suite (Winters et al., ch. 11).

## Trade-offs, limits & counter-arguments
- **Test Pyramid vs. Testing Trophy:** In modern UI and CRUD-heavy web apps, Kent C. Dodds and others argue for a "Testing Trophy" that emphasizes integration/component tests over isolated unit tests because integration tests exercise real wiring and catch contract mismatches *(well-known practitioner counterpoint)*. The core principle from Fowler (2012) and Winters et al. (ch. 11) still holds: push coverage as low in the stack as gives real confidence without losing speed or determinism *(author's synthesis)*.
- **Fakes have maintenance cost:** A poorly maintained fake can diverge from the real system (e.g., in-memory SQLite or map-backed repo behaving differently from PostgreSQL transactions). Mitigate this by keeping fakes small, owning them alongside the real implementation, and running shared contract tests against both (Winters et al., ch. 13).
- **Test-induced design damage:** Over-extracting single-implementation interfaces or making internals `public` purely to satisfy a mockist unit test can fragment cohesive modules (DHH's "TDD is dead" critique, 2014). Prefer natural architectural boundaries (ports, pure domain cores) over artificial seams *(author's synthesis)*.
- **Coverage metrics are a floor, not a goal:** High line coverage does not guarantee meaningful assertions (assertion-free tests achieve high coverage); chasing 100% coverage encourages testing trivial getters and implementation details.

## Example
```ts
// Bad: overspecified mockist test coupled to internal query details & call order
it('charges customer (brittle mock)', async () => {
  const repo = { findById: vi.fn().mockResolvedValue(order), save: vi.fn() };
  const gateway = { charge: vi.fn().mockResolvedValue({ ok: true }) };
  const svc = new CheckoutService(repo, gateway);

  await svc.checkout('ord-1');

  expect(repo.findById).toHaveBeenCalledTimes(1);
  expect(repo.findById).toHaveBeenCalledWith('ord-1');
  expect(gateway.charge).toHaveBeenCalledBefore(repo.save);
  expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'paid' }));
});

// Good: fake repository + spy/fake payment gateway verifying observable behavior
it('marks the order paid and records a single charge', async () => {
  const repo = new InMemoryOrderRepository([pendingOrder('ord-1', Money.usd(50_00))]);
  const gateway = new FakePaymentGateway(); // succeeds by default, records charges
  const svc = new CheckoutService(repo, gateway);

  await svc.checkout('ord-1');

  expect((await repo.findById('ord-1'))?.status).toBe('paid');
  expect(gateway.chargesFor('ord-1')).toEqual([Money.usd(50_00)]);
});
```

## Language notes
- **PHP:** PHPUnit (`createStub` vs. `createMock`) explicitly separates stubs from mocks. Avoid chaining `expects($this->once())->method(...)` on internal collaborators; prefer lightweight in-memory fake implementations of domain interfaces (e.g., `InMemoryOrderRepository`), final readonly Value Objects, and `Psr\Clock\ClockInterface` (PSR-20) for deterministic time.
- **JavaScript / TypeScript / React:** Vitest and Jest make `vi.mock()` / `jest.mock()` easy to overuse on internal modules; prefer dependency injection or boundary-level network interception (e.g., MSW). For React, React Testing Library follows the guiding principle *"The more your tests resemble the way your software is used, the more confidence they can give you"* (`https://testing-library.com/docs/guiding-principles/`): query by accessible role/label/text and assert visible DOM outcomes instead of inspecting component state, hooks, or internal props.
- **Go:** The standard `testing` package (`https://pkg.go.dev/testing`) favors table-driven tests with `t.Run` subtests, `t.Helper()` for clean failure lines, and `net/http/httptest` (`https://pkg.go.dev/net/http/httptest`) for real HTTP handler/client testing without mocking `http.Client` internals. Small consumer-defined interfaces make hand-written fakes idiomatic without reflection-based mock frameworks.
- **Python:** `pytest` fixtures and `@pytest.mark.parametrize` provide clean setup and table-driven cases. Avoid overusing `unittest.mock.patch` on internal import paths—patching creates brittle coupling to module layout and refactor-hostile tests. Prefer passing dependencies (or `typing.Protocol`-conforming fakes) explicitly.
- **Rust:** Unit tests live alongside code in `#[cfg(test)] mod tests` (with access to private helpers when needed), while black-box integration tests live in `tests/` and can only exercise the crate's public API (*The Rust Programming Language*, ch. 11, `https://doc.rust-lang.org/book/ch11-00-testing.html`). Trait-based dependency injection enables zero-overhead or dynamic fakes without monkey-patching.

## Related topics
- [separation-of-concerns-and-information-hiding.md](./separation-of-concerns-and-information-hiding.md), [code-smells-and-refactoring.md](./code-smells-and-refactoring.md), [error-handling.md](./error-handling.md)
- [../architecture/coupling.md](../architecture/coupling.md), [../architecture/solid.md](../architecture/solid.md), [../architecture/component-architecture-and-boundaries.md](../architecture/component-architecture-and-boundaries.md), [../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)
- [../patterns/dependency-injection.md](../patterns/dependency-injection.md), [../patterns/repository.md](../patterns/repository.md)

## Skill seeds
### Candidate rules
- Test observable behavior through public APIs; avoid asserting private methods, internal call order, or implementation details.
- Prefer real implementations for fast deterministic collaborators, then lightweight fakes, then stubs, and reserve mocks for true side-effect boundaries.
- Inject nondeterministic dependencies (clock, RNG, I/O, network) through seams rather than calling globals directly in business logic.
- Keep each test readable and self-contained (DAMP) with clear Arrange–Act–Assert structure and one behavior per test.
- Before refactoring untested legacy code, introduce minimal seams and write characterization tests to lock in current behavior.

### Review checklist
- If the internal implementation were refactored while preserving external behavior, would these tests still pass?
- Are mocks/patches verifying internal collaborator wiring where a real object or simple fake would suffice?
- Are tests free of hidden shared state, arbitrary sleeps, wall-clock dependence, and live network calls?
- For UI tests, do assertions reflect user-visible behavior and accessible queries rather than internal component state or CSS class names?

### Conflicts / tensions
- **Isolation vs. Realism:** Heavy mocking maximizes unit isolation and speed but risks false positives when mocks drift from real collaborators; fakes and narrow integration tests trade slight setup cost for higher refactoring confidence ([../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)).
- **DRY vs. Test Readability (DAMP):** Aggressively deduplicating test setup into shared helpers obscures what each test actually asserts.

## References
- Beck, K. *Test-Driven Development: By Example.* Addison-Wesley, 2002.
- Feathers, M. C. *Working Effectively with Legacy Code.* Prentice Hall, 2004 (ch. 4 "The Seam Model", ch. 13 "I Need to Make a Change, but I Don't Know What Tests to Write").
- Fowler, M. "Mocks Aren't Stubs." martinfowler.com, 2007. https://martinfowler.com/articles/mocksArentStubs.html
- Fowler, M. "TestPyramid." martinfowler.com bliki, May 2012. https://martinfowler.com/bliki/TestPyramid.html
- Go Standard Library (`testing`, `net/http/httptest`). https://pkg.go.dev/testing ; https://pkg.go.dev/net/http/httptest
- Klabnik, S., Nichols, C. *The Rust Programming Language*, ch. 11 "Writing Automated Tests." https://doc.rust-lang.org/book/ch11-00-testing.html
- Meszaros, G. *xUnit Test Patterns: Refactoring Test Code.* Addison-Wesley, 2007. http://xunitpatterns.com/
- Testing Library Documentation. "Guiding Principles." https://testing-library.com/docs/guiding-principles/
- Winters, T., Manshreck, T., Wright, H. (eds.). *Software Engineering at Google: Lessons Learned from Programming Over Time.* O'Reilly Media, 2020 (ch. 11 "Testing Overview", ch. 12 "Unit Testing", ch. 13 "Test Doubles"). https://abseil.io/resources/swe-book/html/toc.html
