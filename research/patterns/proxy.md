# Proxy

> Proxy provides a surrogate or placeholder implementing the *same* interface as another object (`RealSubject`) in order to control access to it — for lazy initialization (virtual proxy), remote communication (remote proxy), authorization checks (protection proxy), or lifecycle/caching management (smart reference). While structurally identical to Decorator, Proxy's intent is **access control and subject management** (often creating or shielding the subject itself), whereas Decorator adds composable user-visible responsibilities to an already-supplied component.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 4 "Structural Patterns", Proxy. Also known as *Surrogate*.
- **Intent (GoF):** "Provide a surrogate or placeholder for another object to control access to it."
- **Participants / structure (GoF):**
  - `Subject` — defines the common interface for `RealSubject` and `Proxy` so a `Proxy` can be used anywhere a `RealSubject` is expected.
  - `RealSubject` — defines the real object that the proxy represents.
  - `Proxy` — maintains a reference to `RealSubject` (or knows how to create/locate it), conforms to `Subject`, and controls access to `RealSubject`.
- **Canonical Proxy varieties (GoF, Applicability):**
  1. *Remote Proxy* — local representative for an object in a different address space (RPC/stub).
  2. *Virtual Proxy* — creates expensive objects on demand (lazy loading, e.g. image placeholder or ORM lazy relation).
  3. *Protection Proxy* — controls access to the original object based on caller permissions.
  4. *Smart Reference* — performs additional housekeeping when an object is accessed (reference counting, loading a persistent object on first access, locking before access, copy-on-write).
- **POSA Vol. 1** (Buschmann et al., 1996) expands Proxy's taxonomy to include *Cache Proxy*, *Firewall Proxy*, and *Synchronization Proxy*.

## Why it matters

- Deferring expensive work (**Virtual Proxy**) avoids allocating memory, disk, or network resources until actually needed.
- Enforcing **authorization or rate limits** (**Protection Proxy**) at the object boundary keeps security checks out of domain logic (Single Responsibility Principle in [SOLID](../architecture/solid.md)).
- Hiding **serialization/transport** (**Remote Proxy**) or **concurrency/lifetime** (**Smart Reference**) behind an interface reduces caller [coupling](../architecture/coupling.md).

## Heuristics / actionable rules

1. **Be cautious with "transparent" Remote Proxies:** network calls have latency, partial failure, and timeouts that local calls do not; hiding RPC behind a synchronous local-looking interface can mislead callers (the classic "distributed object" pitfall — Fowler, *PoEAA* Ch. 7 "First Law of Distributed Object Design: Don't distribute your objects" / Martin *Clean Architecture*) *(author's synthesis)*.
2. **Make lazy-loading side effects predictable:** a Virtual Proxy (especially in ORMs) that silently triggers database queries on property access causes N+1 query bugs and unexpected I/O errors outside transactions — prefer explicit async/explicit-fetch boundaries when I/O is involved *(author's synthesis)*.
3. **Preserve the `Subject` contract** (LSP in [SOLID](../architecture/solid.md)): a Protection Proxy may reject unauthorized calls with a documented error, and a Virtual Proxy must produce the same observable result as an eagerly loaded `RealSubject`.
4. **Distinguish Proxy from Decorator:** if you are stacking multiple orthogonal behaviors around a caller-provided object, it is a [Decorator](decorator.md); if one stand-in owns/guards access to the subject (lazy creation, ACL, remote stub), it is a Proxy (GoF).
5. **Avoid magic metaprogramming proxies** (`__getattr__`, JS `Proxy`, dynamic bytecode proxies) when a plain explicit wrapper class or interface suffices — magic proxies hurt readability, static typing, and stack traces *(author's synthesis)*.

## Smells & violations

- **Hidden network/DB I/O** behind innocent-looking getters (e.g. ORM lazy-loading proxies triggering queries inside a view template, causing N+1 queries).
- **Transparent RPC stubs** that pretend remote calls are cheap and infallible, encouraging chatty fine-grained calls across the network (Fowler, *PoEAA* Ch. 7).
- **Dynamic metaprogramming proxy** used where 3 explicit methods on a wrapper class would be clearer and type-safe.
- **Identity/equality bugs:** comparing a proxy to its `RealSubject` fails when `equals` or `===` checks concrete identity.

## Trade-offs, limits & counter-arguments

- **Latency and failure surprises:** Virtual and Remote Proxies can turn a fast, infallible-looking call into a slow or failing I/O call at an unexpected place.
- **Debugging opacity:** dynamic proxies (ORM proxies, JS `Proxy`, PHP `__call` proxies) complicate stack traces, serialization, and `instanceof` checks.
- **Indirection overhead:** a proxy that adds no real access control, laziness, or resource management is a shallow pass-through (Ousterhout, *A Philosophy of Software Design*, Ch. 4 — see [deep modules](../architecture/deep-modules-and-complexity.md)).

## When NOT to use

- You are adding **composable, stackable features** (logging, retries, compression) to an already-constructed object — use [Decorator](decorator.md).
- You need to **change the interface** of the wrapped object — use [Adapter](adapter.md).
- The underlying object is cheap to construct and needs no access control — instantiate it directly.
- Cross-service communication: prefer an explicit **Remote Facade** / DTO client (Fowler, *PoEAA* Ch. 15) over a "transparent" Remote Proxy that hides network boundaries.

## Example

```ts
interface SecretVault {
  readSecret(key: string): Promise<string>;
}

// Protection + Virtual (lazy) Proxy controlling access and deferred initialization
class AuthorizedVaultProxy implements SecretVault {
  private real?: SecretVault;
  constructor(
    private readonly createReal: () => SecretVault,
    private readonly actor: Principal,
  ) {}

  async readSecret(key: string): Promise<string> {
    if (!this.actor.canRead(key)) throw new ForbiddenError(`Denied: ${key}`);
    this.real ??= this.createReal(); // lazy init only after auth succeeds
    return this.real.readSecret(key);
  }
}
```

## Language notes

- **PHP:** explicit wrapper classes implementing an interface are preferred for protection/caching proxies. PHP 8.4 introduced native **Lazy Objects** (`ReflectionClass::newLazyGhost` / `newLazyProxy`) specifically for ORM/DI virtual proxies, replacing fragile `__get`/`__call` magic-method proxies and generated subclasses.
- **JavaScript/TypeScript:** ES6 has a built-in **`Proxy(target, handler)`** metaprogramming object (MDN `Proxy`) that intercepts property reads, writes, and function calls (used by reactivity systems like Vue, Immer, and test mocks). Note that JS `Proxy` is a *dynamic metaprogramming trap*, has measurable performance overhead, and can break private fields (`#x`); for ordinary GoF Proxy (lazy, protection, caching), a plain typed class or closure implementing the `Subject` interface is cleaner and safer.
- **Go:** implement the same small interface on a proxy struct (e.g. `sync.Once` inside a Virtual Proxy for thread-safe lazy initialization). Because Go has no dynamic proxies or method interception, proxies are explicit, static, and easy to read.
- **Python:** explicit wrapper classes conforming to a `Protocol` (PEP 544) are cleanest. Python's `weakref.proxy` is a built-in smart-reference proxy; `__getattr__` delegation can build dynamic proxies but does not intercept special ("dunder") methods like `__len__` or `__iter__` (Python Data Model, Special method lookup).
- **Rust:** **smart pointers** (`Rc<T>`, `Arc<T>`, `RefCell<T>`, `MutexGuard<T>`, `Cow<T>`) implementing `Deref` are GoF **Smart Reference** proxies built into the standard library (*The Rust Programming Language*, Ch. 15 "Smart Pointers"). For Virtual/Protection proxies, use a wrapper struct implementing the `Subject` trait (often with `std::sync::OnceLock` for thread-safe lazy initialization).

## Related topics

- **GoF Structural Wrapper distinctions:**
  - **Proxy** *keeps* the same interface and **controls access** to the subject (often instantiating or guarding it).
  - **[Decorator](decorator.md)** *keeps* the same interface and **adds responsibilities** dynamically to a caller-provided component.
  - **[Adapter](adapter.md)** *changes* the interface of an existing object.
  - **[Facade](facade.md)** creates a *new, simplified* interface over a whole subsystem.
- [facade.md](facade.md) — Fowler's *Remote Facade* (PoEAA Ch. 15) is the coarse-grained antidote to chatty Remote Proxies.
- Principles: [coupling](../architecture/coupling.md), [SOLID (SRP, LSP)](../architecture/solid.md), [deep modules](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Use a Proxy when you need to control access (authorization), defer expensive creation (virtual/lazy), or manage lifecycle/locking (smart reference) behind the same interface.
- Do not hide network or database I/O behind synchronous, local-looking property getters or chatty Remote Proxies; make I/O boundaries explicit.
- Prefer an explicit interface-implementing wrapper over dynamic metaprogramming proxies (JS `Proxy`, Python `__getattr__`, PHP `__call`) unless generic interception is genuinely required.
- Ensure Virtual Proxies are thread-safe when shared across concurrent callers (e.g. `sync.Once` in Go, `OnceLock` in Rust).

### Review checklist
- Is this genuinely controlling access/lifecycle (Proxy) or stacking composable features (Decorator)?
- Could lazy initialization trigger hidden I/O (like N+1 queries) at an unexpected time?
- Does a Remote Proxy hide network latency/failure semantics behind a chatty fine-grained API?
- Does the proxy preserve the `Subject` contract and avoid breaking static typing or equality?
- If using JS `Proxy` or `__getattr__`, would an explicit wrapper class be simpler and safer?

### Conflicts / tensions
- Transparency (hiding laziness or remoteness) vs. explicitness about I/O cost and failure modes (Fowler, *PoEAA* Ch. 7).
- Dynamic metaprogramming proxies (flexibility, less boilerplate) vs. readability, performance, and static type safety.

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 4, Proxy.
- Buschmann, F., Meunier, R., Rohnert, H., Sommerlad, P., Stal, M. (1996). *Pattern-Oriented Software Architecture, Volume 1: A System of Patterns*. Wiley. Ch. 3, Proxy.
- Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Addison-Wesley. Ch. 7 "Distribution Strategies", Ch. 15 "Distribution Patterns" (Remote Facade).
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- MDN Web Docs, `Proxy`. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy
- PHP Manual, "Lazy Objects" (PHP 8.4). https://www.php.net/manual/en/language.oop5.lazy-objects.php
- Python Documentation, "Data Model – Special method lookup". https://docs.python.org/3/reference/datamodel.html#special-lookup
- Klabnik, S., Nichols, C. *The Rust Programming Language*, Ch. 15 "Smart Pointers". https://doc.rust-lang.org/book/ch15-00-smart-pointers.html
