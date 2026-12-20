# Deep Modules & Managing Complexity

> In *A Philosophy of Software Design* (2018; 2nd ed. 2021), John Ousterhout argues that fighting **complexity** is the single most important problem in software design. Complexity is caused by *dependencies* and *obscurity* and manifests as *change amplification*, *cognitive load*, and *unknown unknowns*. Ousterhout's central remedy is designing **deep modules** — modules that provide powerful functionality behind simple, narrow interfaces, hide information cleanly, pull complexity downwards so callers stay simple, and give each layer a genuinely distinct abstraction. This philosophy directly challenges *Clean Code*'s preference for tiny functions and aggressive decomposition.

## Origin & definitions

### Ousterhout's definition of complexity (*APOSD*, ch. 2)
- John Ousterhout, *A Philosophy of Software Design* (2018; 2nd ed. 2021, ch. 2 "The Nature of Complexity"), defines **complexity** as *"anything related to the structure of a software system that makes it hard to understand and modify the system."*
- **Three symptoms of complexity**:
  1. **Change amplification**: a seemingly simple change requires modifying code in many different places.
  2. **Cognitive load**: how much a developer must hold in their head to complete a task.
  3. **Unknown unknowns** (the worst symptom): it is not obvious which pieces of code must be modified, or what information must be considered, to complete a task safely.
- **Two root causes**:
  1. **Dependencies**: code cannot be understood or modified in isolation (see [coupling.md](./coupling.md)).
  2. **Obscurity**: important information is not obvious (poor names, missing documentation, hidden conventions, inconsistent design).

### Strategic vs. tactical programming (*APOSD*, ch. 3)
- **Tactical programming**: optimizing purely for getting the current feature or bug fix working as fast as possible ("tactical tornado"), accepting shortcuts that accumulate complexity.
- **Strategic programming**: treating working code as necessary but not sufficient; investing continuously (Ousterhout suggests ~10–20% of development time) in clean abstractions, refactoring, and design improvements so future changes stay cheap.

### Deep vs. shallow modules (*APOSD*, ch. 4)
- Visualize a module as a rectangle: its **width** is the complexity of its interface (everything a caller must know to use it — signatures, exceptions, side effects, ordering rules), and its **area** is the functionality it delivers.
- **Deep module**: small, simple interface hiding substantial implementation complexity (e.g. the Unix file I/O API — `open`, `read`, `write`, `lseek`, `close` — hiding caching, permissions, block layout, and device drivers; or a garbage collector with virtually no interface at all).
- **Shallow module**: interface is nearly as complex as (or more complex than) the functionality it provides — e.g., a trivial wrapper class, a 3-line helper whose signature and docs take as much effort to learn as reading its body, or Java's classic `FileInputStream` + `BufferedInputStream` + `ObjectInputStream` ceremony (Ousterhout's own example in ch. 4).
- Ousterhout warns against **"classitis"**: the misconception that classes and methods should always be small, which produces armies of shallow modules that add interface complexity without hiding anything.

### Information hiding & information leakage (*APOSD*, ch. 5)
- Building directly on Parnas (1972; see [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md)): each module should encapsulate a design decision or piece of knowledge.
- **Information leakage**: occurs when the same design decision (e.g. a file format, wire protocol, or internal data representation) is reflected in multiple modules, even if they don't directly call each other.
- **Temporal decomposition** (a common cause of leakage): splitting code strictly by the order in which steps execute (e.g., separate `FileReader` and `FileWriter` classes that both know the binary file format) instead of grouping by the information they hide.

### Pulling complexity downwards & distinct layers (*APOSD*, ch. 7–8)
- **Different Layer, Different Abstraction** (ch. 7): adjacent architectural layers should provide meaningfully different abstractions. **Pass-through methods** (methods that do little besides forward arguments to another method with the same signature) and **pass-through variables** (parameters threaded through many layers just to reach a deep callee) are red flags of shallow, redundant layers.
- **Pull Complexity Downwards** (ch. 8): it is more important for a module to have a simple interface than a simple implementation. Most modules have more users than developers, so absorb unavoidable complexity inside the module (and choose sensible defaults rather than proliferating configuration knobs) rather than pushing it onto every caller.
- **Define Errors Out of Existence** (ch. 10): design APIs so edge cases are handled naturally rather than throwing exceptions callers must handle (e.g. `substring` clamping out-of-range bounds or `delete` being idempotent on missing keys). See [../foundations/error-handling.md](../foundations/error-handling.md).
- **Better Together or Better Apart?** (ch. 9): bring code together if it shares information, is always used together, or simplifies the interface; split it when the parts are genuinely independent.

### Contrast with *Clean Code* (Ousterhout vs. Martin debate)
- In early 2025, John Ousterhout and Robert C. Martin published a direct, structured written debate comparing *APOSD* and *Clean Code* (`github.com/johnousterhout/aposd-vs-clean-code`) *(label: primary-author debate / critique)*.
- Key disagreements:
  - **Function length & decomposition**: *Clean Code* (ch. 3) advocates very short functions (often 4–10 lines) that "do one thing." Ousterhout argues that aggressive splitting creates **shallow methods**, scatters tightly related logic across many call sites, and *increases* cognitive load (forcing readers to jump around to reconstruct a single algorithm).
  - **Comments**: *Clean Code* (ch. 4) treats comments largely as a smell ("a failure to express ourselves in code"). Ousterhout (*APOSD* ch. 12–13) argues that code cannot express *why*, high-level abstractions, or interface contracts, and that good comments are essential to reduce obscurity and unknown unknowns. See [../foundations/comments-and-documentation.md](../foundations/comments-and-documentation.md).
  - **TDD**: Martin treats strict test-first TDD as a core discipline; Ousterhout cautions that strict TDD can encourage *tactical* programming (focused on passing the next small test rather than designing deep abstractions up front; *APOSD* ch. 19).

## Why it matters
- **Optimizes for reading and modifying**: software is read and changed far more often than written; deep modules reduce the surface area a developer or agent must understand.
- **Prevents architectural sprawl**: guards against the common failure mode of "clean" codebases that have 50 tiny pass-through classes and still require editing 8 files for one feature.
- **Eliminates unknown unknowns**: clear abstractions, hidden representations, and concise interface documentation make invariants discoverable.

## Heuristics / actionable rules
1. **Maximize the functionality-to-interface ratio**: before extracting a new class, module, or function, ask whether its interface is substantially simpler than its implementation. If not, keep it inline or merge it with a related module.
2. **Eliminate pass-through methods**: if a layer merely forwards calls to the layer below with the same arguments and abstraction level, collapse the layers or move the responsibility.
3. **Avoid excessive configuration parameters**: choose good defaults and compute values automatically when possible instead of pushing tuning complexity onto callers (*APOSD* ch. 8).
4. **Group by hidden information, not execution order**: if two modules both parse/serialize the same format or know the same schema, merge them or hide the format inside one module (avoid temporal decomposition).
5. **Favor slightly general-purpose interfaces**: making a module slightly more general often *simplifies* its interface and makes it deeper, while still solving today's concrete need (*APOSD* ch. 6 "General-Purpose Modules are Deeper").
6. **Invest strategically**: when modifying existing code, leave the design cleaner than you found it rather than bolting on special-case patches (*APOSD* ch. 3 & 16).

## Smells & violations
- **Shallow wrappers**: classes or functions whose signature + docstring is nearly as long as their body.
- **Pass-through methods / layers**: Controller → Service → Manager → Repository where every layer exposes the exact same method signature and just delegates (`return this.repo.find(id)`).
- **Pass-through variables**: threading a `traceId`, `locale`, or `config` parameter through 6 intermediate functions that never use it.
- **Information leakage**: changing one file format or DB column requires updating separate reader, writer, validator, and mapper classes.
- **Conjoined methods**: two small methods that cannot be understood independently — reading one forces you to read the other (*APOSD* ch. 9).
- **Configuration explosion**: functions/constructors taking 10+ tuning parameters that callers don't know how to set.

## Trade-offs, limits & counter-arguments
- **"Deep" is not a license for God Objects**: a huge 2,000-line class that mixes unrelated domains (low cohesion, multiple actors) is *not* a deep module — it has a huge implicit interface and high internal cognitive load. Depth means a *small, coherent* interface hiding *related* complexity *(author's synthesis)*.
- **Legitimate pass-throughs at architectural boundaries**: a thin adapter or controller translating HTTP/CLI transport types into domain types provides a *different abstraction* (transport vs. domain) and is justified even if the body is short.
- **General-purpose vs. YAGNI**: Ousterhout's "somewhat general-purpose" (ch. 6) can be misread as speculative over-engineering; the check is whether generalization makes the interface *simpler* today, not whether it adds hooks for imaginary future features.
- **Small functions still shine for pure sub-steps**: extracting a self-contained pure helper with a crystal-clear name (e.g. `parseIsoDuration`) reduces cognitive load without creating conjoined methods. See [principle-conflicts.md](./principle-conflicts.md#3-small-functions-vs-deep-modules).

## Example
```ts
// BAD: shallow pass-through layers + temporal decomposition leaking wire format
class OrderPayloadEncoder { encode(o: Order): Uint8Array { /* knows v1 layout */ } }
class OrderPayloadDecoder { decode(b: Uint8Array): Order { /* knows v1 layout */ } }
class OrderTransportFacade {
  constructor(private enc: OrderPayloadEncoder, private dec: OrderPayloadDecoder, private net: Net) {}
  sendOrder(o: Order) { return this.net.send(this.enc.encode(o)); } // shallow pass-through
  recvOrder(b: Uint8Array) { return this.dec.decode(b); }           // shallow pass-through
}

// GOOD: one deep module hiding the wire format behind a simple interface
class OrderWireCodec {
  encode(order: Order): Uint8Array { /* v1 layout hidden in one module */ }
  decode(bytes: Uint8Array): Order { /* v1 layout hidden in one module */ }
}
```

## Language notes
- **Go**: Go's standard library (`io.Reader`, `net/http`, `os.File`) exemplifies deep modules — tiny interfaces hiding rich implementations. `context.Context` is Go's idiomatic mechanism to avoid ad-hoc pass-through variables for cancellation/deadlines/request-scoped values.
- **Rust**: crates and `mod` visibility (`pub`, `pub(crate)`) make it natural to expose a small, deep public API while keeping rich internal submodules private; `From`/`Into` and builder defaults pull complexity downwards.
- **JavaScript / TypeScript**: barrel files (`index.ts`) and ES module exports let a directory act as a single deep module with a minimal exported surface, hiding internal helper files. Avoid over-splitting every 5-line helper into its own exported file.
- **Python**: packages (`__init__.py` with `__all__`) expose a concise public facade over richer internal modules; default parameter values pull configuration complexity downwards.
- **PHP**: avoid mandatory multi-layer enterprise boilerplate (Controller → Handler → Service → Manager → Repository) when the middle layers add no distinct abstraction.

## Related topics
- [coupling.md](./coupling.md) — dependencies as a root cause of complexity.
- [cohesion.md](./cohesion.md) — "Better Together or Better Apart?" vs. cohesion.
- [law-of-demeter.md](./law-of-demeter.md) — Middle Man as a shallow-module symptom.
- [principle-conflicts.md](./principle-conflicts.md#3-small-functions-vs-deep-modules) — resolving Clean Code vs. APOSD.
- [../foundations/functions-and-methods.md](../foundations/functions-and-methods.md), [../foundations/comments-and-documentation.md](../foundations/comments-and-documentation.md), [../foundations/error-handling.md](../foundations/error-handling.md), [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md)

## Skill seeds
### Candidate rules
- Do not introduce a new wrapper class, layer, or helper function unless its interface is meaningfully simpler than its implementation or it crosses a genuine abstraction boundary.
- Do not create pass-through methods that simply forward identical parameters to a single inner call without changing the abstraction level.
- Keep encoding/decoding, reading/writing, or other operations that share knowledge of a private format or representation in the same module (avoid information leakage).
- Pull complexity downwards: provide sensible defaults and absorb edge cases inside the module rather than forcing every caller to pass extra flags or handle avoidable errors.
- Do not split a cohesive algorithm into tiny conjoined helper methods that cannot be understood independently.

### Review checklist
- Does this new module/class/function hide substantial complexity behind a simpler interface, or is it shallow?
- Does every architectural layer touched by this change provide a genuinely different abstraction?
- Is any internal representation, schema, or format leaked across multiple modules?
- Are any parameters being threaded through intermediate functions that don't use them?
- Did this change push avoidable complexity (config knobs, edge-case checks, error handling) onto callers instead of absorbing it inside the module?

### Conflicts / tensions
- Small functions (*Clean Code*) vs. deep modules (*APOSD*) → [principle-conflicts.md](./principle-conflicts.md#3-small-functions-vs-deep-modules)
- SRP vs. keeping tightly related logic together → [principle-conflicts.md](./principle-conflicts.md#4-srp-vs-cohesion)

## References
- Ousterhout, J. *A Philosophy of Software Design.* Yaknyam Press, 2018; 2nd ed., 2021 (ch. 2–10, 12–13, 16, 19).
- Ousterhout, J., Martin, R. C. "A Philosophy of Software Design vs. Clean Code" (written discussion). GitHub, 2025. https://github.com/johnousterhout/aposd-vs-clean-code
- Martin, R. C. *Clean Code: A Handbook of Agile Software Craftsmanship.* Prentice Hall, 2008 (ch. 3–4).
- Parnas, D. L. "On the Criteria To Be Used in Decomposing Systems into Modules." *CACM* 15(12):1053–1058, 1972. https://doi.org/10.1145/361598.361623
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018 (ch. 3 "Middle Man", ch. 7 "Remove Middle Man").
