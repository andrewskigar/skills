# Chain of Responsibility

> Chain of Responsibility passes a request along a sequence of handlers until one handles it—or, in its dominant modern form, **middleware pipelines**, lets each handler inspect, transform, wrap, or short-circuit the request and response on the way in and on the way out. It decouples the sender from knowing which specific handlers will process the request and lets cross-cutting concerns (auth, logging, rate limiting, retries) be composed dynamically.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), ch. 5 "Behavioral Patterns", *Chain of Responsibility*.
- **Intent (GoF):** "Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. Chain the receiving objects and pass the request along the chain until an object handles it."
- **Participants / structure (GoF):**
  - **Handler**: defines an interface for handling requests and optionally implements the successor link.
  - **ConcreteHandler**: handles requests it is responsible for; otherwise forwards the request to its successor.
  - **Client**: initiates the request to a ConcreteHandler on the chain.
- **Applicability (GoF, paraphrased):**
  - more than one object may handle a request, and the handler isn't known a priori;
  - you want to issue a request to one of several objects without specifying the receiver explicitly;
  - the set of objects that can handle a request should be specified dynamically.
- **Modern form — Middleware pipelines (Intercepting Filter / Russian-doll chain):** Classic GoF chains are usually *one-handler-wins* (GUI event bubbling, approval hierarchies). Modern HTTP servers, RPC frameworks, and command buses use a *bidirectional pipeline* variant where each middleware receives `(request, next)` and can act *before* calling `next(request)`, short-circuit without calling `next` (e.g., 401 Unauthorized, cache hit), or act *after* `next` returns (logging, timing, error mapping). This blends Chain of Responsibility with [Decorator](decorator.md) and Hohpe & Woolf's *Pipes and Filters* (*Enterprise Integration Patterns*, 2003). *(author's synthesis)*

## Why it matters

- **Separates cross-cutting concerns from business logic.** Authentication, tracing, timeouts, validation, and error translation stay out of domain handlers ([cohesion](../architecture/cohesion.md), SRP in [solid](../architecture/solid.md)).
- **Dynamic, declarative composition.** Pipelines can be assembled per route, per command type, or from configuration without modifying existing handlers (OCP in [solid](../architecture/solid.md)).
- **Reduced coupling.** The sender depends only on the handler/pipeline interface, not on concrete downstream handlers ([coupling](../architecture/coupling.md)).

## Heuristics / actionable rules

1. **Always define a terminal / fallback handler.** GoF warn that receipt isn't guaranteed: a request can fall off the end of the chain unhandled. In pipelines, end with a clear 404/default handler or explicit error.
2. **Make ordering explicit and documented.** Middleware order is semantically critical (e.g., recovery/error-handling outermost, then logging, then auth, then rate-limiting, then business handler). Relying on implicit registration order causes subtle security bugs. *(author's synthesis)*
3. **Keep each handler focused on one concern** and stateless across requests so pipelines are safe under concurrency.
4. **Short-circuit deliberately, and never call `next` twice** (unless the middleware is explicitly a retry middleware). Calling `next` accidentally after writing an error response is a classic middleware bug.
5. **Pass request-scoped data via typed context/attributes**, not by mutating global state or stuffing untyped bags indiscriminately.
6. **Keep chains shallow.** Very long chains make debugging, stack traces, and performance hard to reason about ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).

## Smells & violations

- **Ordering-dependent hidden coupling:** middleware B crashes or misbehaves unless middleware A happened to run first and set an untyped key on the request object.
- **God middleware:** a single middleware doing auth, logging, metrics, and request parsing.
- **Silent fall-through:** a request reaches the end of a classic GoF chain and silently does nothing when an error was expected.
- **Business workflow hidden in middleware:** core domain rules (e.g., discount calculation or order state transitions) buried inside HTTP middleware instead of the domain layer.
- **Over-application:** a fixed 2-step sequence that never varies, wrapped in a generic chain framework.

## Trade-offs, limits & counter-arguments

- **Receipt isn't guaranteed** (GoF *Consequences*): if the chain isn't configured properly, requests can go unhandled.
- **Harder debugging and control flow.** Stack traces pass through many generic `next()` frames, and it is not obvious from a single handler which middlewares surround it ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **Order sensitivity.** Swapping two middlewares (e.g., compression vs. caching, or auth vs. CORS) can silently break correctness or security.
- **Per-request overhead.** Deep chains allocate closures/frames on every request.

## When NOT to use

- The receiver is always known and fixed—call it directly.
- The steps are core domain workflow with branching and data dependencies between steps—write an explicit orchestrator function so control flow is readable.
- You want *all* subscribers to be notified independently of a fact rather than processing a single request—use [Observer / Pub-Sub](observer-pub-sub.md).

## Example

```ts
// Bad: cross-cutting concerns entangled inside every endpoint handler
async function getOrder(req: Request): Promise<Response> {
  const start = Date.now();
  const user = authenticate(req);
  if (!user) return { status: 401, body: "unauthorized" };
  try {
    const res = await loadOrder(req, user);
    console.log(req.path, res.status, Date.now() - start);
    return res;
  } catch (err) {
    console.error(err);
    return { status: 500, body: "internal error" };
  }
}

// Good: composable middleware pipeline with explicit order and terminal handler
type Next = (req: Request) => Promise<Response>;
type Middleware = (req: Request, next: Next) => Promise<Response>;

const withLogging: Middleware = async (req, next) => {
  const start = Date.now();
  const res = await next(req);
  console.log(req.path, res.status, Date.now() - start);
  return res;
};

const withAuth: Middleware = async (req, next) => {
  const user = authenticate(req);
  if (!user) return { status: 401, body: "unauthorized" }; // short-circuit
  return next({ ...req, user });
};

function compose(middlewares: Middleware[], terminal: Next): Next {
  return middlewares.reduceRight<Next>((next, mw) => (req) => mw(req, next), terminal);
}

const handler = compose([withLogging, withAuth], loadOrder);
```

## Language notes

- **PHP:** **PSR-15** (`Psr\Http\Server\MiddlewareInterface` and `Psr\Http\Server\RequestHandlerInterface`, https://www.php-fig.org/psr/psr-15/) standardises HTTP middleware pipelines across PHP frameworks: `process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface`. Pair with PSR-7 immutable HTTP messages.
- **JavaScript/TypeScript:** Async middleware functions `(req, next) => Promise<Response>` (Koa-style onion model) or `(req, res, next)` (Express-style) are standard. Prefer returning a `Response` (like Web Fetch API / Koa) over mutating a shared `res` object so double-`next` and post-response errors are easier to prevent.
- **Go:** Standard idiom in `net/http` is `func(http.Handler) http.Handler` wrapping an `http.Handler` (often via `http.HandlerFunc`). Pass request-scoped values and cancellation via `r.Context()` (`context` package docs), using unexported key types to avoid collisions.
- **Python:** WSGI (PEP 3333) and ASGI middleware wrap callables in an onion chain; `functools.reduce` or decorators compose them cleanly.
- **Rust:** Middleware is typically modelled via a generic `Service` trait (as in the Tower ecosystem) or function composition, avoiding dynamic dispatch overhead via static wrapping of nested types; for heterogeneous runtime chains, use `Vec<Box<dyn Middleware>>` or `Arc<dyn ...>`.

## Related topics

- [Decorator](decorator.md): GoF note that Chain of Responsibility and Decorator share a recursive structure; Decorator always delegates to add behaviour, whereas Chain of Responsibility can short-circuit and select a handler.
- [Composite](composite.md): GoF note that Chain of Responsibility is often applied alongside Composite (e.g., a UI component's parent acts as its successor).
- [Command](command.md): command buses routinely run commands through a middleware chain.
- [Observer / Pub-Sub](observer-pub-sub.md): stoppable events (e.g., PSR-14 `StoppableEventInterface`) blur into Chain of Responsibility.
- Principles: [coupling](../architecture/coupling.md), [cohesion](../architecture/cohesion.md), [solid](../architecture/solid.md) (SRP, OCP), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Always terminate a Chain of Responsibility or middleware pipeline with an explicit fallback/terminal handler so requests cannot silently fall through.
- Declare middleware ordering explicitly in one composition site; document any ordering invariants (e.g., error-catching outermost, auth before business handlers).
- Keep each middleware focused on a single cross-cutting concern and stateless across requests.
- Keep core business workflow out of HTTP/transport middleware; put it in application or domain services.
- In PHP HTTP applications, implement PSR-15 `MiddlewareInterface` / `RequestHandlerInterface` rather than inventing a bespoke middleware contract.

### Review checklist
- Is there a guaranteed terminal handler if no earlier handler short-circuits?
- Is middleware execution order explicit and tested for security-sensitive steps (auth, CORS, rate-limiting)?
- Does every middleware call `next` at most once (unless it is explicitly a retry middleware)?
- Are middlewares stateless and free of hidden coupling via untyped request mutations?
- Is the chain actually needed, or would a direct function call be clearer?

### Conflicts / tensions
- Composable cross-cutting pipelines (SRP/OCP) versus explicit, traceable control flow ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley, 1994. Ch. 5 "Chain of Responsibility".
- Hohpe, G., Woolf, B. *Enterprise Integration Patterns*. Addison-Wesley, 2003 ("Pipes and Filters"). https://www.enterpriseintegrationpatterns.com/
- PHP-FIG. PSR-15 HTTP Server Request Handlers. https://www.php-fig.org/psr/psr-15/
- Go. `net/http` (`Handler`, `HandlerFunc`), https://pkg.go.dev/net/http; `context`, https://pkg.go.dev/context
- Python. PEP 3333 "Python Web Server Gateway Interface v1.0.1", https://peps.python.org/pep-3333/
