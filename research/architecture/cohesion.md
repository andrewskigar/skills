# Cohesion

> Cohesion is the degree to which the elements inside a single module belong together — how tightly focused a module's internals are on one well-defined task or abstraction. Coined alongside coupling by Stevens, Myers & Constantine (1974) as *cohesiveness*, it was ordered into a seven-level scale from coincidental (worst) to functional (best), refined for object-oriented classes through Robert C. Martin's Single Responsibility Principle and Chidamber & Kemerer's LCOM metric (1994). High cohesion is the internal twin of low coupling: when related logic lives together, changes stay local and interfaces stay small.

## Origin & definitions

### Stevens, Myers & Constantine (1974) and Yourdon & Constantine (1979)
- Stevens, Myers & Constantine, "Structured Design" (*IBM Systems Journal* 13(2), 1974), introduced **cohesiveness** (later shortened to **cohesion** in Myers 1975/1978 and Yourdon & Constantine, *Structured Design*, 1979) as the measure of the strength of association among elements *within* a single module.
- Together with [coupling.md](./coupling.md), cohesion formed the central criterion of Structured Design: maximize intra-module cohesion while minimizing inter-module coupling.
- The classic seven-level scale (worst → best), presented in Stevens et al. (1974) and systematized in Yourdon & Constantine (1979) and McConnell (*Code Complete* 2nd ed., ch. 7 §7.2):

| Level | Meaning | Modern example |
|---|---|---|
| **Coincidental** | Elements are grouped arbitrarily with no meaningful relationship. | `utils.ts`, `helpers.php`, `MiscService`. |
| **Logical** | Elements fall into the same broad category; caller selects one via a control flag. | `handleEvent(type, payload)` switching on unrelated event kinds; a class grouping all "I/O routines". |
| **Temporal** | Elements are grouped only because they execute at the same time (e.g. startup or shutdown). | `initializeApp()` mixing DB pool setup, logger config, and seed-data loading. |
| **Procedural** | Elements are grouped because they execute in a specific sequence, without sharing data. | `processStep()` that checks permissions, logs an audit entry, and sends an email in fixed order. |
| **Communicational** | Elements operate on the same input data or contribute to the same output data structure. | A `ReportBuilder` whose methods all read the same `SalesSummary` record. |
| **Sequential** | The output of one element is the input to the next (a data-processing pipeline). | `parseCsv → validateRows → aggregateTotals`. |
| **Functional** | Every element contributes to a single, well-defined task or responsibility. | `calculateTax(order)`, `PasswordHasher`, `Money`. |

- **Note on OO cohesion:** McConnell (*Code Complete* 2nd ed., ch. 7 §7.2) notes that while functional cohesion is ideal for routines, object-oriented classes naturally exhibit **communicational** or **informational** cohesion — multiple methods operating on the same encapsulated state (e.g., a `Stack` with `push`, `pop`, `peek`). Treating a class as "low cohesion" merely because it has multiple operations on shared state misapplies the procedural scale *(author's synthesis; cf. McConnell ch. 6–7)*.

### Relation to SRP and class cohesion
- Robert C. Martin's **Single Responsibility Principle (SRP)** reframes cohesion around *reasons to change*: "Gather together the things that change for the same reasons. Separate those things that change for different reasons" (*Agile Software Development: Principles, Patterns, and Practices*, 2002; *Clean Architecture*, 2017, ch. 7). See [solid.md](./solid.md#srp--single-responsibility-principle).
- In *Clean Code* (2008, ch. 10 "Classes"), Martin defines class cohesion concretely: a class should have a small number of instance variables, and each method should manipulate one or more of those variables. When a subset of methods only touches a subset of fields, the class is a candidate for splitting.
- At the package/component level, Martin's **Common Closure Principle (CCP)** (*Clean Architecture* ch. 13) is SRP applied to components: group classes that change for the same reasons and at the same times.

### LCOM (Chidamber & Kemerer, 1994)
- Chidamber & Kemerer, "A Metrics Suite for Object Oriented Design" (*IEEE Transactions on Software Engineering* 20(6):476–493, 1994), formalized **LCOM (Lack of Cohesion in Methods)** as part of the C&K OO metrics suite.
- In its original 1994 definition (often called LCOM1/LCOM2 in later literature): given a class with methods $M_1, \dots, M_n$ and the sets of instance variables each method accesses, let $P$ be the number of method pairs that share *no* instance variables and $Q$ be the number of pairs that share *at least one*. Then $\text{LCOM} = \max(0, P - Q)$.
- A higher LCOM indicates disjoint clusters of methods and fields inside one class — a quantitative signal that the class may conflate multiple responsibilities.
- Later refinements (e.g. LCOM4, which counts connected components in the method–field graph) address quirks of the original formula (such as trivial getters/setters inflating $P$). Treat LCOM as a diagnostic smell detector, not a hard target *(author's synthesis)*.

## Why it matters
- **Localizes change**: when related logic and state live in one cohesive module, a requirement change touches one place instead of causing *Shotgun Surgery* (Fowler, *Refactoring* ch. 3).
- **Reduces cognitive load**: a reader can understand a cohesive module in isolation without jumping across unrelated files (Ousterhout, *APOSD* ch. 2 & 9).
- **Shrinks interfaces**: cohesive modules naturally have small, clear public surfaces because collaborating internals don't need to be exposed across boundaries (Parnas 1972).
- **Enables reuse and testing**: a functionally cohesive unit can be tested and reused without dragging in unrelated dependencies.

## Heuristics / actionable rules
1. **Name test**: if you cannot describe what a module or class does without using "and", "or", or vague nouns (`Manager`, `Helper`, `Utils`, `Misc`), its cohesion is likely coincidental or logical.
2. **Field-usage clustering**: inside a class, check which methods touch which fields. If methods partition into two or more disconnected groups, consider splitting the class (*Clean Code* ch. 10; Fowler, *Refactoring* "Extract Class").
3. **Group by reason to change, not by execution time**: avoid putting unrelated startup/teardown/request-hook steps directly into one function; instead, have the lifecycle hook *delegate* to cohesive modules (turning temporal cohesion into clean orchestration).
4. **Eliminate logical-cohesion flags**: if a function takes a mode/type flag to dispatch between unrelated operations, split it into separate functionally cohesive functions.
5. **Preserve informational cohesion**: do not shatter a class that encapsulates one coherent data structure or domain concept just to chase tiny class size (see [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion)).
6. **Keep helpers close to their caller**: small private functions used by one module belong in that module, not in a shared global `utils` dumping ground.

## Smells & violations
- Grab-bag files or classes named `utils`, `helpers`, `common`, `shared`, `Manager`, `Processor`, `Handler` accumulating unrelated functions (coincidental cohesion).
- **Divergent Change** (Fowler, *Refactoring* ch. 3): one class is modified for completely different kinds of requirements (e.g., both pricing rules and CSV export formatting).
- **Large Class / God Object** with many fields where each method only uses a small subset (high LCOM).
- A class with two distinct constructor paths or many optional/nullable fields that are only populated in certain modes.
- Functions that perform multiple unrelated side effects merely because they happen at the same lifecycle event (e.g. `onUserLogin()` updating metrics, purging caches, and sending marketing emails inline).

## Trade-offs, limits & counter-arguments
- **Over-fragmentation (shallow modules)**: pushing cohesion or SRP to an extreme splits naturally related operations across dozens of tiny classes or files, forcing readers to trace indirection for a single concept. Ousterhout (*APOSD* ch. 9 "Better Together or Better Apart?") explicitly argues that code sharing information or forming a single abstraction should stay *together* even if the resulting module is larger. See [deep-modules-and-complexity.md](./deep-modules-and-complexity.md) and [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion).
- **Temporal cohesion at the orchestration edge**: bootstrap/composition roots (`main`, DI setup, shutdown hooks) are legitimately temporal — their job is to sequence startup/shutdown. The rule is to keep them thin orchestrators that delegate to cohesive units, not to embed business logic inside them *(author's synthesis)*.
- **LCOM blind spots**: value objects with many small getters, stateless service classes, and pure functional modules have few or no instance fields, making raw LCOM meaningless or misleading.

## Example
```ts
// BAD: coincidental & divergent cohesion — unrelated responsibilities in one class
class UserManager {
  constructor(private db: Db, private smtp: Smtp, private pdfLib: PdfLib) {}

  findByEmail(email: string): Promise<User | null> { /* uses this.db */ }
  save(user: User): Promise<void> { /* uses this.db */ }

  sendWelcomeEmail(user: User): Promise<void> { /* uses this.smtp */ }
  renderProfilePdf(user: User): Buffer { /* uses this.pdfLib */ }
}

// GOOD: split along cohesive boundaries (each class uses all its fields)
class UserRepository {
  constructor(private db: Db) {}
  findByEmail(email: string): Promise<User | null> { /* uses this.db */ }
  save(user: User): Promise<void> { /* uses this.db */ }
}

class UserOnboardingMailer {
  constructor(private smtp: Smtp) {}
  sendWelcomeEmail(user: User): Promise<void> { /* uses this.smtp */ }
}

class UserProfilePdfRenderer {
  constructor(private pdfLib: PdfLib) {}
  render(user: User): Buffer { /* uses this.pdfLib */ }
}
```

## Language notes
- **Go**: cohesion is organized primarily at the *package* level rather than the class level. Effective Go and Go package-naming conventions discourage generic `util`/`common` packages in favor of small, domain-named packages whose exported API represents one cohesive concept.
- **Rust**: modules (`mod`) and `impl` blocks group cohesive behavior around data types; traits allow cohesive behavioral capabilities to be attached without bloating a single struct's inherent methods.
- **Python / JavaScript / TypeScript**: because modules can export free functions without a wrapper class, cohesive pure functions often belong in a focused module (e.g. `dateRange.ts`, `tax.py`) rather than an artificial class with static methods — avoid letting a module degrade into a `utils` grab bag.
- **PHP**: PSR-4 maps one class per file; keeping classes cohesive prevents bloated service classes and keeps autoloaded files focused.

## Related topics
- [coupling.md](./coupling.md) — the external counterpart to cohesion.
- [solid.md](./solid.md#srp--single-responsibility-principle) — SRP as cohesion defined by actors/reasons to change.
- [deep-modules-and-complexity.md](./deep-modules-and-complexity.md) — Ousterhout's "Better Together or Better Apart?" perspective.
- [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion) — balancing splitting vs. keeping related code together.
- [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md)
- [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md) — Divergent Change, Large Class, Extract Class.

## Skill seeds
### Candidate rules
- Do not create or append unrelated functions to catch-all modules/classes (`utils`, `helpers`, `common`, `misc`, `Manager`).
- When a class's methods partition into disjoint subsets of instance fields (zero shared fields between subsets), split it into separate cohesive classes.
- Do not combine unrelated operations behind a mode/type flag (logical cohesion); expose separate functions or classes.
- Keep lifecycle hooks (startup, shutdown, request middleware) as thin orchestrators that delegate to cohesive modules rather than embedding mixed logic inline.
- Group related operations that share the same domain abstraction or hidden representation in the same module rather than scattering them across tiny single-method classes.

### Review checklist
- Can the module/class's purpose be stated in one sentence without "and" connecting unrelated domains?
- Do most methods in the class use most of its fields (low LCOM), or are there disconnected clusters?
- Are all functions added to this file related by a single domain concept or data pipeline, rather than just "utilities"?
- Does this class have to change for multiple unrelated stakeholders or technical concerns?
- Would splitting this module further require exposing internal representation that is currently hidden?

### Conflicts / tensions
- SRP (splitting by actor) vs. cohesion / deep modules (keeping tightly related logic together) → [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion)
- Small functions vs. deep modules → [principle-conflicts.md](./principle-conflicts.md#3-small-functions-vs-deep-modules)

## References
- Stevens, W. P., Myers, G. J., Constantine, L. L. "Structured Design." *IBM Systems Journal* 13(2):115–139, 1974. https://doi.org/10.1147/sj.132.0115
- Myers, G. J. *Reliable Software Through Composite Design.* Petrocelli/Charter, 1975; *Composite/Structured Design.* Van Nostrand Reinhold, 1978.
- Yourdon, E., Constantine, L. L. *Structured Design: Fundamentals of a Discipline of Computer Program and Systems Design.* Prentice-Hall, 1979.
- Chidamber, S. R., Kemerer, C. F. "A Metrics Suite for Object Oriented Design." *IEEE Transactions on Software Engineering* 20(6):476–493, 1994. https://doi.org/10.1109/32.295895
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004 (ch. 6–7).
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices.* Prentice Hall, 2002.
- Martin, R. C. *Clean Code.* Prentice Hall, 2008 (ch. 10 "Classes").
- Martin, R. C. *Clean Architecture.* Prentice Hall, 2017 (ch. 7 "SRP", ch. 13 "Component Cohesion").
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018 (ch. 3 "Bad Smells in Code").
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021 (ch. 2, 9).
- Parnas, D. L. "On the Criteria To Be Used in Decomposing Systems into Modules." *CACM* 15(12):1053–1058, 1972. https://doi.org/10.1145/361598.361623
- Go Authors. "Effective Go." https://go.dev/doc/effective_go
