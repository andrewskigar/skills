# JavaScript / TypeScript / React Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing JavaScript, TypeScript, or React.

## TypeScript & JavaScript fundamentals
- **Prefer functions and modules over static-method classes.** Export cohesive pure functions from domain-named modules (`pricing.ts`, `dateRange.ts`); avoid `utils.ts` grab bags.
- **Use first-class functions/closures** for Strategy, Command, and lightweight Decorators instead of single-method classes.
- **Model closed variants with discriminated unions + exhaustive `never` checks** (`type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; error: Error }`) instead of class hierarchies or untyped string bags.
- **Leverage structural interfaces at consumer boundaries.** Define narrow `interface` / `type` contracts where they are consumed; avoid speculative 1:1 `IFoo`/`FooImpl` pairs.
- **Default to immutability across boundaries:** use `readonly` properties, `ReadonlyArray<T>` / `ReadonlyMap<K, V>`, `as const`, and non-mutating transforms (`.map`, `.filter`, `toSorted`). Because JS has no value equality (`{ a: 1 } === { a: 1 }` is `false`), add explicit `.equals()` on Value Objects or use TS **branded types** (`type UserId = string & { readonly __brand: 'UserId' }`) for lightweight domain primitives.
- **Avoid module-level mutable `let` singletons** (ES modules are singletons—mutable top-level state creates hidden common coupling and breaks tests).
- **Use options objects with defaults** (`function connect({ host, timeoutMs = 5000 }: ConnectOptions)`) when a function exceeds the `SKILL.md` parameter threshold (more than 3 parameters, or any optional flag).
- **Preserve error causes and reject/throw `Error` instances:** always pass `{ cause: err }` when wrapping errors; never throw raw strings or swallow rejected promises. Await or explicitly handle every Promise (no floating promises). Avoid using `new Proxy()` for routine indirection where an explicit typed wrapper is clearer.
- **Keep TypeScript strict at boundaries:** prefer `unknown` over `any` for untrusted inputs and parse them with a runtime schema (e.g., Zod, Valibot) or type guard; avoid type assertions (`as Foo`) and non-null assertions (`!`) unless the invariant is documented and provable.
- **Scope transactions explicitly:** prefer callback-scoped transactions (`db.transaction(async (tx) => ...)`) passed to repositories over ambient global state.

## React architecture & component quality
- **Favor composition over inheritance and prop-flag explosion.** Use `children`, render slots (props taking `ReactNode`), and compound components instead of boolean mode flags (`isCompact`, `withHeader`, `showFooter`) that couple unrelated variants.
- **Keep components pure and narrow.** Derive values during render (`const total = items.reduce(...)`) instead of duplicating state in `useEffect` + `useState`. Confine side effects (network, subscriptions, DOM sync) to event handlers or tightly scoped effects/custom hooks.
- **Colocate state as low as possible; lift only when siblings truly share it.** Reach for React Context or external stores for genuine cross-cutting concerns (auth, theme, router)—not to avoid passing 1–2 levels of explicit props.
- **Separate domain logic from UI rendering.** Keep business rules, formatting, and state transitions in pure TypeScript modules/reducers; keep components focused on wiring state to JSX so logic is unit-testable without rendering DOM.
- **Keep custom hooks cohesive and single-purpose.** Extract a hook when it encapsulates a real stateful lifecycle or reusable boundary (data fetching, media query, form state), not to hide 3 lines of component-specific state behind a shallow wrapper.
- **Treat React props and state as strictly immutable.** Never mutate state objects/arrays in place; update with new references so rendering and memoization remain predictable.
- **Use effects and memoization with restraint:** keep `useEffect` dependency arrays honest (no suppressed exhaustive-deps lints that hide stale closures), use stable identity `key`s (never array index on reorderable lists), skip speculative `useMemo`/`useCallback` unless profiling or referential-identity contracts require them, and default to semantic HTML with accessible labels.

## Quality tooling (when the repo has no configured script)
Check `package.json` scripts first; otherwise fall back to `tsc --noEmit`, ESLint / Biome, Prettier, and the configured test runner (Vitest / Jest).
