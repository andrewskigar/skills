# Component Architecture & Architectural Boundaries

Load this reference when structuring packages/modules/crates, separating domain logic from infrastructure, wiring startup configuration, or resolving circular dependencies.

## Acyclic & stable dependency direction
- **Enforce the Acyclic Dependencies Principle (ADP):** Keep the package/module dependency graph a strict DAG. Break cycles by inverting one dependency behind a consumer-owned interface (DIP) or extracting the shared contract into a lower-level module.
- **Depend in the direction of stability (SDP):** High-churn delivery/UI/infrastructure layers depend on stable domain core modules—keep core domain modules free of HTTP frameworks, ORM entities/annotations, and third-party SDK types.
- **Group by Common Closure (CCP):** Place files that change together for the same business reason in the same feature/domain package rather than scattering one feature across technical-layer folders (`controllers/`, `services/`, `repositories/`).

## Ports & Adapters, Bounded Contexts & startup config
- **Isolate external systems behind Ports & Adapters:** Express what the domain needs as small *ports* (interfaces) owned by the domain; implement *adapters* for databases, queues, HTTP clients, and clocks in an outer layer wired at the Composition Root.
- **Guard external models with an Anti-Corruption Layer (ACL):** Translate third-party API payloads or legacy schemas into your own domain types at the boundary so external naming and quirks stay outside internal code.
- **Respect Bounded Context boundaries:** Let separate domains (e.g. Billing vs. Shipping) own distinct models even when entity names overlap (`Customer`, `Order`) instead of forcing one shared mega-model.
- **Parse startup configuration once at the Composition Root:** Validate all required environment variables and config files at startup (failing fast with clear missing/invalid key diagnostics) into a typed config struct, and inject only the narrow config each module needs rather than reading `process.env` / `os.Getenv` / `os.environ` inside domain modules.

## Language boundary enforcement
Import other components solely through their explicit public surface and enforce boundary rules mechanically (compiler visibility, package exports, static boundary linters):
- **Go:** Rely on the compiler's cycle check and place non-public packages under `internal/` so external modules cannot import them.
- **Rust:** Use workspace crates and `pub(crate)` visibility to enforce dependency direction at compile time.
- **TypeScript / JavaScript:** Expose explicit package entry points (`exports` in `package.json`) and import from direct module paths instead of wide re-exporting barrel files (`index.ts`) that introduce circular imports and hide coupling.
- **PHP:** Organize by domain namespace (PSR-4) and enforce layer direction statically (Deptrac / PHPStan) so controllers and ORM entities stay out of domain services.
- **Python:** Define explicit public surfaces (`__all__` / narrow `__init__.py`), keep domain packages independent of web/ORM frameworks, and resolve import cycles structurally rather than with runtime import hacks.
