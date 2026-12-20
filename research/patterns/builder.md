# Builder

> "Builder" names two related but distinct patterns: **GoF Builder** separates the step-by-step construction algorithm (`Director`) from the product representation (`ConcreteBuilder`), so the same build steps can produce different representations; **Bloch's Effective Java Builder** is a fluent staging object that simulates named optional parameters and constructs an immutable value cleanly without telescoping constructors. Most modern codebases mean Bloch's form — and in languages with named arguments or struct/object literals, even that is often unnecessary unless invariants or multi-step assembly require it.

## Origin & definitions

- **GoF Builder — Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 3 "Creational Patterns", Builder.
  - **Intent (GoF):** "Separate the construction of a complex object from its representation so that the same construction process can create different representations."
  - **Participants / structure (GoF):**
    - `Builder` — specifies an abstract interface for creating parts of a `Product`.
    - `ConcreteBuilder` — implements `Builder` to assemble parts, tracks the representation it creates, and provides an interface (`getResult()`) for retrieving the product.
    - `Director` — constructs an object using the `Builder` interface.
    - `Product` — the complex object under construction (products built by different `ConcreteBuilder`s need not share a common base class).
  - **Applicability (GoF, paraphrased):** the algorithm for creating a complex object should be independent of the parts and how they are assembled; the construction process must allow different representations for the object constructed (e.g. parsing RTF into ASCII, TeX, or a text widget).
- **Bloch's Fluent Builder — Source:** Bloch, *Effective Java* 3rd ed. (2018), Item 2 "Consider a builder when faced with many constructor parameters".
  - **Intent (Bloch, paraphrased):** combine the safety of telescoping constructors with the readability of the JavaBeans setter pattern when a class has many (especially optional or same-typed) parameters, while keeping the resulting object immutable.
  - **Participants / structure (Bloch):** no `Director` and usually no abstract `Builder` interface — a nested/companion `Builder` class takes required parameters in its constructor, exposes fluent setter-like methods returning `this` for optional parameters, and exposes a parameterless `build()` that validates invariants and returns an immutable target object.
  - **Key distinction:** GoF Builder varies the *representation* produced by a shared `Director` algorithm; Bloch's Builder varies the *configuration* of a single (usually immutable) product type *(author's synthesis)*.

## Why it matters

- Eliminates **telescoping constructors** and positional boolean/numeric parameter lists that are easy to transpose (Bloch Item 2; Martin, *Clean Code* Ch. 3 on argument counts — see [functions and methods](../foundations/functions-and-methods.md)).
- Preserves **[immutability](../architecture/immutability.md)**: unlike the JavaBeans pattern (zero-arg constructor + setters), the product is never exposed in a half-initialized mutable state (Bloch Item 2).
- Centralizes cross-field invariant validation inside `build()` rather than scattering checks across setters.
- In the GoF form, decouples a complex assembly/parsing procedure (`Director`) from output format details ([coupling](../architecture/coupling.md), [SOLID](../architecture/solid.md)).

## Heuristics / actionable rules

1. **Distinguish which Builder you need:** only introduce a `Director` + abstract `Builder` when the *same* construction sequence must produce *different* representations; otherwise use the simpler Bloch/fluent form (or language-native named parameters).
2. Put **required parameters** in the builder's constructor (or enforce them via typestate in Rust) so callers cannot forget them at compile time (Bloch Item 2).
3. Make the built product **immutable**; the builder itself is the mutable staging area (Bloch Item 2).
4. Validate single-field constraints as early as possible and **cross-field invariants** in `build()`; fail with a clear error rather than returning a broken object.
5. Prefer **language-native alternatives** (named parameters, options objects/structs with defaults) over a builder class when the language supports them cleanly and no multi-step assembly is needed *(author's synthesis)*.
6. Use a builder for **test data** ("Test Data Builder" idiom) only when domain objects have many fields and tests need readable overrides of a valid default *(author's synthesis)*.

## Smells & violations

- A constructor with 4+ parameters of the same type (`new Widget(10, 20, 0, 5, true, false)`).
- Telescoping constructor overloads that forward to each other with `null`/`0`/`false` defaults (Bloch Item 2).
- A class with a zero-arg constructor plus setters that must be called in an undocumented order before the object is usable (JavaBeans anti-pattern for immutable concepts).
- A `Builder` with 1–2 fields that duplicates a trivial constructor or options literal (speculative generality).
- A `Builder` that exposes getters and gets passed around as a DTO instead of calling `build()`.

## Trade-offs, limits & counter-arguments

- **Verbosity and boilerplate:** Bloch Item 2 explicitly warns that a builder adds code (duplicating fields between builder and product) and runtime allocation cost for the builder object itself — only worthwhile when there are enough parameters (Bloch suggests roughly four or more, especially if more will be added later).
- **Runtime vs. compile-time checks:** if required fields are set via fluent methods instead of the builder constructor (or typestate), missing fields fail only at runtime in `build()`.
- **Shallow wrapper risk:** adding a builder for a simple data record adds indirection without hiding complexity (Ousterhout, *A Philosophy of Software Design*, Ch. 4 — see [deep modules](../architecture/deep-modules-and-complexity.md)).

## When NOT to use

- The object has only 1–3 clear parameters — use a constructor or named factory ([factory-method](factory-method.md)).
- Your language has **named arguments with defaults** (Python, PHP 8+) or **typed options objects** (TypeScript) and the object does not require multi-step accumulation (e.g. adding repeated items or conditional steps).
- The object is legitimately mutable and incrementally edited over its lifetime — a builder only helps during construction.
- You need to choose among *families* of related objects rather than assemble one complex object: use [abstract-factory](abstract-factory.md).

## Example

```ts
// Bad: positional parameters, easy to transpose, unclear intent
const req = new HttpRequest("POST", "/orders", undefined, 5000, true, false, 3);

// Good (TypeScript idiom): required args + typed options object for simple cases
interface RequestOptions {
  body?: Uint8Array;
  timeoutMs?: number;
  followRedirects?: boolean;
  retries?: number;
}
function createRequest(method: HttpMethod, url: string, opts: RequestOptions = {}): HttpRequest {
  const timeoutMs = opts.timeoutMs ?? 5000;
  if (timeoutMs <= 0) throw new RangeError("timeoutMs must be positive");
  return Object.freeze({ method, url, timeoutMs, retries: opts.retries ?? 0, ...opts });
}

// Good (Bloch-style fluent builder when multi-step accumulation & cross-field validation matter)
class QueryBuilder {
  private readonly filters: string[] = [];
  private limitVal?: number;
  constructor(private readonly table: string) {}
  where(clause: string): this { this.filters.push(clause); return this; }
  limit(n: number): this { this.limitVal = n; return this; }
  build(): Query {
    if (this.limitVal !== undefined && this.limitVal < 0) throw new RangeError("negative limit");
    return new Query(this.table, [...this.filters], this.limitVal);
  }
}
```

## Language notes

- **PHP:** PHP 8.0+ supports **named arguments** (`new Mailer(host: '...', port: 587, tls: true)`) and constructor property promotion, which removes most need for Bloch-style builders on simple DTOs. Fluent builders remain useful for multi-step DSLs (e.g. SQL query builders, PSR-7 message assembly) and immutable objects where `with*()` methods return cloned instances (as in PSR-7 `MessageInterface`).
- **JavaScript/TypeScript:** an options object (`{ timeoutMs: 5000, retries: 3 }`) with destructured defaults replaces Bloch's Builder for almost all flat configuration. Reserve fluent builders for staged/accumulating construction (query builders, schema builders, complex test fixtures) or when chaining enforces a readable DSL.
- **Go:** Go lacks optional/named parameters and method overloading. For flat structs, a **config struct literal** with useful zero values is idiomatic (*Effective Go*, "Allocation with new"). For extensible constructors (especially libraries), the **functional options** pattern (`NewServer(addr, WithTimeout(5*time.Second))`) is idiomatic instead of a fluent builder class — though fluent builders appear in some libraries (e.g. SQL/query builders). Note that returning an error from every chained method is awkward in Go, so builders typically defer errors to `Build() (T, error)`.
- **Python:** **keyword arguments with default values** and `@dataclass(frozen=True, kw_only=True)` (PEP 557; `kw_only` in Python 3.10+) make Bloch's Builder largely unnecessary. Use a builder only for genuinely multi-step, stateful accumulation (e.g. constructing a graph, AST, or document tree) or the GoF `Director`/`Builder` separation.
- **Rust:** Rust has no named or default function arguments, so **builders are first-class idiomatic** — Rust API Guidelines **C-BUILDER** ("Builders enable construction of complex values"). The guidelines distinguish *non-consuming* builders (`&mut self -> &mut Self`, e.g. `std::process::Command`, good for reuse and conditional calls) from *consuming* builders (`self -> Self`, good when moving owned values without cloning). For compile-time guarantees on required fields, the **typestate** builder pattern encodes set/unset fields in generic type parameters *(author's synthesis)*.

## Related topics

- [abstract-factory.md](abstract-factory.md) — GoF contrast: Abstract Factory creates families of products and returns each immediately; Builder constructs one complex product step by step and returns it last.
- [factory-method.md](factory-method.md) — one-shot named creation vs. multi-step assembly.
- [composite.md](composite.md) — GoF: what a Builder builds is often a Composite.
- [value-object.md](value-object.md) — builders frequently produce immutable value objects.
- Principles: [immutability](../architecture/immutability.md), [coupling](../architecture/coupling.md), [deep modules](../architecture/deep-modules-and-complexity.md), [functions and methods](../foundations/functions-and-methods.md).

## Skill seeds

### Candidate rules
- Do not write a Bloch-style builder in Python, PHP 8+, or TypeScript when named parameters or a typed options object already solve optional configuration cleanly.
- Require mandatory fields in the builder constructor (or typestate) rather than letting `build()` discover them at runtime.
- Produce an immutable object from `build()` and validate cross-field invariants there.
- Only introduce a GoF `Director` + abstract `Builder` when the same construction algorithm must produce multiple distinct representations.
- In Rust, follow C-BUILDER (`&mut self -> &mut Self` for reusable/conditional builders, `self -> Self` when moving owned data) for types with many optional parameters.

### Review checklist
- Does the target type actually have enough optional/same-typed parameters or multi-step assembly to justify a builder?
- Are required parameters enforced at compile time?
- Does `build()` return an immutable, fully validated object?
- Could a config struct, options object, or named arguments replace the builder with less code?
- Is the builder itself leaking into domain logic instead of being discarded after `build()`?

### Conflicts / tensions
- Boilerplate and extra types vs. call-site readability and immutability ([deep modules](../architecture/deep-modules-and-complexity.md), [immutability](../architecture/immutability.md)).
- Fluent chaining vs. Go's explicit `error` return convention.

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 3, Builder.
- Bloch, J. (2018). *Effective Java*, 3rd ed. Addison-Wesley. Item 2.
- Martin, R. C. (2008). *Clean Code*. Prentice Hall. Ch. 3 "Functions".
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- Rust API Guidelines, C-BUILDER. https://rust-lang.github.io/api-guidelines/type-safety.html#builders-enable-construction-of-complex-values-c-builder
- The Go Authors. *Effective Go*. https://go.dev/doc/effective_go
- Smith, E. V. (2017). PEP 557 – Data Classes. https://peps.python.org/pep-0557/
- PHP Manual, "Named Arguments". https://www.php.net/manual/en/functions.arguments.php#functions.named-arguments
- PHP-FIG. PSR-7: HTTP message interfaces. https://www.php-fig.org/psr/psr-7/
