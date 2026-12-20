# Code Smells and Refactoring

> **Refactoring** is the disciplined practice of improving the internal structure of existing code without altering its observable behavior, proceeding in small, test-verified steps (Fowler, *Refactoring* 2nd ed., ch. 2). **Code smells** — a term popularized by Kent Beck and Martin Fowler in *Refactoring* (ch. 3) — are surface-level indicators in source code that often (though not always) point to deeper structural weaknesses. Smells are not mechanical rules to eliminate blindly; they are diagnostic cues that prompt judgment, guided by a catalog of named, behavior-preserving transformations and protected by fast automated tests.

## Origin & definitions

- **Refactoring — Fowler, *Refactoring: Improving the Design of Existing Code*, 2nd ed. (2018), ch. 2 "Principles in Refactoring".** Fowler defines refactoring both as a noun (a behavior-preserving change to software's internal structure to make it easier to understand and cheaper to modify) and as a verb (applying a series of such restructurings). Key principles in ch. 2:
  - **The Two Hats** (attributed to Kent Beck): when modifying software, wear only one hat at a time — either *adding functionality* (writing new tests and behavior without changing existing structure) or *refactoring* (restructuring code without adding features or changing existing test expectations). You may switch hats frequently, even every few minutes, but always stay aware of which hat is on.
  - **Self-testing code** (ch. 2, ch. 4): reliable, fast automated tests are the safety net that makes small refactoring steps low-risk; run tests after every tiny step so any mistake is isolated to the last few lines changed.
  - **Small steps**: keep the codebase compiling and passing tests continuously; avoid long-running "big bang" rewrites where everything is broken for days.
  - **When to refactor**: preparatory refactoring (make the change easy, then make the easy change — Beck's phrasing), comprehension refactoring (rename/extract as you read to record understanding), litter-pickup refactoring, and opportunistic refactoring integrated into normal feature work rather than scheduled as separate "refactoring sprints" (ch. 2).
- **Code Smells — Fowler & Beck, *Refactoring* 2nd ed. (2018), ch. 3 "Bad Smells in Code".** Rather than giving quantitative metrics for when to refactor, Beck and Fowler catalogue 24 recognizable symptoms ("smells") that suggest a structural problem worth investigating, paired with the refactorings that typically address each one.

### The 24 Code Smells (Refactoring 2nd ed., ch. 3)

| # | Smell | Concise description | Typical refactorings (2nd ed. catalog) |
|---|---|---|---|
| 1 | **Mysterious Name** | Identifiers that fail to communicate intent, role, or domain meaning. | Change Function Declaration, Rename Variable, Rename Field |
| 2 | **Duplicated Code** | The same logic or expression structure repeated in multiple places, multiplying maintenance risk. | Extract Function, Slide Statements, Pull Up Method |
| 3 | **Long Function** | A routine that has grown hard to follow because it mixes steps or abstraction levels. | Extract Function, Replace Temp with Query, Introduce Parameter Object, Preserve Whole Object, Replace Function with Command, Decompose Conditional, Replace Conditional with Polymorphism, Split Loop |
| 4 | **Long Parameter List** | A function signature accepting so many arguments that call sites become confusing and brittle. | Replace Parameter with Query, Preserve Whole Object, Introduce Parameter Object, Remove Flag Argument, Combine Functions into Class |
| 5 | **Global Data** | State readable or writable from anywhere, making mutations hard to trace and test. | Encapsulate Variable |
| 6 | **Mutable Data** | Shared or wide-scoped state changed in place, causing unexpected coupling and side effects. | Encapsulate Variable, Split Variable, Slide Statements, Extract Function, Separate Query from Modifier, Remove Setting Method, Replace Derived Variable with Query, Combine Functions into Class/Transform, Change Reference to Value |
| 7 | **Divergent Change** | A single module repeatedly edited for unrelated reasons (e.g., both persistence and formatting changes). | Split Phase, Move Function, Extract Function, Extract Class |
| 8 | **Shotgun Surgery** | One logical change forces small, synchronized edits across many separate modules. | Move Function, Move Field, Combine Functions into Class/Transform, Split Phase, Inline Function, Inline Class |
| 9 | **Feature Envy** | A function interacts far more heavily with another module's data or methods than with its own. | Move Function, Extract Function |
| 10 | **Data Clumps** | The same group of fields or parameters repeatedly appears together across classes or signatures. | Extract Class, Introduce Parameter Object, Preserve Whole Object |
| 11 | **Primitive Obsession** | Representing domain concepts (money, phone numbers, ranges, coordinates) with raw primitives instead of small types. | Replace Primitive with Object, Replace Type Code with Subclasses, Replace Conditional with Polymorphism, Extract Class, Introduce Parameter Object |
| 12 | **Repeated Switches** | Identical branching logic (on a type code or discriminator) duplicated in multiple locations. | Replace Conditional with Polymorphism |
| 13 | **Loops** | Imperative iteration whose intent (filtering, transforming, accumulating) is clearer as a collection pipeline. | Replace Loop with Pipeline |
| 14 | **Lazy Element** | A class, function, or module that no longer carries enough responsibility to justify its own existence. | Inline Function, Inline Class, Collapse Hierarchy |
| 15 | **Speculative Generality** | Hooks, abstractions, or parameters built for hypothetical future needs that have no real callers today. | Collapse Hierarchy, Inline Function, Inline Class, Change Function Declaration, Remove Dead Code |
| 16 | **Temporary Field** | An object attribute populated only in certain scenarios, leaving readers unsure when it is valid. | Extract Class, Move Function, Introduce Special Case |
| 17 | **Message Chains** | Callers navigating through a sequence of objects (`a.b().c().d()`), coupling them to intermediate structure. | Hide Delegate, Extract Function, Move Function |
| 18 | **Middle Man** | A class whose methods mostly forward calls directly to another object without adding real abstraction. | Remove Middle Man, Inline Function, Replace Superclass/Subclass with Delegate |
| 19 | **Insider Trading** | Modules that depend heavily on each other's internal data or private conventions. | Move Function, Move Field, Hide Delegate, Replace Subclass/Superclass with Delegate |
| 20 | **Large Class** | A class accumulating too many fields and responsibilities, inviting duplication and divergent change. | Extract Class, Extract Superclass, Replace Type Code with Subclasses |
| 21 | **Alternative Classes with Different Interfaces** | Separate classes performing equivalent roles under incompatible method names or signatures. | Change Function Declaration, Move Function, Extract Superclass |
| 22 | **Data Class** | A class holding only fields and trivial accessors, leaving behavior scattered across its callers. | Encapsulate Record, Remove Setting Method, Move Function, Extract Function, Split Phase |
| 23 | **Refused Bequest** | A subclass that ignores or overrides away much of its parent's interface or behavior. | Push Down Method, Push Down Field, Replace Subclass/Superclass with Delegate |
| 24 | **Comments** | Explanatory prose acting as a crutch for unclear structure or naming rather than capturing non-obvious rationale. | Extract Function, Change Function Declaration, Introduce Assertion |

## Why it matters

- Software design degrades under incremental feature pressure ("entropy"); continuous refactoring counters that decay so future changes stay affordable (Fowler *Refactoring* 2nd ed., ch. 2 "Design Stamina Hypothesis").
- Named smells give teams and review tools a shared diagnostic vocabulary instead of vague complaints like "this feels messy."
- Small, test-verified steps prevent refactoring from introducing regressions or stalling delivery on an unmergeable branch (Fowler ch. 2; Beck *Extreme Programming Explained*).

## Heuristics / actionable rules

**Refactoring discipline**
1. **Verify test coverage first.** Before restructuring code, ensure automated tests cover the existing behavior; if tests are missing, write characterization tests first (Fowler ch. 2, ch. 4).
2. **Keep the Two Hats separate.** Do not mix structural cleanup with behavior changes in the same edit or commit; commit preparatory refactoring separately from the feature change whenever practical (Fowler ch. 2).
3. **Take tiny, compiling steps.** Apply one mechanical transformation (rename, extract, move), run the test suite, and revert immediately if something breaks unexpectedly (Fowler ch. 2).
4. **Refactor along the path of active work.** Prioritize cleaning code you are currently reading or modifying rather than sweeping untouched, stable legacy modules (Fowler ch. 2 "When Should We Refactor?").
5. **Know when to stop.** A smell is a prompt to look, not a mandate to rewrite. Do not refactor code that is about to be deleted, sits behind a stable boundary you never touch, or where a clean replacement is cheaper than incremental cleanup (Fowler ch. 2 "When Shouldn't I Refactor?").

**Diagnosing smells**
6. **Look for change-coupling pairs.** Divergent Change (one file changing for many reasons) and Shotgun Surgery (one reason touching many files) are mirror images; both indicate misaligned module boundaries (Fowler ch. 3).
7. **Distinguish legitimate patterns from smells.** Data Classes are normal as DTOs/records at I/O boundaries; Middle Men are normal as Facades or Adapters; Refused Bequest is mainly a problem when the subclass rejects the parent's *interface* (violating substitutability), not merely unused helper implementations (Fowler ch. 3).
8. **Remove speculative and lazy elements aggressively.** Deleting unused hooks (Speculative Generality) and empty wrappers (Lazy Element) reduces cognitive load immediately with minimal risk.

## Smells & violations

- **"Refactoring" that silently changes behavior**: altering edge-case outputs, error types, or side effects while claiming to only clean up structure.
- **Big-bang refactorings**: multi-day rewrites that leave tests broken until the end and mix feature changes with restructuring in one huge diff.
- **Refactoring without tests**: moving and splitting complex legacy logic purely by inspection.
- **Dogmatic smell hunting**: eliminating every Data Class, Loop, or Middle Man without checking whether the replacement actually lowers complexity (e.g., turning a simple 4-line loop into an unreadable nested pipeline, or creating a shallow wrapper).

## Trade-offs, limits & counter-arguments

- **Smells are heuristics, not laws.** Fowler explicitly notes in ch. 3 that no set of metrics rivals informed human judgment; two smells often pull in opposite directions (e.g., Message Chains vs. Middle Man; Divergent Change vs. Shotgun Surgery; Long Function vs. Lazy Element).
- **Performance vs. pipeline/polymorphism refactorings.** Replacing Loops with Pipelines or Switches with Polymorphism can introduce allocations or indirect dispatch in hot loops (see Casey Muratori's 2023 critique, "Clean Code, Horrible Performance", and Fowler's own note in *Refactoring* 2nd ed. ch. 2 "Refactoring and Performance" — optimize only measured bottlenecks, after keeping the design clean).
- **Ousterhout's critique of over-extraction.** Applying *Extract Function* aggressively to eliminate Long Function or Comments can produce shallow, conjoined helpers if the extracted pieces do not form independent abstractions (Ousterhout *APOSD* ch. 9). See [functions-and-methods.md](functions-and-methods.md).
- **Public API compatibility.** Renaming or moving symbols in a published library breaks external callers; Fowler recommends *deprecating* the old declaration as a delegating wrapper rather than changing it in place (ch. 2 "Changing Interfaces").

## Example

```ts
// Bad: Data Clumps + Primitive Obsession + Feature Envy + Long Parameter List
function calculateShippingCost(
  weightGrams: number,
  originCountry: string,
  originPostal: string,
  destCountry: string,
  destPostal: string,
  expedited: boolean,
): number {
  const isDomestic = originCountry === destCountry;
  const base = isDomestic ? 500 : 1800;
  const weightFee = Math.ceil(weightGrams / 500) * 150;
  const speedMultiplier = expedited ? 2 : 1;
  return (base + weightFee) * speedMultiplier;
}

// Good: Introduce Parameter Object / Extract Class + move behavior next to data
interface Address {
  readonly country: string;
  readonly postalCode: string;
}

class Shipment {
  constructor(
    readonly weightGrams: number,
    readonly origin: Address,
    readonly destination: Address,
  ) {}

  get isDomestic(): boolean {
    return this.origin.country === this.destination.country;
  }

  shippingCostCents(serviceLevel: "standard" | "expedited"): number {
    const base = this.isDomestic ? 500 : 1800;
    const weightFee = Math.ceil(this.weightGrams / 500) * 150;
    return serviceLevel === "expedited" ? (base + weightFee) * 2 : base + weightFee;
  }
}
```

## Language notes

- **TypeScript / JavaScript**: Structural typing and object literals make Data Classes (plain readonly interfaces/records) idiomatic for data transfer; prefer `readonly` fields and array pipelines (`filter`/`map`/`reduce`) to curb Mutable Data and raw Loops.
- **Go**: Go has no class inheritance (so Refused Bequest does not apply in the OOP sense, though oversized interfaces play an analogous role); explicit loops are often preferred over functional pipelines for clarity and zero-allocation performance, so the *Loops* smell is less applicable in Go *(author's synthesis, consistent with Effective Go)*.
- **Rust**: The borrow checker and default immutability (`let` vs `let mut`) structurally discourage Global Data and accidental Mutable Data; newtype structs (`struct UserId(u64)`) directly solve Primitive Obsession with zero runtime cost, and iterator adapters cleanly address Loops.
- **Python**: Dataclasses (`@dataclass(frozen=True)`) and list/generator comprehensions cleanly address Data Clumps, Mutable Data, and Loops; dynamic typing makes strong automated tests even more essential before refactoring.
- **PHP**: PHP 8.1+ `readonly` properties/classes and backed `enum`s directly address Mutable Data and Primitive Obsession; static analysis tools (PHPStan, Psalm) act as an additional safety net alongside unit tests during refactoring.

## Related topics

- [naming.md](naming.md) — Mysterious Name smell
- [functions-and-methods.md](functions-and-methods.md) — Long Function, Long Parameter List, Extract Function vs. depth
- [comments-and-documentation.md](comments-and-documentation.md) — Comments as a smell vs. interface docs
- [dry-yagni-kiss.md](dry-yagni-kiss.md) — Duplicated Code, Speculative Generality, Rule of Three
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — Divergent Change, Shotgun Surgery, Feature Envy, Insider Trading

## Skill seeds

### Candidate rules
- Before refactoring, verify that automated tests cover the affected behavior; if not, add characterization tests first.
- Separate structural refactoring from behavioral changes (Two Hats): do not alter observable behavior while refactoring, and keep refactoring commits distinct from feature commits when feasible.
- Apply refactoring in small, compiling, test-verified steps; run the test suite after each step.
- Treat code smells as investigation triggers, not automatic rewrite orders; confirm that the proposed refactoring actually reduces complexity for readers and future maintainers.
- When you encounter Repeated Switches, Data Clumps, or Primitive Obsession in code you are actively modifying, consider introducing a small domain type or polymorphic dispatch rather than adding another branch or parameter.
- Remove Speculative Generality (unused hooks, dead parameters, single-implementation abstractions with no test or boundary need) and Lazy Elements rather than preserving them "just in case."
- When refactoring a public API, preserve backward compatibility via deprecation wrappers rather than breaking external callers silently.

### Review checklist
- Did the refactoring preserve all existing observable behavior (and do existing tests pass unmodified)?
- Are refactoring changes cleanly separated from new feature logic so the diff is easy to review?
- Were any smells resolved in a way that introduced a worse smell (e.g., Middle Man, Lazy Element, or Speculative Generality)?
- Are newly introduced modules cohesive, avoiding both Divergent Change and Shotgun Surgery?
- Was dead or speculative code removed rather than worked around?

### Conflicts / tensions
- Message Chains vs. Middle Man — hiding every delegate can create a hollow wrapper class.
- Long Function vs. Lazy Element / Conjoined Methods — splitting too aggressively creates shallow indirection ([functions-and-methods.md](functions-and-methods.md)).
- Duplicated Code vs. Speculative Generality / wrong abstraction ([dry-yagni-kiss.md](dry-yagni-kiss.md)).
- Clean polymorphism/pipelines vs. measured hot-path performance (Muratori 2023 critique; Fowler ch. 2).

## References

- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. (with contributions by Kent Beck). Addison-Wesley, 2018. Ch. 2 "Principles in Refactoring"; ch. 3 "Bad Smells in Code"; ch. 4 "Building Tests"; ch. 6–12 (Refactoring Catalog).
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 1st ed. Addison-Wesley, 1999.
- Beck, K. *Extreme Programming Explained: Embrace Change*, 2nd ed. Addison-Wesley, 2004.
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 9 "Better Together or Better Apart?".
- Muratori, C. "Clean Code, Horrible Performance." Computer, Enhance!, 2023. https://www.computerenhance.com/p/clean-code-horrible-performance (critique)
- The Go Authors. "Effective Go." https://go.dev/doc/effective_go
