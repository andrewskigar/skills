# JavaScript / TypeScript / React Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing JavaScript, TypeScript, or React.

## TypeScript & JavaScript fundamentals
- **Prefer functions and modules over static-method classes.** Export cohesive pure functions from domain-named modules (`pricing.ts`, `dateRange.ts`) rather than `utils.ts` grab bags.
- **Use first-class functions/closures** for Strategy, Command, and lightweight Decorators instead of single-method classes.
- **Model closed variants with discriminated unions + exhaustive `never` checks** (`type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; error: Error }`) instead of class hierarchies or untyped string bags.
- **Define narrow structural interfaces at consumer boundaries** and use concrete implementations directly for single-implementation internal modules.
- **Default to immutability across boundaries:** use `readonly` properties, `ReadonlyArray<T>` / `ReadonlyMap<K, V>`, `as const`, and non-mutating transforms (`.map`, `.filter`, `toSorted` on ES2023+/Node 20+ or `[...arr].sort(...)` on older targets). Because JS compares objects by reference, add `.equals()` on Value Objects or use TS **branded types** (`type UserId = string & { readonly __brand: 'UserId' }`) for lightweight domain primitives.
- **Pass state explicitly instead of module-level mutable `let` singletons** (ES modules are cached singletons, so mutable top-level state creates hidden common coupling across callers and tests).
- **Use options objects with defaults** (`function connect({ host, timeoutMs = 5000 }: ConnectOptions)`) when a function exceeds the `SKILL.md` parameter threshold.
- **Preserve error causes and handle every Promise:** always throw/reject `Error` instances with `{ cause: err }` when wrapping, and await or explicitly handle every Promise (zero floating promises). Prefer explicit typed wrappers over `new Proxy()` for routine indirection.
- **Keep TypeScript strict at boundaries:** type untrusted ingress as `unknown` and parse it with a runtime schema (Zod, Valibot) or type guard; reserve type assertions (`as Foo`) and `!` for provable, documented invariants.
- **Scope transactions explicitly:** pass callback-scoped transactions (`db.transaction(async (tx) => ...)`) to repositories instead of ambient global state.

## React architecture & component quality
- **Compose variants with `children`, render slots (`ReactNode` props), and compound components** rather than multiplying boolean mode flags (`isCompact`, `withHeader`, `showFooter`).
- **Keep components pure and derive values during render** (`const total = items.reduce(...)`) instead of duplicating state through `useEffect` + `useState`. Confine side effects (network, subscriptions, DOM sync) to event handlers or tightly scoped effects/hooks.
- **Guard async `useEffect` flows against race conditions:** cancel in-flight requests with `AbortController` or an `ignore` cleanup flag so out-of-order responses never overwrite newer state.
- **Respect Server vs. Client boundaries (RSC / Next.js):** keep secrets, DB access, and server-only modules strictly in Server Components/actions and pass only minimal serialized props across the `'use client'` boundary.
- **Colocate state as low as possible; lift only when siblings truly share it.** Reserve React Context or external stores for genuine cross-cutting concerns (auth, theme, router) rather than avoiding 1–2 levels of explicit props.
- **Separate domain logic from UI rendering:** keep business rules, formatting, and state transitions in pure TypeScript modules/reducers so logic is unit-testable without rendering DOM.
- **Keep custom hooks cohesive and single-purpose:** extract a hook to encapsulate a real stateful lifecycle or reusable boundary (data fetching, media query, form state), keeping trivial local state inline.
- **Update props and state immutably:** create new objects/arrays on updates so rendering and memoization remain predictable.
- **Keep effects, keys, and memoization disciplined:** keep `useEffect` dependency arrays honest, use stable entity IDs as list `key`s (never array index on reorderable lists), add `useMemo`/`useCallback` only when profiling or referential-identity contracts require them, and default to semantic HTML with accessible labels.

## Quality tooling (when the repo has no configured script)
Check `package.json` scripts first; otherwise fall back to `tsc --noEmit`, ESLint / Biome, Prettier, and the configured test runner (Vitest / Jest).
