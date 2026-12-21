# Component Architecture & Architectural Boundaries

Load this reference when structuring packages/modules/crates, separating domain logic from infrastructure, or resolving circular dependencies.

## Acyclic & stable dependency direction
- **Enforce the Acyclic Dependencies Principle (ADP):** Keep the package/module dependency graph a strict DAG. Break cycles by inverting one dependency behind a consumer-owned interface (DIP) or extracting the shared contract into a lower-level module.
- **Depend in the direction of stability (SDP):** High-churn delivery/UI/infrastructure code depends on stable domain core modules—never the reverse. Keep core domain modules free of HTTP frameworks, ORM annotations/entities, and third-party SDK types.
- **Group by Common Closure (CCP):** Place files that change together for the same business reason in the same package/module; avoid splitting a single feature across technical-layer folders (`controllers/`, `services/`, `repositories/`) when feature/domain slicing keeps changes local.

## Ports & Adapters (Hexagonal) & Bounded Contexts
- **Isolate external systems behind Ports & Adapters:** Express what the domain needs as small *ports* (interfaces) owned by the domain; implement *adapters* for databases, queues, HTTP clients, and clocks in an outer layer wired at the Composition Root.
- **Guard external models with an Anti-Corruption Layer (ACL):** Translate third-party API payloads or legacy schemas into your own domain types at the boundary so external naming and quirks never leak into internal code.
- **Respect Bounded Context boundaries:** Let separate domains (e.g., Billing vs. Shipping) own their own models even when entity names overlap (`Customer`, `Order`) rather than forcing a single mega-model.

## Language boundary enforcement
Import other components only through their explicit public surface, never their internal files, and enforce boundary rules mechanically (compiler visibility, package exports, or static boundary linters) rather than by convention alone:
- **Go:** Compiler forbids package import cycles; place non-public packages under `internal/` so external modules cannot import them.
- **Rust:** Use workspace crates and `pub(crate)` visibility to enforce strict dependency direction at compile time.
- **TypeScript / JavaScript:** Expose explicit package entry points (`exports` in `package.json`) and avoid wide barrel files (`index.ts` re-exporting internals) that create circular imports and hide coupling.
- **PHP:** Organize by domain namespace (PSR-4) and enforce layer rules with static tools (Deptrac / PHPStan) rather than letting controllers/ORM entities bleed into domain services.
- **Python:** Define explicit public APIs (`__all__` / narrow `__init__.py`), keep domain packages independent of web/ORM frameworks, and avoid runtime circular-import workarounds.
