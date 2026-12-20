# Adapter

> Adapter converts the interface of an existing class or module into another interface that clients expect, letting incompatible components collaborate without modifying either side. It is the primary tool for isolating third-party libraries, legacy code, and external APIs behind domain-owned interfaces — and is the implementation mechanism behind hexagonal ("ports and adapters") boundaries.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 4 "Structural Patterns", Adapter. Also known as *Wrapper*.
- **Intent (GoF):** "Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn't otherwise because of incompatible interfaces."
- **Participants / structure (GoF):**
  - `Target` — the domain-specific interface that `Client` uses.
  - `Client` — collaborates with objects conforming to `Target`.
  - `Adaptee` — an existing interface that needs adapting.
  - `Adapter` — adapts the interface of `Adaptee` to the `Target` interface.
- **Two GoF forms:**
  - *Object Adapter* (uses composition): `Adapter` holds a reference to an `Adaptee` instance and delegates calls to it. Can adapt `Adaptee` and any of its subclasses.
  - *Class Adapter* (uses multiple inheritance): `Adapter` inherits publicly from `Target` and privately/implementation-wise from `Adaptee`. Impossible in single-inheritance languages (Java, PHP, C#, JS) and less flexible than Object Adapter (see [composition over inheritance](../architecture/composition-over-inheritance.md)).
- **Applicability (GoF, paraphrased):** you want to use an existing class whose interface doesn't match what you need; you want to create a reusable class that cooperates with unrelated or unforeseen classes; (object adapter) you need to use several existing subclasses without subclassing each one.
- **Related architectural role:** Martin, *Clean Code* (2008), Ch. 8 "Boundaries" recommends wrapping third-party APIs in adapters so changes to the vendor library stay localized; Evans, *Domain-Driven Design* (2003), Ch. 14 describes an **Anti-Corruption Layer** built from facades and adapters to translate between bounded contexts.

## Why it matters

- Keeps **domain code independent of vendor/legacy APIs** (Dependency Inversion Principle in [SOLID](../architecture/solid.md); low [coupling](../architecture/coupling.md)).
- Localizes **impedance mismatches** — different method names, parameter orders, units, error types, pagination models — in one thin translation layer instead of leaking them into every caller.
- Makes external dependencies **replaceable and testable** by programming against the `Target` interface rather than the concrete `Adaptee`.

## Heuristics / actionable rules

1. **Prefer Object Adapter (composition)** over Class Adapter (inheritance) — it works in every language and adapts entire subtypes of `Adaptee` (GoF; [composition over inheritance](../architecture/composition-over-inheritance.md)).
2. **Translate errors and data types at the boundary:** an adapter should convert `Adaptee`-specific exceptions, status codes, and DTOs into `Target` domain types so vendor types never leak to callers (Martin, *Clean Code* Ch. 8).
3. Keep adapters **thin and stateless** (holding only the `Adaptee` reference and any mapping config); business rules belong in the domain, not in the adapter *(author's synthesis)*.
4. Define the `Target` interface **from the client's perspective** (Dependency Inversion / Interface Segregation in [SOLID](../architecture/solid.md)), not by mirroring the `Adaptee`'s API 1:1.
5. **Two-way adapters** (GoF) are rare; only build one when two subsystems genuinely need to view the same object through different interfaces.

## Smells & violations

- Vendor SDK types (`StripeError`, `AwsS3Response`, `AxiosResponse`) appearing in domain function signatures or catch blocks.
- Adapter methods that do heavy business logic, caching, or orchestration beyond translation (blurring into a service or facade).
- A 1:1 "mirror interface" wrapping a library you own and control, when you could just change the class directly.
- Adapter chains (`AdapterA` wrapping `AdapterB` wrapping `AdapterC`) indicating unclear boundary ownership.

## Trade-offs, limits & counter-arguments

- **Extra indirection:** every adapter adds a layer to navigate and maintain; if you control both sides and have no boundary to protect, refactoring the interface directly is simpler (Ousterhout, *A Philosophy of Software Design*, Ch. 4 — see [deep modules](../architecture/deep-modules-and-complexity.md)).
- **Leaky semantics:** GoF notes that the amount of work an adapter does varies from simple name forwarding to bridging very different semantics; when the mismatch is deep (e.g. synchronous vs. event-driven, or missing capabilities), the adapter can become fragile or hide important failure modes.
- **Pluggable adapters** (GoF) add complexity; in languages with first-class functions, passing a small closure/function is cleaner.

## When NOT to use

- You own both the caller and the callee within the same module/bounded context — refactor the interface instead of wrapping it.
- You want to **keep the same interface** and add behavior ([decorator](decorator.md)) or control access ([proxy](proxy.md)).
- You want to **simplify a whole subsystem** of many classes into a higher-level API ([facade](facade.md)).
- The underlying library is a standard language/platform primitive (e.g. wrapping `Map` or `Array` just in case) — speculative generality.

## Example

```ts
// Target interface owned by the domain
interface PaymentGateway {
  charge(amountCents: number, currency: string, token: string): Promise<Receipt>;
}

// Adaptee: third-party SDK with incompatible shape and units
interface LegacyStripeSdk {
  createCharge(params: { amount: string; curr: string; source: string }): Promise<{ id: string; ok: boolean }>;
}

// Bad: domain code calls LegacyStripeSdk directly, formatting dollars and inspecting SDK fields

// Good: Object Adapter translates interface, units, and errors at the boundary
class StripePaymentAdapter implements PaymentGateway {
  constructor(private readonly sdk: LegacyStripeSdk) {}

  async charge(amountCents: number, currency: string, token: string): Promise<Receipt> {
    const res = await this.sdk.createCharge({
      amount: (amountCents / 100).toFixed(2),
      curr: currency.toLowerCase(),
      source: token,
    });
    if (!res.ok) throw new PaymentDeclinedError(res.id);
    return { transactionId: res.id };
  }
}
```

## Language notes

- **PHP:** single inheritance makes Object Adapter the only practical form. Widely used in ecosystem libraries (e.g. Flysystem filesystem adapters, PSR-3 logger adapters, PSR-18 HTTP client adapters).
- **JavaScript/TypeScript:** structural typing means an adapter doesn't need a class — a small object literal or higher-order function returning a `Target`-shaped object is often idiomatic. Beware adapting sync APIs to async (or vice versa) without making the `Promise` boundary explicit.
- **Go:** Go's **implicit interfaces** eliminate many trivial adapters because any type with matching method signatures already satisfies the consumer's interface (*Effective Go*, "Interfaces and types"). When signatures *do* differ, a thin wrapper struct or a **function type adapter** (most famously `http.HandlerFunc` adapting a plain `func(ResponseWriter, *Request)` to `http.Handler`) is the canonical idiom.
- **Python:** duck typing and `typing.Protocol` (PEP 544) reduce boilerplate; for single-method interfaces, a wrapper function or `functools.partial` often suffices instead of an adapter class. For multi-method adaptation, a small composition wrapper class is preferred over `__getattr__` delegation when explicitness and static type checking matter.
- **Rust:** Rust's **orphan rule** forbids implementing a foreign trait for a foreign type directly, making the **newtype pattern** (`struct MyAdapter(ForeignType); impl TargetTrait for MyAdapter { ... }`) the canonical, zero-cost Object Adapter — *The Rust Programming Language*, Ch. 19 "Using the Newtype Pattern to Implement External Traits on External Types". `From`/`Into` and `Deref` (only for smart pointers, not general adaptation) complement this.

## Related topics

- **GoF Structural Wrapper distinctions:**
  - **Adapter** *changes* an existing object's interface to match what the client expects.
  - **[Decorator](decorator.md)** *keeps* the same interface and adds responsibilities dynamically.
  - **[Proxy](proxy.md)** *keeps* the same interface and controls access to the underlying object.
  - **[Facade](facade.md)** defines a *new, simplified* interface over an entire subsystem of objects.
- **Bridge** (GoF): designed up front to let abstraction and implementation vary independently; Adapter is applied retroactively to make existing unrelated classes work together (GoF).
- Principles: [coupling](../architecture/coupling.md), [SOLID (DIP, ISP)](../architecture/solid.md), [composition over inheritance](../architecture/composition-over-inheritance.md), [deep modules](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Wrap third-party SDKs and legacy APIs in an Object Adapter behind a domain-owned `Target` interface rather than importing vendor types into domain logic.
- Translate `Adaptee` exceptions, units, and DTOs into domain types inside the adapter.
- Do not add an adapter between two classes you control in the same module; refactor the interface directly.
- In Rust, use the newtype wrapper pattern to implement a local trait over a foreign type.
- In Go, use implicit interfaces first and a thin struct or function-type adapter (like `http.HandlerFunc`) only when signatures actually differ.

### Review checklist
- Does the `Target` interface reflect the client's needs rather than mirroring the `Adaptee`?
- Do any `Adaptee` types or errors leak through the adapter's public surface?
- Is the adapter using composition (Object Adapter) rather than inheritance?
- Is business logic accidentally creeping into the adapter?
- Could we just change the callee directly because we own both sides?

### Conflicts / tensions
- Boundary isolation (Martin *Clean Code* Ch. 8; DIP in [SOLID](../architecture/solid.md)) vs. avoiding shallow pass-through wrappers ([deep modules](../architecture/deep-modules-and-complexity.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 4, Adapter.
- Martin, R. C. (2008). *Clean Code*. Prentice Hall. Ch. 8 "Boundaries".
- Evans, E. (2003). *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Addison-Wesley. Ch. 14 "Maintaining Model Integrity" (Anticorruption Layer).
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- The Go Authors. *Effective Go*, "Interfaces and types". https://go.dev/doc/effective_go ; `net/http.HandlerFunc`. https://pkg.go.dev/net/http#HandlerFunc
- Klabnik, S., Nichols, C. *The Rust Programming Language*, Ch. 19 "Advanced Traits" (Newtype Pattern). https://doc.rust-lang.org/book/ch19-03-advanced-traits.html
- Levkivskyi, I., Lehtosalo, J., Langa, Ł. (2017). PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
