# Dependency Injection

> Dependency Injection (DI) means passing a component's collaborators into it from the outside instead of having the component construct or globally look them up itself. Coined by Martin Fowler (2004) as a specific form of Inversion of Control, DI decouples *object use* from *object construction*, makes dependencies explicit in signatures, and enables testing with fakes at I/O boundaries. DI is a design technique, **not** a framework—wiring dependencies manually at a single **Composition Root** ("Pure DI") is often simpler and clearer than adding a reflection-based DI container.

## Origin & definitions

- **Sources:**
  - Martin Fowler, "Inversion of Control Containers and the Dependency Injection pattern" (January 2004), https://martinfowler.com/articles/injection.html.
  - Martin Fowler, "InversionOfControl" (bliki, 2005), https://martinfowler.com/bliki/InversionOfControl.html.
  - Mark Seemann & Steven van Deursen, *Dependency Injection Principles, Practices, and Patterns* (Manning, 2019; 1st ed. by Seemann, 2011) — canonical reference for **Composition Root**, **Pure DI**, and DI anti-patterns.
- **Intent (Fowler 2004, paraphrased):** Separate the *configuration/wiring* of a component's dependencies from its *use* by having an external assembler supply the collaborators, rather than letting the component instantiate or locate them directly.
- **Participants / structure (Fowler 2004; Seemann & van Deursen 2019):**
  - **Client / Consumer**: declares the abstractions (interfaces, protocols, function types) it requires.
  - **Service / Dependency**: a concrete implementation of a required abstraction.
  - **Abstraction / Interface**: the contract decoupling Client from Service (DIP in [solid](../architecture/solid.md)).
  - **Assembler / Composition Root** (Seemann & van Deursen 2019): the single place—as close to the application's entry point as possible—where the object graph is wired together (either manually via Pure DI or via a DI Container).
- **Three injection forms (Fowler 2004):**
  1. **Constructor Injection:** dependencies are passed through the constructor (or factory function). Preferred default: guarantees a fully initialised object, makes required dependencies obvious, and allows immutable (`readonly`/`final`) fields.
  2. **Setter (Property) Injection:** dependencies are set via writable properties/setters after construction. Useful only for genuinely optional dependencies with sensible defaults (e.g., a logger defaulting to a [Null Object](null-object.md)); risks leaving objects half-initialised.
  3. **Interface Injection:** the dependency provides an injector interface (`injectFoo(Foo)`) that the client implements so a container can push the dependency. Rare in modern code because it couples client code to the injection mechanism (Fowler 2004 notes it is more invasive).
- **Applicability (Fowler 2004; Seemann & van Deursen 2019, paraphrased):**
  - components depend on volatile/external collaborators (databases, clocks, HTTP clients, file systems, randomness, pluggable [Strategies](strategy.md)) that must be swapped between production, environments, or tests;
  - you want to enforce Dependency Inversion ([solid](../architecture/solid.md)) across architectural boundaries.

### Dependency Injection vs. Service Locator

Fowler (2004) compares DI directly with **Service Locator** (an object that clients call to fetch dependencies, e.g., `locator.get(Mailer)`):

| Aspect | Dependency Injection | Service Locator |
|---|---|---|
| Dependency visibility | Explicit in constructor/function signature | Hidden inside method bodies |
| Coupling to infrastructure | Client knows nothing about the assembler/container | Client depends on the Locator API |
| Testability | Pass fakes directly into constructor | Must configure/reset global or passed locator |
| Failure mode | Missing dependency caught at compile time or startup | Often fails at runtime when a code path executes |

Fowler (2004) treats Service Locator as a valid alternative with trade-offs (simpler in some legacy/plugin cases, harder to see dependencies in libraries). Seemann & van Deursen (2019) go further and classify Service Locator as an **anti-pattern** because it hides class dependencies and couples application code to the locator. **Rule of thumb:** use DI everywhere inside application code; restrict any container/locator lookup strictly to the Composition Root.

## Why it matters

- **Explicit dependencies.** Reading a constructor or function signature immediately tells you everything a component talks to—no hidden globals or singletons.
- **Testability without monkey-patching.** Passing an in-memory [Repository](repository.md), fake clock, or stub HTTP client into a constructor lets tests run fast, deterministically, and in parallel.
- **Loose coupling and substitutability.** High-level policy depends on narrow abstractions, not concrete infrastructure ([coupling](../architecture/coupling.md), DIP in [solid](../architecture/solid.md)).
- **Centralised lifecycle management.** The Composition Root controls whether a dependency is a singleton (connection pool), scoped per request ([Unit of Work](unit-of-work.md)), or transient.

## Heuristics / actionable rules

1. **Default to Constructor Injection** (or parameter injection for functions). It ensures objects are valid upon creation and lets dependencies be `readonly` (Fowler 2004; Seemann & van Deursen 2019).
2. **Keep wiring in a single Composition Root** at the application entry point (Seemann & van Deursen 2019). Never pass the DI container itself into domain or application services—doing so turns the container into a Service Locator.
3. **Prefer Pure DI (manual wiring) until container complexity pays for itself.** Small-to-medium apps are clearer, type-checked, and easier to debug when `main()` wires objects directly with `new` / constructor functions (Seemann & van Deursen 2019).
4. **Only inject *volatile* dependencies** (I/O, time, randomness, external services, pluggable policies). Don't inject *stable* value objects, pure helper functions, or standard-library data structures (`Date` parsing, `Map`, math)—just use them directly (Seemann & van Deursen 2019).
5. **Watch constructor parameter count ("Constructor Over-injection").** If a constructor takes 6+ dependencies, it is usually a sign the class violates SRP ([solid](../architecture/solid.md)) and should be split or given a coarser [Facade](facade.md) (Seemann & van Deursen 2019).
6. **Guard against captive dependencies.** Never inject a short-lived (request-scoped) dependency like a [Unit of Work](unit-of-work.md) into a long-lived singleton service—it will leak across requests. (Seemann & van Deursen 2019).

## Smells & violations

- **Control Freak:** a service instantiates its own volatile dependencies (`new PostgresOrderRepo()`, `new SmtpMailer()`) inside its constructor or methods (Seemann & van Deursen 2019).
- **Service Locator in disguise:** passing `ContainerInterface $container` into a controller or domain service and calling `$container->get(...)` inside it.
- **Constructor Over-injection:** a class with 8–12 injected services—a symptom of low [cohesion](../architecture/cohesion.md), not a reason to switch to Service Locator.
- **Captive Dependency:** a singleton holding a reference to a request-scoped DB session or user context.
- **Interface-per-class boilerplate:** wrapping every pure internal class in an `IFoo` interface solely "for DI" when there is no I/O boundary or real variation (shallow abstraction; Ousterhout [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **Ambient Context / hidden globals:** reading `Date.now()`, `process.env`, or a global `db` singleton deep inside domain logic instead of passing values or a small interface.

## Trade-offs, limits & counter-arguments

- **Wiring boilerplate.** Passing dependencies explicitly through layers takes more typing than calling globals—though Pure DI in a Composition Root keeps that wiring in one place and fully type-checked.
- **Container magic hides the object graph.** Heavy reflection/annotation DI containers can make it hard to trace what is instantiated, turn wiring errors into runtime startup crashes, and slow down boot time. *(author's synthesis; echoes Seemann & van Deursen's case for Pure DI)*
- **Over-abstraction.** Injecting an interface for every internal helper creates shallow modules and indirection without hiding complexity ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).

## When NOT to use

- **Stable, deterministic dependencies** (pure functions, value objects, standard-library utilities)—call or construct them directly.
- **Small scripts or throwaway prototypes** where tests and runtime substitution aren't needed.
- **Adding a DI container framework** when manual wiring in `main` / bootstrap is already concise and compile-time checked.

## Example

```ts
// Bad: Control Freak + Service Locator + ambient clock (hidden deps, untestable)
class BillingService {
  charge(orderId: string) {
    const repo = ServiceLocator.get<OrderRepo>("OrderRepo");
    const gateway = new StripeGateway(process.env.STRIPE_KEY!);
    const order = repo.findById(orderId);
    gateway.charge(order.total, new Date());
  }
}

// Good: Constructor Injection + Pure DI at the Composition Root
interface Clock { now(): Date; }
interface PaymentGateway { charge(amount: Money, at: Date): Promise<void>; }

class BillingService {
  constructor(
    private readonly orders: OrderRepo,
    private readonly gateway: PaymentGateway,
    private readonly clock: Clock,
  ) {}

  async charge(orderId: OrderId): Promise<void> {
    const order = await this.orders.findById(orderId);
    await this.gateway.charge(order.total, this.clock.now());
  }
}

// Composition Root (e.g., main.ts): the only place that wires concrete implementations
const billing = new BillingService(
  new PostgresOrderRepo(dbPool),
  new StripeGateway(config.stripeKey),
  { now: () => new Date() },
);
```

## Language notes

- **PHP:** **PSR-11** (`Psr\Container\ContainerInterface`, https://www.php-fig.org/psr/psr-11/) standardises container lookup (`get()`, `has()`). PHP-FIG's own PSR-11 meta-document recommends **not** injecting `ContainerInterface` into application services (avoid Service Locator); use constructor promotion (`public function __construct(private readonly OrderRepo $orders)`) and let the container wire objects at the Composition Root (Symfony DI, PHP-DI, Laravel container).
- **JavaScript/TypeScript:** Pure DI via factory functions or class constructors is idiomatic and avoids decorator/reflection overhead. Structural typing means consumers declare narrow `interface` or function-type dependencies without any shared base class.
- **Go:** Pure DI in `main()` is the overwhelming Go idiom: pass concrete dependencies into `NewXxx(repo, clock)` constructors accepting small, consumer-defined interfaces (Effective Go, "Interfaces and other types"). Reflection-based containers are generally discouraged; when graphs grow large, compile-time wiring or code-gen tools (e.g., Wire) preserve static safety.
- **Python:** Pass dependencies to `__init__` or function arguments, typed with `typing.Protocol` (PEP 544) or `Callable`. Avoid monkey-patching (`unittest.mock.patch`) internals when simple constructor/parameter injection makes tests cleaner and less brittle.
- **Rust:** Prefer static DI via generic type parameters (`struct BillingService<R: OrderRepo, G: PaymentGateway>`) for zero-cost dispatch, or dynamic DI via `Arc<dyn OrderRepo>` / `Box<dyn ...>` when runtime polymorphism or simpler type signatures matter (Rust Book, "Trait Objects"). Pure DI in `main()` is standard.

## Related topics

- [Strategy](strategy.md): strategies are typically supplied via Dependency Injection.
- [Factory Method](factory-method.md) & [Abstract Factory](abstract-factory.md): factories create runtime/per-request instances when a service needs to construct objects dynamically without knowing concrete types.
- [Null Object](null-object.md): sensible default for optional injected dependencies (e.g., `NullLogger`).
- [Repository](repository.md) & [Unit of Work](unit-of-work.md): primary I/O boundaries injected into application services.
- Principles: [solid](../architecture/solid.md) (DIP, SRP), [coupling](../architecture/coupling.md), [cohesion](../architecture/cohesion.md), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Inject volatile dependencies (I/O, repositories, HTTP clients, clocks, randomness) through constructors or function parameters; do not instantiate them inside business logic.
- Wire concrete implementations in a single Composition Root near the application entry point; never pass a DI container or Service Locator into domain or application services.
- Default to Pure DI (manual wiring) over reflection-based DI containers unless the object graph genuinely requires container automation.
- Do not create interfaces or inject stable value types and pure helper functions.
- If a constructor requires more than ~5 dependencies, refactor the class into smaller cohesive units rather than hiding dependencies behind a Service Locator.
- Never inject a request-scoped dependency (e.g., Unit of Work) into a singleton service.

### Review checklist
- Are all volatile dependencies explicit in constructors or function parameters?
- Is container usage (including PSR-11 `ContainerInterface`) confined strictly to the Composition Root?
- Are dependencies typed to narrow, consumer-owned abstractions rather than concrete infrastructure classes?
- Are there any captive dependencies (short-lived objects captured by singletons)?
- Are tests able to supply fakes via constructors without monkey-patching globals or internals?

### Conflicts / tensions
- Explicit DI (testability, DIP) versus wiring boilerplate and shallow single-implementation interfaces ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- Pure DI (compile-time safety, clarity) versus DI containers (less manual wiring in very large apps, but more magic).

## References

- Fowler, M. "Inversion of Control Containers and the Dependency Injection pattern." January 2004. https://martinfowler.com/articles/injection.html
- Fowler, M. "InversionOfControl." bliki, 2005. https://martinfowler.com/bliki/InversionOfControl.html
- Seemann, M., van Deursen, S. *Dependency Injection Principles, Practices, and Patterns*. Manning, 2019 (1st ed. by M. Seemann, *Dependency Injection in .NET*, 2011).
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices*. Prentice Hall, 2002 (Dependency Inversion Principle).
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- PHP-FIG. PSR-11 Container Interface. https://www.php-fig.org/psr/psr-11/
- Go: *Effective Go*, "Interfaces and other types", https://go.dev/doc/effective_go#interfaces
- Python: PEP 544 "Protocols", https://peps.python.org/pep-0544/
- Rust: *The Rust Programming Language*, "Using Trait Objects That Allow for Values of Different Types", https://doc.rust-lang.org/book/
