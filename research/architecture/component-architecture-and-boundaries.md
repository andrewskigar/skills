# Component Architecture & Boundaries

> Component architecture governs how classes, functions, and modules are grouped into deployable or logical units and how dependencies flow across their boundaries. Clear boundaries—enforced via acyclic dependency graphs, dependency inversion toward stable domain cores (Ports & Adapters), and explicit translation layers between Bounded Contexts—keep large codebases independently changeable, testable, and free of cascading rewrites.

## Origin & definitions
- **Component Cohesion Principles (REP, CCP, CRP):** Formulated by Robert C. Martin in *Agile Software Development: Principles, Patterns, and Practices* (2002, Package Principles) and refined in *Clean Architecture* (2017, ch. 13):
  - **Reuse/Release Equivalence Principle (REP):** The granule of reuse is the granule of release; classes and modules grouped into a component should belong to a cohesive, versioned release unit.
  - **Common Closure Principle (CCP):** Gather into components those classes that change for the same reasons and at the same times; separate classes that change at different times and for different reasons (the component-level counterpart of SRP).
  - **Common Reuse Principle (CRP):** Do not force users of a component to depend on things they do not need (the component-level counterpart of ISP).
- **Component Coupling Principles (ADP, SDP, SAP) & Stability Metrics:** Presented in Martin (*Clean Architecture*, 2017, ch. 14):
  - **Acyclic Dependencies Principle (ADP):** Allow no cycles in the component dependency graph. Cycles turn independent components into one entangled deployment/build unit; break cycles using Dependency Inversion (extracting an interface) or extracting shared types into a new component.
  - **Stable Dependencies Principle (SDP):** Depend in the direction of stability. A component's **Instability** metric is defined from its incoming (**Afferent**, $C_a$—classes outside depending on classes inside) and outgoing (**Efferent**, $C_e$—classes inside depending on classes outside) couplings:
    $$I = \frac{C_e}{C_a + C_e} \quad (I \in [0, 1])$$
    where $I = 0$ is maximally stable (many dependents, no outgoing dependencies; hard to change) and $I = 1$ is maximally unstable (easy to change). SDP states that a component's $I$ should be greater than the $I$ of the components it depends on.
  - **Stable Abstractions Principle (SAP):** A component should be as abstract as it is stable—stable components ($I \approx 0$) should consist largely of abstractions/interfaces so they can be extended without modification (OCP), whereas unstable components ($I \approx 1$) hold concrete implementations.
- **Hexagonal Architecture (Ports and Adapters):** Introduced by Alistair Cockburn in 2005 (`https://alistair.cockburn.us/hexagonal-architecture/`). Its intent is to allow an application core to be equally driven by users, automated tests, or batch scripts, and developed in isolation from databases, UIs, and external devices:
  - **Ports:** Technology-agnostic interfaces defined by the application core—*driving (primary)* ports expose use cases to callers, while *driven (secondary)* ports specify what the core needs from external infrastructure (persistence, messaging, clocks).
  - **Adapters:** Concrete translations at the outside edge (HTTP controllers, CLI commands, SQL repositories, message consumers, or in-memory test fakes) that adapt external protocols to and from ports.
- **Bounded Context & Anti-Corruption Layer (ACL):** Defined by Eric Evans in *Domain-Driven Design* (2003, ch. 14):
  - **Bounded Context:** An explicit boundary within which a specific domain model and Ubiquitous Language apply consistently. The same word (e.g., `Account`, `Order`, `Customer`) may legitimately mean different things in Billing vs. Shipping.
  - **Anti-Corruption Layer (ACL):** An isolating translation layer (facades, adapters, translators) placed between your Bounded Context and a legacy or external model so foreign concepts, naming, and schema quirks do not leak into and corrupt your domain core.

## Why it matters
- **Prevents "morning-after syndrome" and cascading rebuilds:** Acyclic, well-bounded components let teams build, test, and evolve one subsystem without every unrelated change breaking the whole repo (Martin 2017, ch. 14).
- **Decouples business policy from delivery and storage mechanisms:** With Ports & Adapters, swapping an ORM, upgrading a web framework, or replacing a third-party payment provider affects only the adapter at the edge—not domain rules (Cockburn 2005; Martin 2017).
- **Eliminates model bloat across subdomains:** Explicit Bounded Contexts prevent a single "god `User`" or "god `Order`" entity from accumulating conflicting invariants from Billing, Fulfillment, and Analytics (Evans 2003, ch. 14).
- **Makes architecture verifiable:** Clear component boundaries and dependency rules can be checked mechanically in CI (compiler visibility, lint rules, static architecture analyzers) instead of relying on tribal knowledge *(author's synthesis)*.

## Heuristics / actionable rules
- **Keep the component dependency graph strictly acyclic (ADP):** When component A needs B and B needs A, invert one dependency by defining an interface in the consumer (or policy) component, or extract the genuinely shared concept into a third lower-level component (Martin 2017, ch. 14).
- **Point dependencies inward toward domain policy (Dependency Rule):** Domain logic should not import HTTP frameworks, ORM entities, or third-party SDK types; define Ports in the application/domain layer and implement Adapters outside it (Cockburn 2005; Martin 2017).
- **Expose a narrow public API per component and hide internals:** Treat internal directories/modules as private implementation details; callers should import only from the component's documented entry point or public types *(author's synthesis)*.
- **Isolate external systems behind an Anti-Corruption Layer:** Translate third-party webhook payloads, legacy DB schemas, and partner APIs into your own domain types at the boundary rather than passing vendor DTOs through your core (Evans 2003, ch. 14).
- **Group by change cohesion (CCP) over technical layer when scaling:** Prefer feature/domain-oriented slices (vertical modules/contexts) with explicit boundaries over giant horizontal `controllers/`, `services/`, `models/` folders that force every feature change to touch every package *(author's synthesis)*.
- **Enforce boundaries automatically:** Use language visibility modifiers (`internal/`, `pub(crate)`) or static architecture checks (Deptrac, ESLint boundary plugins) in CI so boundary erosion fails fast.

## Smells & violations
- **Cyclic package/module dependencies:** `orders` imports `billing` while `billing` imports `orders`, causing fragile initialization order, entangled tests, and inability to extract or reason about either module independently (ADP violation).
- **Domain leakage / Framework-coupled core:** Business rules directly importing ORM active-record base classes, HTTP request objects, or vendor SDK exceptions—making unit tests require a web server or database.
- **Shared-database or shared-model entanglement:** Multiple Bounded Contexts directly reading/writing each other's internal tables or mutating one shared `User` entity with conflicting invariants (Evans 2003).
- **Boundary bypass ("reaching into internals"):** Callers importing deep internal paths (`../billing/internal/taxHelper`) instead of the component's public entry point, coupling themselves to private refactors.
- **Unnecessary "Zone of Uselessness" or "Zone of Pain":** Abstract components that nobody depends on (speculative interfaces) or rigid, concrete components that everything depends on directly (Martin 2017, ch. 14).
- **Barrel-file mega-re-exports:** Re-exporting every internal symbol from a root `index.ts` or `__init__.py`, which erases privacy, widens coupling, and frequently introduces circular import cycles *(author's synthesis)*.

## Trade-offs, limits & counter-arguments
- **Cohesion tension triangle (REP vs. CCP vs. CRP):** Martin (2017, ch. 13) explicitly notes that the three cohesion principles pull against each other: optimizing for CCP (everything changing together in one component) conflicts with CRP (avoiding unneeded dependencies for consumers). Early in a project, favor CCP for development velocity; split for REP/CRP only when reuse and release cadence demand it.
- **Over-hexagonalizing simple CRUD:** Introducing ports, adapters, DTOs, and mappers for a thin CRUD endpoint with no meaningful domain logic creates boilerplate ("pass-through layers") without real decoupling. Apply Ports & Adapters where domain complexity, multiple delivery channels, or volatile external dependencies justify the boundary *(author's synthesis)*.
- **Physical distribution vs. logical modularity:** Bounded Contexts and components do *not* require microservices. A well-structured **modular monolith** with enforced in-process boundaries achieves strong modularity without network latency, distributed transactions, or operational overhead *(author's synthesis)*.

## Example
```go
// Domain / application core defines the driven Port (no SQL or HTTP imports).
package billing

type Invoice struct {
    ID       string
    TotalUSD int64
}

// Port owned by the billing component (high stability, abstract).
type PaymentGateway interface {
    Charge(invoiceID string, amountUSD int64) (receiptID string, err error)
}

type Service struct {
    gateway PaymentGateway
}

func (s *Service) Collect(inv Invoice) (string, error) {
    return s.gateway.Charge(inv.ID, inv.TotalUSD)
}
```
```go
// Infrastructure Adapter in a separate package depends inward on billing.
package stripeadapter

import "example.com/app/internal/billing"

type Client struct{ /* Stripe SDK client */ }

// Anti-Corruption Layer translates Stripe types/errors into billing's port.
func (c *Client) Charge(invoiceID string, amountUSD int64) (string, error) {
    // Call Stripe API, translate response & vendor errors to domain contract.
    return "rcpt_123", nil
}

var _ billing.PaymentGateway = (*Client)(nil) // compile-time port conformance
```

## Language notes
- **PHP:** Composer packages (`composer.json`) define release/reuse boundaries (REP), while PSR-4 namespaces organize logical components. Because PHP lacks package-private visibility, enforce architectural boundaries statically with **Deptrac** (declaring allowed layer/module dependencies) and PHPStan/Psalm `@internal` annotations.
- **JavaScript / TypeScript:** Monorepo workspace packages (`package.json` `"exports"` map) enforce strict public entry points and block deep internal imports. Watch out for **barrel files** (`index.ts` re-exporting everything), which easily trigger circular dependencies and break tree-shaking; enforce module boundaries with ESLint rules (e.g., `eslint-plugin-boundaries`, `no-restricted-imports`, or Nx/Turborepo boundary lints).
- **Go:** The Go compiler **forbids circular package imports** outright, enforcing ADP by construction. Use the compiler-enforced **`internal/` directory** convention (`https://go.dev/doc/go1.4#internalpackages`) so packages under `foo/internal/...` can only be imported by code rooted at `foo/`, giving hard module encapsulation without extra tooling.
- **Python:** Define a package's public surface explicitly via `__all__` and curated re-exports in `__init__.py`, and signal private modules with leading underscores (`_internal.py`). Avoid circular imports by extracting shared interfaces (`typing.Protocol`) into a lower-level module rather than deferring imports inside functions as a band-aid; tools like `import-linter` can enforce architectural contracts in CI.
- **Rust:** Cargo workspace crates provide compile-time acyclic dependency graphs (ADP) and fast incremental boundaries. Within a crate, fine-grained visibility modifiers—`pub`, `pub(crate)`, `pub(super)`, and `pub(in path)` (*The Rust Programming Language*, ch. 7)—enforce exact module boundaries at compile time.

## Related topics
- [coupling.md](./coupling.md), [cohesion.md](./cohesion.md), [solid.md](./solid.md), [deep-modules-and-complexity.md](./deep-modules-and-complexity.md), [type-driven-design-and-boundary-parsing.md](./type-driven-design-and-boundary-parsing.md), [principle-conflicts.md](./principle-conflicts.md)
- [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md), [../foundations/testing-and-testability.md](../foundations/testing-and-testability.md)
- [../patterns/adapter.md](../patterns/adapter.md), [../patterns/facade.md](../patterns/facade.md), [../patterns/dependency-injection.md](../patterns/dependency-injection.md), [../patterns/repository.md](../patterns/repository.md)

## Skill seeds
### Candidate rules
- Keep component and package dependency graphs strictly acyclic (ADP); break cycles via dependency inversion or extracting shared abstractions.
- Point dependencies inward toward domain logic: define Ports in the core and keep framework, database, and vendor SDK code in Adapters at the edge.
- Isolate external APIs and legacy schemas behind an Anti-Corruption Layer so foreign models do not leak into the domain core.
- Restrict cross-module imports to each component's explicit public surface (`exports`, `internal/`, `pub(crate)`, curated `__init__.py`), never deep internal files.
- Enforce architectural boundary rules mechanically (compiler visibility, package exports, or static boundary linters) rather than convention alone.

### Review checklist
- Does this change introduce a circular dependency between packages, modules, or Bounded Contexts?
- Is domain/business logic importing HTTP frameworks, ORM entities, or third-party SDK types directly instead of depending on a Port?
- Does any caller bypass a module's public entry point to import private/internal helpers?
- Are third-party payloads or legacy schemas translated at the boundary (ACL) before entering core logic?

### Conflicts / tensions
- **CCP vs. CRP (Cohesion Triangle):** Grouping everything that changes together (CCP) increases component size and can force consumers to depend on unneeded code (CRP); balance based on team and release boundaries ([principle-conflicts.md](./principle-conflicts.md)).
- **Clean Boundaries vs. YAGNI/KISS:** Full Ports & Adapters indirection is overkill for trivial CRUD modules with no volatile dependencies or domain rules.

## References
- Cockburn, A. "Hexagonal Architecture" (Ports and Adapters). alistair.cockburn.us, 2005. https://alistair.cockburn.us/hexagonal-architecture/
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software.* Addison-Wesley, 2003 (ch. 14 "Maintaining Model Integrity": Bounded Context, Anti-Corruption Layer).
- Go Documentation. "Go 1.4 Release Notes: Internal packages." https://go.dev/doc/go1.4#internalpackages
- Klabnik, S., Nichols, C. *The Rust Programming Language*, ch. 7 "Managing Growing Projects with Packages, Crates, and Modules." https://doc.rust-lang.org/book/ch07-00-managing-growing-projects-with-packages-crates-and-modules.html
- Martin, R. C. *Agile Software Development: Principles, Patterns, and Practices.* Prentice Hall, 2002 (ch. 20 "Principles of Package Design").
- Martin, R. C. *Clean Architecture: A Craftsman's Guide to Software Structure and Design.* Prentice Hall, 2017 (ch. 13 "Component Cohesion", ch. 14 "Component Coupling", ch. 17 "Boundaries").
- Node.js Documentation. "Packages: Package entry points (`exports`)." https://nodejs.org/api/packages.html#package-entry-points
