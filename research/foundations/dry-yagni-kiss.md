# DRY, YAGNI, and KISS

> Three foundational simplicity heuristics govern *how much* structure to build and *when* to abstract: **DRY** (*Don't Repeat Yourself*) demands a single authoritative source for each piece of **knowledge** — not merely identical lines of code (Hunt & Thomas); **YAGNI** (*You Aren't Gonna Need It*) forbids building speculative features or flexibility ahead of real demand (Beck/XP, Fowler); and **KISS** (*Keep It Simple, Stupid*) favours straightforward solutions over unnecessary cleverness (commonly attributed to Kelly Johnson). Applied dogmatically, DRY fights YAGNI and KISS by tempting developers into premature abstractions; **the Rule of Three** (Fowler/Roberts) and Sandi Metz's maxim — *"duplication is far cheaper than the wrong abstraction"* — resolve the tension by waiting for real repetition and shared *change reasons* before extracting.

## Origin & definitions

- **DRY (Don't Repeat Yourself) — Hunt & Thomas, *The Pragmatic Programmer* (1999, ch. 2; 20th anniv. ed. 2019, ch. 2, Topic 9 "DRY—The Evils of Duplication").**
  - Canonical definition: *"Every piece of knowledge must have a single, unambiguous, authoritative representation within a system."*
  - In the 20th anniversary edition (Topic 9), Thomas and Hunt explicitly clarify a widespread misconception: **DRY is about duplication of knowledge and intent, not necessarily duplication of code.** Two functions that happen to look structurally identical today (e.g., validating a user's age vs. validating a product's quantity) represent *different* domain knowledge and will evolve independently; merging them creates false coupling rather than satisfying DRY. Conversely, DRY applies beyond source code — to database schemas, documentation, config, and build scripts (e.g., duplicating a field constraint in SQL, backend validation, and frontend validation without generating or sharing it).
- **Rule of Three — Fowler, *Refactoring* (1999; 2nd ed. 2018, ch. 2 "When Should We Refactor?" / "The Rule of Three"), attributed to Don Roberts.**
  - Paraphrase: the first time you do something, just do it; the second time you do something similar, wince at the duplication but do it anyway; the third time you do something similar, refactor. This heuristic prevents premature abstraction from a sample size of one or two.
- **YAGNI ("You Aren't Gonna Need It") — Extreme Programming (Kent Beck, Ron Jeffries, C3 project, late 1990s; Beck, *Extreme Programming Explained*, 1999 / 2nd ed. 2004); formalized economically by Martin Fowler ("Yagni", martinfowler.com bliki, 2015).**
  - Core rule: do not implement a feature, extension point, or generalization until it is actually needed now, not merely foreseen for the future.
  - Fowler's bliki ("Yagni", 2015) breaks down the hidden costs of building a *presumptive* feature early:
    1. **Cost of build** — upfront time spent designing, coding, and testing it.
    2. **Cost of delay** — opportunity cost of delaying genuinely needed work that could already be delivering value.
    3. **Cost of carry** — ongoing complexity drag that slows down every subsequent change to the codebase.
    4. **Cost of repair** — cost of fixing, working around, or deleting the presumptive code when the real requirement inevitably differs from the guess.
  - Fowler emphasizes that **YAGNI only works alongside evolutionary design practices** (automated tests, refactoring, continuous integration) — it is *not* an excuse to write messy, unrefactorable code or to skip architectural foundations that would be prohibitively expensive to retrofit later.
- **KISS ("Keep It Simple, Stupid") — origin note (uncertainty labeled).**
  - Widely attributed to aerospace engineer Clarence "Kelly" Johnson at Lockheed Skunk Works around 1960 (reportedly in the context of designing jet aircraft maintainable under field conditions with basic tools) and adopted into U.S. Navy and software engineering culture. *Uncertainty: no primary published technical paper by Johnson establishes the exact first written formulation; treat the Kelly Johnson / ~1960 attribution as widely accepted engineering lore rather than a formally citable paper.*
  - In software, KISS means preferring the simplest design that cleanly meets current requirements and avoiding accidental complexity (unnecessary indirection, meta-programming, premature frameworks). Related canonical formulation: Beck's "Simple Design" rules (passes tests, reveals intention, no duplication, fewest elements) and Dijkstra's emphasis on intellectual manageability.
- **"Duplication is far cheaper than the wrong abstraction" — Sandi Metz ("All the Little Things", RailsConf 2014; "The Wrong Abstraction", sandimetz.com, 2016 — well-known practitioner source, not a peer-reviewed paper).**
  - Describes the failure mode of premature DRY: a developer extracts two superficially similar code paths into a shared abstraction; a new requirement arrives that almost fits, so the next developer adds a boolean flag and an `if/else` rather than questioning the abstraction; repeated iterations produce a tangled, fragile, parameter-bloated monster. Metz's prescription when trapped in a wrong abstraction: **inline the code back into each caller**, delete the unused branches per caller, and only re-abstract once the true shared concept is clear.

## Why it matters

- **True knowledge duplication** causes silent drift: updating a business rule, constant, or schema in one place while forgetting another produces subtle inconsistencies and bugs (Pragmatic Programmer Topic 9).
- **Speculative code** imposes permanent "cost of carry" — every reader, test, and future refactor must understand and preserve code that serves no current user (Fowler bliki "Yagni").
- **Wrong abstractions** couple unrelated domain concepts so that changing one feature breaks another, and accumulate flag parameters and branching logic that are harder to maintain than plain repetition (Metz 2016; Fowler *Refactoring* ch. 3 "Speculative Generality").
- **Unnecessary cleverness** (violating KISS) raises the cognitive barrier for every maintainer and increases defect rates (Ousterhout *APOSD* ch. 2 "The Nature of Complexity").

## Heuristics / actionable rules

**Applying DRY accurately**
1. **Deduplicate *knowledge*, not incidental code similarity.** Before merging two similar blocks, ask: *"If the business rule behind A changes tomorrow, must B necessarily change in the exact same way?"* If not, they are incidental duplication — keep them separate (Pragmatic Programmer Topic 9; Metz 2016).
2. **Apply the Rule of Three before abstracting.** Tolerate two occurrences of a pattern unless the shared concept is already an unmistakable single source of truth (like a tax formula or protocol constant); extract on the third occurrence when the true variation axes are visible (Fowler *Refactoring* ch. 2).
3. **Eliminate cross-artifact knowledge duplication.** Prefer generating types/schemas/validators from one authoritative source (e.g., OpenAPI/JSON Schema, database migrations, shared constants) rather than hand-syncing copies across layers (Pragmatic Programmer Topic 9).
4. **Undo wrong abstractions by inlining.** If a shared helper has accumulated multiple boolean flags or caller-specific `if` branches, inline it back into its callers and re-extract only the genuinely shared core (Metz 2016; Fowler *Refactoring* ch. 6 "Inline Function").

**Applying YAGNI & KISS**
5. **Build for today's concrete requirement, not tomorrow's hypothetical.** Do not add plugin architectures, abstract factories, unused config flags, or generic base classes for a single implementation unless an immediate boundary (e.g., testing an external I/O seam, or a documented near-term requirement with prohibitive retrofit cost) justifies it (Fowler bliki "Yagni"; *Refactoring* ch. 3 "Speculative Generality").
6. **Keep code easy to change instead of predicting how it will change.** Good naming, modularity, and tests make future extensions cheap without paying the cost of carry today (Fowler bliki "Yagni").
7. **Prefer boring, obvious control flow over cleverness.** Choose straightforward data structures, explicit code, and standard library idioms over reflection, metaprogramming, or deep inheritance hierarchies unless complexity is clearly reduced overall (KISS; Ousterhout *APOSD* ch. 2).
8. **Delete unused code.** Dead parameters, unreachable branches, and "might need later" helpers violate both YAGNI and KISS — version control preserves history if they are ever needed again (Clean Code ch. 4; Refactoring ch. 3 "Speculative Generality").

## Smells & violations

- **Duplicated Code** (Refactoring ch. 3): copy-pasted business rules or constants that must be edited in lockstep (Shotgun Surgery).
- **Speculative Generality** (Refactoring ch. 3): interfaces with only one implementation (and no external boundary/test seam), unused parameters, hooks or event buses with zero listeners.
- **Wrong / Premature Abstraction**: a "shared" utility function taking multiple boolean flags or `mode: "a" | "b" | "c"` switches to accommodate diverging callers (Metz 2016).
- **Over-engineered simplicity violations**: multi-layer factory/strategy/registry scaffolding to dispatch two trivial cases; dense one-liners that save two lines of code at the cost of readability.
- **Documentation / code drift**: comments or docs restating constants/rules that could be derived from or expressed in code (Pragmatic Programmer Topic 9).

## Trade-offs, limits & counter-arguments

- **DRY vs. Coupling.** Sharing code between two bounded contexts or microservices creates deployment and semantic coupling; sometimes intentional duplication across service or module boundaries is preferable to a shared library that couples independent teams (Evans *DDD* Bounded Contexts; Pragmatic Programmer Topic 9).
- **YAGNI vs. Irreversible Decisions.** Fowler explicitly notes in "Yagni" (2015) that YAGNI does *not* apply to decisions that are extremely expensive to change later (e.g., public wire formats, database tenancy boundaries, security models, or basic modularity). Distinguish *cheap-to-defer* features from *hard-to-reverse* architectural commitments *(author's synthesis, grounded in Fowler "Yagni")*.
- **KISS vs. Deep Modules.** "Simple" does not mean "shallow" or "short": sometimes a slightly more sophisticated internal implementation (e.g., a clean state machine or parser) makes the *interface* dramatically simpler for every caller (Ousterhout *APOSD* ch. 4). Simplicity should be measured by *total system cognitive load*, not line count alone *(author's synthesis)*.
- **Rule of Three is not absolute.** For high-risk business logic (billing calculations, auth checks, cryptographic validation), even *two* copies can be dangerous because drift causes severe bugs; conversely, simple glue code in tests often reads better with slight repetition ("DAMP" — Descriptive and Meaningful Phrases in tests) than with opaque test-helper abstractions *(author's synthesis)*.

## Example

```ts
// Bad: premature DRY — merges two unrelated domain rules behind a flag (wrong abstraction)
function formatPrice(amountCents: number, isReceipt: boolean, includeZeroDecimals: boolean): string {
  const dollars = amountCents / 100;
  const formatted = includeZeroDecimals ? dollars.toFixed(2) : String(dollars);
  return isReceipt ? `USD ${formatted}` : `$${formatted}`;
}

// Good: separate domain concepts (different reasons to change); share only true single-source knowledge
const CENTS_PER_DOLLAR = 100;

function formatStorefrontPrice(amountCents: number): string {
  const dollars = amountCents / CENTS_PER_DOLLAR;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}

function formatReceiptAmount(amountCents: number): string {
  return `USD ${(amountCents / CENTS_PER_DOLLAR).toFixed(2)}`;
}
```

## Language notes

- **Go**: The Go community explicitly embraces modest duplication over premature abstraction — captured in the well-known Go Proverb *"A little copying is better than a little dependency"* (Rob Pike, "Go Proverbs", 2015 — well-known community maxim, not a formal spec). Go's minimal feature set also pushes strongly toward KISS.
- **JavaScript / TypeScript**: Avoid pulling in micro-dependencies or generic helper frameworks for trivial 3-line operations (KISS + dependency hygiene); use shared TypeScript types/schemas (e.g., inferred from a single validator schema) to uphold DRY across runtime validation and static types.
- **Python**: "The Zen of Python" (PEP 20) codifies KISS directly: *"Simple is better than complex. Complex is better than complicated."* Prefer built-in data structures (`dict`, `list`, `dataclass`) before inventing custom class hierarchies.
- **Rust**: Macros and generics can eliminate boilerplate (DRY), but overusing complex trait bounds or proc-macros for one-off code hurts compile times and readability (KISS/YAGNI) *(author's synthesis)*.
- **PHP**: Modern PHP features (enums, promoted constructor properties, `match`) eliminate much historical boilerplate without needing magic methods (`__call`, `__get`) that violate KISS and break static analysis.

## Related topics

- [code-smells-and-refactoring.md](code-smells-and-refactoring.md) — Duplicated Code, Speculative Generality, Inline Function
- [functions-and-methods.md](functions-and-methods.md) — flag arguments as a symptom of wrong abstractions
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — separating independent reasons to change
- [comments-and-documentation.md](comments-and-documentation.md) — avoiding knowledge duplication between code and comments

## Skill seeds

### Candidate rules
- Before deduplicating two similar code blocks, verify they represent the *same* domain knowledge and would change together; if they have independent reasons to change, keep them separate.
- Apply the Rule of Three for structural patterns: tolerate up to two occurrences before extracting a shared abstraction unless the logic is a single authoritative business rule or constant.
- If a shared function or class accumulates caller-specific boolean flags or branching, inline it back into its callers rather than adding another flag.
- Do not add interfaces, abstract base classes, plugin hooks, configuration flags, or generic parameters for a single current use case unless required by an external boundary, test seam, or explicit requirement.
- Prefer the simplest, most direct implementation using standard language features over clever or meta-programmed solutions.
- Remove dead code, unused parameters, and speculative stubs instead of leaving them for hypothetical future use.

### Review checklist
- Does any new abstraction unify concepts that actually have different reasons to change?
- Are there any new interfaces, factories, config options, or parameters with only one caller or no current requirement (YAGNI / Speculative Generality)?
- Is any authoritative business rule, constant, or schema hand-duplicated in multiple places where drift could cause bugs?
- Could any complex or "clever" construct be replaced by simpler, more readable standard code without losing clarity or safety?
- If a shared helper was modified to support a new caller, did it grow a flag parameter or conditional branch that signals a wrong abstraction?

### Conflicts / tensions
- DRY vs. avoiding premature/wrong abstractions (Rule of Three; Metz 2016) — deduplicate *knowledge*, not incidental syntax.
- YAGNI vs. hard-to-reverse architectural boundaries (Fowler "Yagni") — defer features, not basic modularity or irreversible contracts.
- KISS vs. deep modules (Ousterhout *APOSD* ch. 4) — simplicity applies to the interface and whole-system cognitive load, not just local line count.
- DRY in production code vs. readable, self-contained tests (DAMP) — tolerate modest repetition in tests when it makes failures obvious.

## References

- Thomas, D., Hunt, A. *The Pragmatic Programmer: Your Journey to Mastery*, 20th Anniversary Edition (2nd ed.). Addison-Wesley, 2019. Ch. 2, Topic 9 "DRY—The Evils of Duplication". (1st ed.: Hunt & Thomas, 1999, ch. 2.)
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 2 "Principles in Refactoring" (The Rule of Three, attributed to Don Roberts); ch. 3 "Bad Smells in Code" (Duplicated Code, Speculative Generality); ch. 6 (Inline Function).
- Beck, K. *Extreme Programming Explained: Embrace Change*. Addison-Wesley, 1999 (2nd ed., 2004).
- Fowler, M. "Yagni." martinfowler.com bliki, 2015. https://martinfowler.com/bliki/Yagni.html
- Metz, S. "The Wrong Abstraction." sandimetz.com, 2016 (expanded from "All the Little Things", RailsConf 2014). https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction (well-known practitioner essay)
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 2 "The Nature of Complexity"; ch. 4 "Modules Should Be Deep".
- Peters, T. "PEP 20 – The Zen of Python." https://peps.python.org/pep-0020/
- Pike, R. "Go Proverbs." Gopherfest, 2015. https://go-proverbs.github.io/ (community maxim)
