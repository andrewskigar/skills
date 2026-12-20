# Coupling

> Coupling is the degree to which one module depends on another — how much you must know about, or change in, module B when you read or change module A. The term comes from Stevens, Myers & Constantine's 1974 "Structured Design" paper, was ranked into a ladder of named levels by Myers (content → data), generalized for objects by Page-Jones as *connascence*, and turned into package-level metrics (afferent/efferent coupling, instability) by Robert C. Martin. The practical goal is not "zero coupling" (a system with no coupling does nothing) but coupling that is *few, narrow, explicit, stable and local*.

## Origin & definitions

### Stevens, Myers & Constantine (1974)
- "Structured Design" (IBM Systems Journal 13(2), 1974) introduced **coupling** as the measure of the strength of association established by a connection from one module to another, and argued that strong coupling makes a system harder to understand, change and correct, because modules cannot be studied or modified independently.
- The 1974 paper does **not** present the familiar six-rung ladder. It analyses coupling along several factors: the *type of connection* (references to a module's name/interface vs. references into its internals), the *complexity of the interface*, the *type of information flow* (**data**, **control**, or a **hybrid** of both), and *binding time*. It specifically discusses **common-environment coupling** (modules sharing a global data area) as a strong and undesirable form.
- Its paired concept, *cohesiveness*, is covered in [cohesion.md](./cohesion.md).

### Myers' ordered levels (1975 / 1978)
Glenford Myers, *Reliable Software Through Composite Design* (1975; revised as *Composite/Structured Design*, 1978), ch. "Module Coupling", gives the ordered list (worst → best) that most textbooks now reproduce:

| Level | Meaning | Modern example |
|---|---|---|
| **Content** | One module refers to or modifies the inside of another (its local data or code). | Reflection into private fields; monkey-patching another module's internals. |
| **Common** | Modules share a global data area. | Mutable globals, singletons holding mutable state, shared `static` registries. |
| **External** | Modules share an externally imposed format, protocol or device interface. | Two services both parsing the same ad-hoc file layout or env-var contract. |
| **Control** | One module passes a flag that directs the other's internal logic. | `render(doc, isPreview: boolean)`; mode enums that switch behaviour. |
| **Stamp** (data-structure) | Modules share a composite structure but each uses only part of it. | Passing a whole `User` record to a function that needs only `email`. |
| **Data** | Modules communicate only through parameters that are elementary data items, all of which are used. | `sendEmail(address, subject, body)`. |

**Naming caveats (verify before quoting):**
- "Common" in Myers' list descends from 1974's "common-environment coupling" (and FORTRAN `COMMON` blocks).
- Yourdon & Constantine's book *Structured Design* (1979) and Page-Jones' *Practical Guide to Structured Systems Design* (1980) use overlapping but not identical vocabulary; some later texts add *message coupling* (OO) or *no coupling* at the bottom, and some swap the order of external/common. Treat the ladder as a teaching device, not a measurement scale.
- McConnell, *Code Complete* 2nd ed., ch. 5 ("Design in Construction", §5.3 coupling discussion) re-casts coupling for OO code as *simple-data-parameter*, *simple-object*, *object-parameter* and *semantic* coupling, and judges coupling by *size* (number of connections), *visibility* (explicit vs. hidden) and *flexibility* (ease of changing the connection). Semantic coupling — one module relying on knowledge of another's internal behaviour — is called the most insidious.

### Connascence (Page-Jones)
Meilir Page-Jones introduced *connascence* ("born together") in "Comparing Techniques by Means of Encapsulation and Connascence" (CACM 1992) and developed it in *What Every Programmer Should Know About Object-Oriented Design* (1995) and *Fundamentals of Object-Oriented Design in UML* (2000). Two elements are connascent if a change in one requires a change in the other to keep the system correct. Page-Jones' forms, roughly weakest → strongest:

- **Static** (visible in source): connascence of **name**, **type**, **meaning/convention** (e.g. magic values: `-1` means "not found"), **position** (argument order), **algorithm** (both sides must use the same hash/encoding).
- **Dynamic** (visible only at run time): connascence of **execution** (order of calls), **timing**, **value** (values must change together, e.g. invariants spread across objects), **identity** (must refer to the same instance).

Page-Jones' guidance, paraphrased: minimise overall connascence by encapsulation; keep strong connascence **local** (inside a class/function) and allow only weak connascence across boundaries; convert strong forms to weaker ones (e.g. position → name via named parameters or parameter objects; meaning → type via enums/value types). Exact ordering of forms varies slightly between his 1995 and 2000 books; cite the work, not a specific page. (Later popularisations, e.g. connascence.io, are not authoritative.)

### Afferent / efferent coupling (Martin)
Robert C. Martin, "OO Design Quality Metrics: An Analysis of Dependencies" (1994), *ASD:PPP* (2002) package-principles chapters, and *Clean Architecture* (2017) ch. 14 "Component Coupling":
- **Ca (afferent)** — number of outside classes/components that depend on this one (incoming; "responsibility").
- **Ce (efferent)** — number of outside classes/components this one depends on (outgoing; "dependence").
- **Instability** `I = Ce / (Ca + Ce)` (0 = maximally stable, 1 = maximally unstable).
- **Stable Dependencies Principle**: depend in the direction of stability. **Stable Abstractions Principle**: stable components should be abstract. **Acyclic Dependencies Principle**: no cycles in the component dependency graph.

### Loose coupling via interfaces / dependency inversion
- GoF (1994), ch. 1 §1.6: "Program to an interface, not an implementation." Clients that know only an abstract type are insulated from concrete classes.
- Martin's Dependency Inversion Principle (C++ Report 1996; *ASD:PPP* ch. 11): high-level policy and low-level detail both depend on abstractions owned by the policy side. See [solid.md](./solid.md#dip--dependency-inversion-principle).
- Fowler, "Inversion of Control Containers and the Dependency Injection pattern" (2004): injection decouples a class from the construction of its collaborators. See [../patterns/dependency-injection.md](../patterns/dependency-injection.md).
- Parnas (1972): decompose around design decisions likely to change and hide each behind an interface — coupling is lowest when modules share only interface assumptions. See [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md).

### Temporal coupling
- *The Pragmatic Programmer* (1999) ch. 5 "Bend or Break", section "Temporal Coupling"; 20th anniv. ed. (2019) Topic 33 "Breaking Temporal Coupling" (ch. 6 "Concurrency"): coupling in *time* — code that insists A happen before B (or at the same time) when the domain doesn't require it.
- *Clean Code* (2008) ch. 17 heuristic **G31 "Hidden Temporal Couplings"**: when calls must happen in order, make the order explicit, e.g. by having each step return what the next one needs ("bucket brigade").
- In connascence terms this is connascence of execution/timing — a strong, dynamic form.

## Why it matters
- **Change amplification**: tightly coupled modules force edits to ripple (Ousterhout calls this a symptom of complexity; see [deep-modules-and-complexity.md](./deep-modules-and-complexity.md)).
- **Comprehension**: to understand a module you must also understand everything it is coupled to (Stevens et al. 1974).
- **Testability**: hidden coupling (globals, statics, `new` deep in logic) makes isolation in tests hard.
- **Reuse and deployment**: Martin's component metrics exist because coupling determines what must be rebuilt/redeployed together.

## Heuristics / actionable rules
1. Prefer **data coupling**: pass the few values a function needs, not a god object, a context bag, or a flag.
2. Replace **control flags** with separate functions or polymorphism (Martin, *Clean Code* ch. 3 "Flag Arguments"; Fowler, *Refactoring* 2nd ed. "Remove Flag Argument").
3. Eliminate **common coupling**: no mutable globals or mutable singletons; inject collaborators.
4. Never reach into another module's internals (**content coupling**): no reflection on private members, no relying on undocumented behaviour (McConnell's *semantic coupling*).
5. Make coupling **visible**: dependencies appear in constructor/function signatures, not in hidden lookups.
6. Weaken connascence across boundaries: named/keyword args or parameter objects instead of long positional lists; enums/value types instead of magic values; one shared implementation instead of two copies of an algorithm.
7. Keep strong connascence **local** — inside a function or class — rather than across modules or services.
8. Depend on **abstractions owned by the consumer**, especially at I/O boundaries (DB, HTTP, clock, randomness, filesystem).
9. Point dependencies toward **stable** modules; keep volatile code at the leaves.
10. Make required **ordering** explicit: return the result of step 1 as the input of step 2; use builders or types (typestate) to forbid misuse; avoid `init()` methods that must be called before use.
11. Keep the dependency graph between modules/packages **acyclic**.

## Smells & violations
- Function takes a boolean/enum that selects completely different branches (control coupling).
- Function receives an object but reads only one or two fields (stamp coupling) — often a sign the parameter type is too broad.
- `import` of a concrete infrastructure class (DB client, HTTP client) inside domain logic.
- Mutable module-level state, service locators, `static` mutable caches.
- "Shotgun surgery" and "divergent change" (Fowler, *Refactoring* ch. 3) — classic symptoms of misplaced coupling. See [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md).
- "Feature envy" and "inappropriate intimacy / insider trading" (Fowler).
- Methods that must be called in a specific undocumented order (`open()` before `read()` before `close()`, `setup()` before `run()`).
- Two modules that contain the same parsing/encoding/validation logic (connascence of algorithm).
- Long positional argument lists of the same type (connascence of position).
- Cyclic imports between packages.

## Trade-offs, limits & counter-arguments
- **Coupling is required.** Modules must collaborate; the aim is to make coupling cheap to change, not to eliminate it. Over-abstracting every dependency behind an interface adds indirection with no benefit when there is only one implementation and no test seam needed *(author's synthesis; cf. Ousterhout's critique of shallow modules and pass-through layers, APOSD ch. 4 & 7)*.
- **DRY vs coupling**: extracting shared code couples its callers to it; sharing code that only *looks* alike creates false coupling. See [principle-conflicts.md](./principle-conflicts.md#1-dry-vs-low-coupling) and [../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md).
- **Stamp coupling is sometimes fine**: passing a cohesive value object (e.g. `Money`, `DateRange`) is better than splitting it into primitives (which invites the *Primitive Obsession* and *Long Parameter List* smells). Fowler's "Introduce Parameter Object" deliberately trades data coupling for stamp coupling.
- **Metrics are indicators**: Ca/Ce and instability are heuristics; Martin himself presents the "main sequence" as a guide, not a hard rule.
- **Decoupling in time** (async/events) reduces temporal coupling but introduces eventual consistency, harder debugging and implicit contracts (connascence of meaning in message formats) *(author's synthesis; cf. Hohpe & Woolf, EIP)*.

## Example
```ts
// BAD: control + common + stamp coupling
let currentConfig: Config;                       // common (global, mutable)
function report(user: User, asCsv: boolean) {    // control flag
  const rows = db.query(`... ${user.id}`);       // hidden dependency; stamp (whole User for id)
  return asCsv ? toCsv(rows, currentConfig.sep) : toHtml(rows);
}

// GOOD: data coupling, explicit dependencies, no flag
interface ReportRows { forUser(userId: UserId): Row[]; }   // abstraction owned by the consumer

class Reports {
  constructor(private rows: ReportRows) {}
  csv(userId: UserId, separator: string): string { return toCsv(this.rows.forUser(userId), separator); }
  html(userId: UserId): string { return toHtml(this.rows.forUser(userId)); }
}
```
```ts
// Temporal coupling made explicit: you cannot call send() without a connected session
const session = await Client.connect(url);   // returns a Session only once connected
await session.send(msg);
```

## Language notes
- **Go**: interfaces are satisfied implicitly, so the idiom is to define small interfaces *at the consumer* ("accept interfaces, return structs" is a common Go proverb; Effective Go, section "Interfaces and other types"). The compiler forbids import cycles between packages, enforcing an acyclic dependency graph.
- **Rust**: traits plus generics give compile-time loose coupling; the ownership/borrow system makes shared mutable (common) coupling explicit (`Rc<RefCell<_>>`, `Arc<Mutex<_>>`). The typestate pattern can encode required call ordering in types (Rust API Guidelines discuss type-safety idioms such as builders and newtypes).
- **TypeScript/JavaScript**: structural typing means any object of the right shape satisfies an interface — easy to decouple, but also easy to couple to shapes accidentally. ES modules are singletons: module-level `let` state is common coupling.
- **Python**: duck typing and `typing.Protocol` (PEP 544) allow consumer-defined structural interfaces; keyword-only arguments (`def f(*, a, b)`) weaken connascence of position. Module-level mutable state is common coupling.
- **PHP**: constructor promotion (PHP 8.0) and named arguments (PHP 8.0) make explicit dependencies and connascence-of-name cheap; PSR-11 (container interface) standardizes containers, but using the container as a service locator inside domain code reintroduces hidden coupling.

## Related topics
- [cohesion.md](./cohesion.md) — the complementary internal measure.
- [law-of-demeter.md](./law-of-demeter.md) — limits structural coupling to "friends".
- [solid.md](./solid.md) — DIP and ISP are coupling-reduction principles.
- [deep-modules-and-complexity.md](./deep-modules-and-complexity.md) — dependencies as a root cause of complexity; information leakage.
- [composition-over-inheritance.md](./composition-over-inheritance.md) — inheritance as the tightest OO coupling.
- [principle-conflicts.md](./principle-conflicts.md)
- [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md)
- [../foundations/dry-yagni-kiss.md](../foundations/dry-yagni-kiss.md)
- [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md)
- [../patterns/dependency-injection.md](../patterns/dependency-injection.md), [../patterns/strategy.md](../patterns/strategy.md)

## Skill seeds
### Candidate rules
- Do not introduce new mutable global or module-level state; pass state explicitly.
- Do not add boolean/enum parameters that select between unrelated behaviours; split the function or use polymorphism.
- Pass the narrowest data a function needs unless the wider value is a cohesive value object.
- Declare all collaborators in the constructor or function signature; do not instantiate infrastructure (DB, HTTP, clock, random) inside domain logic.
- Do not access private/internal members of another module (reflection, `_private`, `@internal`) outside tests designed for it.
- Replace long positional parameter lists (> 3 same-typed params) with named/keyword args or a parameter object.
- Make required call order impossible to violate (return the next-step object, or use a builder/typestate) instead of documenting it.
- Never create an import cycle between packages/modules.
- When duplicating an algorithm on both sides of a boundary (encode/decode, validation), extract it to one shared place.

### Review checklist
- Does any changed function take a flag that changes what it does (not just how)?
- Did the change add or read mutable global/static state?
- Are all dependencies visible in signatures?
- Does a function receive a large object but use only one or two fields?
- Does domain code import concrete infrastructure?
- Must callers invoke methods in a particular order that the types don't enforce?
- Does the change create or extend a dependency cycle?
- If two modules must change together, is that coupling local (same module) or spread across boundaries?

### Conflicts / tensions
- DRY vs coupling → [principle-conflicts.md](./principle-conflicts.md#1-dry-vs-low-coupling)
- Abstraction-everywhere (DIP) vs KISS/YAGNI → [principle-conflicts.md](./principle-conflicts.md#5-ocp--dip-vs-yagni)
- Data coupling (primitives) vs Primitive Obsession smell → prefer value objects ([../patterns/value-object.md](../patterns/value-object.md)).

## References
- Stevens, W. P., Myers, G. J., Constantine, L. L. "Structured Design." *IBM Systems Journal* 13(2):115–139, 1974. https://doi.org/10.1147/sj.132.0115
- Myers, G. J. *Reliable Software Through Composite Design.* Petrocelli/Charter, 1975; *Composite/Structured Design.* Van Nostrand Reinhold, 1978.
- Yourdon, E., Constantine, L. L. *Structured Design: Fundamentals of a Discipline of Computer Program and Systems Design.* Prentice-Hall, 1979.
- Page-Jones, M. "Comparing Techniques by Means of Encapsulation and Connascence." *Communications of the ACM* 35(9):147–151, 1992. https://doi.org/10.1145/130994.131004
- Page-Jones, M. *What Every Programmer Should Know About Object-Oriented Design.* Dorset House, 1995.
- Page-Jones, M. *Fundamentals of Object-Oriented Design in UML.* Addison-Wesley, 2000.
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices.* Prentice Hall, 2002.
- Martin, R. C. *Clean Architecture.* Prentice Hall, 2017 (ch. 14 "Component Coupling").
- Martin, R. C. *Clean Code.* Prentice Hall, 2008 (ch. 3; ch. 17 G31).
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004 (ch. 5).
- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns.* Addison-Wesley, 1994 (ch. 1 §1.6).
- Fowler, M. "Inversion of Control Containers and the Dependency Injection pattern." martinfowler.com, 2004. https://martinfowler.com/articles/injection.html
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018.
- Hunt, A., Thomas, D. *The Pragmatic Programmer.* Addison-Wesley, 1999; 20th Anniversary ed., 2019.
- Parnas, D. L. "On the Criteria To Be Used in Decomposing Systems into Modules." *CACM* 15(12):1053–1058, 1972. https://doi.org/10.1145/361598.361623
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- Go Authors. "Effective Go." https://go.dev/doc/effective_go
- PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
