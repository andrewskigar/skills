# Design Patterns — Selection & Restraint Guide

Start with the **simplest language primitive** (plain function, closure, struct/module, discriminated union/`enum`). Introduce a named pattern only when its real structural forces exist—never for a single implementation "just in case."

## Creational

| Pattern | Use when | Simplest primitive first | Skip when |
| --- | --- | --- | --- |
| **Factory Method** | Creation logic is non-trivial, subclasses/providers vary what gets constructed, or a constructor needs a descriptive name / fallible return. | Named factory function (`createX` / `newX`). | Plain constructor with clear arguments suffices. |
| **Abstract Factory** | You must swap an entire *family* of mutually consistent products together (e.g. storage + transaction + lock adapters). | A small struct/object of factory functions. | Only one product varies, or there is only one family. |
| **Builder** | *GoF*: same build steps produce different representations. *Fluent (Bloch)*: 4+ optional parameters or staged invariant validation. | Named arguments, options object/struct, or default params. | Fewer than ~4 parameters with clear defaults. |

## Structural

| Pattern | Use when | Simplest primitive first | Skip when |
| --- | --- | --- | --- |
| **Adapter** | Bridging an incompatible third-party/legacy API into a consumer-owned interface (Anti-Corruption Layer). | Thin translation function or wrapper struct. | You own both sides and can align the interface directly. |
| **Decorator** | Dynamically stacking independent cross-cutting behaviors (logging, retry, caching, metrics) around the same interface. | Higher-order function or middleware wrapper. | Only one fixed combination exists, or order-sensitive coupling makes stacks opaque. |
| **Facade** | Hiding a noisy multi-object subsystem behind one *deep*, task-oriented entry point. | Cohesive module exporting a few high-level functions. | It just mirrors every subsystem method 1:1 (shallow pass-through). |
| **Composite** | Recursive tree structures where callers treat leaves and containers uniformly. | Discriminated union / algebraic `enum` + recursive function (when the node set is closed). | Structure is flat or leaf/container operations diverge sharply (forcing unsupported-op throws). |
| **Proxy** | Controlling access, lazy initialization, caching, or remote boundary behind an identical interface. | Explicit wrapper with honest latency/failure types. | Masking remote network calls as if they were cheap local calls. |

## Behavioral

| Pattern | Use when | Simplest primitive first | Skip when |
| --- | --- | --- | --- |
| **Strategy** | Multiple interchangeable algorithms selected at runtime or injected per tenant/config. | First-class function / closure or small 1-method interface. | Only 1 algorithm exists, or a small 2-branch `if`/`match` is clearer. |
| **Observer / Pub-Sub** | *Observer*: in-process decoupling of state changes from N listeners. *Pub-Sub*: cross-service async messaging via a broker. | Direct callback or explicit function call when 1–2 known consumers exist. | Synchronous control flow is clearer; avoid hidden event chains that obscure causality or leak listeners. |
| **Command** | Requests need queuing, scheduling, undo/redo, audit logging, or deferred execution. | Closure or plain serializable message struct + handler function. | Immediate direct method call suffices. |
| **Template Method** | A fixed invariant algorithm skeleton has 1–2 well-defined extension hooks. | Higher-order function accepting step callbacks, or Strategy composition. | Subclassing would create fragile base class coupling; prefer composition over inheritance. |
| **State** | An object has 3+ lifecycle states with state-specific transitions and behavior that otherwise sprawls across conditionals. | Discriminated union / `enum` with exhaustive `match` (or Rust typestate for compile-time transitions). | Only 2 states or simple boolean guards. |
| **Chain of Responsibility** | Ordered, composable request processing (HTTP middleware, validation/auth pipelines) where handlers may short-circuit or delegate. | Sequential array of middleware functions (`(req, next) => res`). | Only one fixed handler exists or routing is a direct map lookup. |

## Domain & Enterprise

| Pattern | Use when | Simplest primitive first | Skip when |
| --- | --- | --- | --- |
| **Value Object** | A domain concept is defined by its attributes, carries invariants, and needs value equality (Money, Email, DateRange). | Immutable struct / `readonly` class / frozen dataclass / newtype. | Plain local primitive with no invariant or cross-boundary ambiguity. |
| **Null Object / Special Case** | Many callers branch identically on a missing/special domain role (e.g. `GuestUser`, `NullLogger`) and safe default behavior exists. | Language `Option<T>` / strict nullable types (`T | null`). | Absence is an error that must fail fast rather than silently succeed. |
| **Repository** | Domain logic needs collection-like persistence for an Aggregate Root without coupling to SQL/ORM details. | Direct query module / data-access functions in simple CRUD apps. | Building a generic `IRepository<T>` that leaks `IQueryable`/ORM abstractions or wraps a simple CRUD table with zero domain logic. |
| **Unit of Work** | Multiple repository operations must commit or roll back atomically in one business transaction. | Callback-scoped transaction helper (`withTx(ctx, fn)` / context manager). | Single-statement writes where auto-commit suffices. |
| **Specification** | Complex domain predicates are reused across validation, querying, and composition (`and`/`or`/`not`). | Pure predicate function (`(item) => boolean`). | Rule is used once, or in-memory predicates must be translated to complex SQL without a query-AST bridge. |
| **Dependency Injection** | Wiring collaborators explicitly through constructors/parameters at a single Composition Root for testability and boundary isolation. | Pure DI (manual wiring in `main`/bootstrap). | Using a DI container as a global Service Locator inside domain classes, or injecting trivial pure helpers/value objects. |

## Confusable pairs
- **Adapter vs. Decorator vs. Proxy**: Adapter *changes* the interface; Decorator *keeps* the interface and adds composable behavior; Proxy *keeps* the interface and controls access/lifecycle.
- **Strategy vs. State**: Same structure, different intent—Strategy swaps independent algorithms chosen by the caller; State models lifecycle transitions driven by the object itself.
- **Strategy vs. Template Method**: Prefer Strategy (composition / function parameter) by default; use Template Method only when a base class must enforce an invariant skeleton.
- **Value Object vs. DTO**: Value Objects enforce domain invariants and behavior; DTOs are dumb serialization bags at I/O edges.
