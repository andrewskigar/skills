# Decorator

> Decorator attaches additional responsibilities to an object dynamically by wrapping it in another object that implements the *same* interface and delegates to the wrapped component. It provides a composable alternative to subclassing for orthogonal cross-cutting concerns (logging, caching, retries, compression, stream buffering) without combinatorial class explosion. Crucially, Python's `@decorator` syntax and TypeScript/JS decorators are *language-level metaprogramming syntax*, not the GoF Decorator pattern (though they can sometimes express a functional equivalent).

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 4 "Structural Patterns", Decorator. Also known as *Wrapper*.
- **Intent (GoF):** "Attach additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality."
- **Participants / structure (GoF):**
  - `Component` — defines the interface for objects that can have responsibilities added to them dynamically.
  - `ConcreteComponent` — defines an object to which additional responsibilities can be attached.
  - `Decorator` — maintains a reference to a `Component` object and defines an interface conforming to `Component`.
  - `ConcreteDecorator` — adds responsibilities to the component before and/or after forwarding to the wrapped `Component`.
- **Applicability (GoF, paraphrased):** add responsibilities to individual objects dynamically and transparently without affecting other objects; for responsibilities that can be withdrawn; when extension by subclassing is impractical because a large number of independent extensions would cause an explosion of subclasses (or the class definition is hidden/final).
- **Implementation notes (GoF):** keep `Component` lightweight (focus on interface, not heavy data storage, or decorators pay for unused state); omit the abstract `Decorator` base class when you only need to add one responsibility.

## Why it matters

- Prevents **subclass explosion** when orthogonal features combine (e.g. `Buffered` × `Compressed` × `Encrypted` × `File`/`Socket` streams) — a direct application of [composition over inheritance](../architecture/composition-over-inheritance.md).
- Satisfies the **Open/Closed Principle** and **Single Responsibility Principle** ([SOLID](../architecture/solid.md)): add logging, metrics, retry, or caching without editing the core implementation.
- Allows **runtime composition** (assembly driven by configuration at the composition root) and independent unit testing of each concern.

## Heuristics / actionable rules

1. **Keep the `Component` interface narrow** (Interface Segregation in [SOLID](../architecture/solid.md)): every method on `Component` must be forwarded by every decorator, so wide interfaces make decorators painful to maintain.
2. **Document and test stacking order:** decorator order matters (`Retry(Timeout(Client))` behaves very differently from `Timeout(Retry(Client))`; `Cache(Log(Repo))` vs. `Log(Cache(Repo))`) *(author's synthesis)*.
3. **Preserve Liskov substitutability** ([SOLID](../architecture/solid.md)): callers should not need to know whether they hold a raw component or a decorated one, and must never rely on object identity (`===`) or concrete type checks (`instanceof`) across a decorator boundary (GoF consequence: "A decorator and its component aren't identical").
4. Assemble decorator stacks **once**, at the composition root (or a factory), not scattered across callers.
5. For single-method interfaces (e.g. HTTP handlers, functions), prefer **function wrapping / middleware** over full decorator classes *(author's synthesis)*.

## Smells & violations

- Class hierarchies encoding combinations of orthogonal traits (`LoggingCachingRetryingHttpClient`).
- Decorators that add *new public methods* not on `Component`, forcing clients to downcast or break transparency.
- Deep, undocumented decorator stacks (6+ layers) where control flow and error handling become opaque.
- Decorators that mutate shared state on the wrapped component or depend on a specific `ConcreteComponent` subtype.
- Confusing **Python `@decorator` syntax** (definition-time function/class transformation) with GoF Decorator (runtime object wrapping conforming to a shared interface).

## Trade-offs, limits & counter-arguments

- **Lots of little objects (GoF consequence):** systems heavy on decorators accumulate many small, similar-looking wrapper classes that are hard to trace in stack traces and debuggers.
- **Object identity breaks (GoF consequence):** a decorated object is not pointer/reference-identical to the inner component.
- **Order-sensitivity bugs:** swapping two decorators in the wiring code can silently break semantics (e.g. caching unauthorized responses if `Cache` wraps `Auth` instead of `Auth` wrapping `Cache`).
- **Over-fragmentation:** Ousterhout warns that slicing simple logic into many tiny pass-through layers creates shallow classes that obscure behavior (*A Philosophy of Software Design*, Ch. 4 — see [deep modules](../architecture/deep-modules-and-complexity.md)).

## When NOT to use

- The added behavior is **intrinsic** to the single implementation and never needs to be toggled or combined independently — put it in the class.
- The `Component` interface is wide and unstable (every new method forces edits to every decorator).
- Behavior needs to change **the core algorithm's internals** rather than wrap its boundary: GoF contrasts Decorator ("changing the skin") with [Strategy](strategy.md) ("changing the guts").
- You need to **change the interface** ([adapter](adapter.md)) or **control access/lifecycle** rather than add composable responsibilities ([proxy](proxy.md)).

## Example

```ts
interface HttpClient {
  send(req: Request): Promise<Response>;
}

// Bad: subclass per feature combination -> LoggingRetryingHttpClient, CachingLoggingHttpClient...
class LoggingRetryingFetchClient extends FetchHttpClient { /* mixes concerns */ }

// Good: composable GoF decorators sharing the narrow HttpClient interface
class RetryingClient implements HttpClient {
  constructor(private readonly inner: HttpClient, private readonly maxRetries: number) {}
  async send(req: Request): Promise<Response> {
    let lastErr: unknown;
    for (let i = 0; i <= this.maxRetries; i++) {
      try { return await this.inner.send(req); } catch (e) { lastErr = e; }
    }
    throw lastErr;
  }
}

class LoggingClient implements HttpClient {
  constructor(private readonly inner: HttpClient, private readonly log: Logger) {}
  async send(req: Request): Promise<Response> {
    this.log.info("request", { url: req.url });
    return this.inner.send(req);
  }
}

// Wired once at composition root (order is explicit: logs each retry attempt)
const client: HttpClient = new RetryingClient(new LoggingClient(new FetchHttpClient(), logger), 2);
```

## Language notes

- **PHP:** Object decorators are idiomatic for narrow PSR interfaces (e.g. PSR-18 `ClientInterface`, PSR-3 `LoggerInterface`, PSR-6/16 caches). PSR-15 (`MiddlewareInterface`) is the standard middleware form for HTTP request/response pipelines.
- **JavaScript/TypeScript:** for functions, **higher-order functions** (`withRetry(withLogging(fetchFn))`) replace decorator classes. Note that **TC39 / TypeScript `@decorator` syntax** transforms classes/methods/fields at *definition time* (metaprogramming) and is **not** the GoF Decorator pattern (which wraps instances dynamically at runtime).
- **Go:** wrapping small interfaces (`io.Reader`, `io.Writer`, `http.Handler`, `http.RoundTripper`) is one of Go's signature idioms — e.g. `bufio.NewReader(gzip.NewReader(file))` and `http.Handler` middleware (`func(http.Handler) http.Handler`). Struct embedding can forward unmodified methods, though explicit forwarding avoids accidentally exposing unwanted methods.
- **Python:** **Python `@decorator` syntax (PEP 318 for functions/methods; PEP 3129 for classes) is NOT the GoF Decorator pattern.** `@dec` is syntactic sugar for `f = dec(f)` applied once at definition time, modifying or wrapping a function/class binding rather than dynamically wrapping an object instance conforming to an interface. Python can implement GoF Decorator using wrapper classes (e.g. `io.BufferedReader` wrapping a raw stream) or closures, and uses `functools.wraps` when writing function decorators to preserve metadata.
- **Rust:** generic wrapper structs implementing the same trait are zero-cost static GoF Decorators — the standard library's `std::io::BufReader<R: Read>`, `Iterator` adapters (`Map<I, F>`, `Filter<I, P>`), and `tower::Layer` / `tower::Service` middleware all follow this pattern. Use `Box<dyn Trait>` only when the decorator stack must be chosen dynamically at runtime.

## Related topics

- **GoF Structural Wrapper distinctions:**
  - **Decorator** *keeps* the interface and adds composable responsibilities dynamically.
  - **[Adapter](adapter.md)** *changes* the interface of an existing object.
  - **[Proxy](proxy.md)** *keeps* the interface but controls access to the subject (often creating or guarding the subject itself, whereas Decorator receives its component from the caller — GoF).
  - **[Facade](facade.md)** *simplifies* a multi-class subsystem behind a new interface.
- [strategy.md](strategy.md) — GoF: Decorator changes the skin of an object; Strategy changes its guts.
- [chain-of-responsibility.md](chain-of-responsibility.md) — middleware pipelines often blend Decorator (every layer wraps and calls next) with Chain of Responsibility (a layer may short-circuit without calling next).
- [composite.md](composite.md) — GoF: Decorator can be viewed as a degenerate Composite with only one component.
- Principles: [composition over inheritance](../architecture/composition-over-inheritance.md), [SOLID (OCP, SRP, ISP, LSP)](../architecture/solid.md), [deep modules](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Prefer composable decorators (or higher-order functions/middleware) over subclassing when combining orthogonal cross-cutting concerns (logging, retries, caching, timeouts).
- Keep decorated interfaces narrow; never add new public methods to a decorator that break `Component` transparency.
- Wire decorator stacks in one place (composition root) and explicitly verify stacking order (e.g. auth before cache, timeout vs. retry).
- Do not conflate Python/TypeScript `@decorator` syntax with GoF runtime object Decorator.
- Never rely on reference identity (`===`) or concrete `instanceof` checks on an object that may be decorated.

### Review checklist
- Are the added responsibilities truly orthogonal and independently combinable?
- Is the `Component` interface narrow enough that forwarding is trivial?
- Is the decorator stacking order explicit, documented, and tested for edge cases (e.g. error propagation, caching)?
- Could a single higher-order function replace a boilerplate decorator class?
- Does any caller downcast or check concrete type on a decorated object?

### Conflicts / tensions
- Composable SRP/OCP layers ([SOLID](../architecture/solid.md)) vs. debuggability and avoiding shallow-layer proliferation ([deep modules](../architecture/deep-modules-and-complexity.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 4, Decorator.
- Ousterhout, J. (2018). *A Philosophy of Software Design*. Yaknyam Press. Ch. 4.
- Dangoor, K. (2003). PEP 318 – Decorators for Functions and Methods. https://peps.python.org/pep-0318/
- Peterson, B. (2007). PEP 3129 – Class Decorators. https://peps.python.org/pep-3129/
- PHP-FIG. PSR-15: HTTP Server Request Handlers. https://www.php-fig.org/psr/psr-15/ ; PSR-18: HTTP Client. https://www.php-fig.org/psr/psr-18/
- The Go Authors. Standard library `io` and `net/http` packages. https://pkg.go.dev/io ; https://pkg.go.dev/net/http
- The Rust Standard Library, `std::io::BufReader` and `std::iter::Iterator`. https://doc.rust-lang.org/std/io/struct.BufReader.html
