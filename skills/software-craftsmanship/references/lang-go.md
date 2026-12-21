# Go Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Go.

## Packages, interfaces & composition
- **Organize cohesion at the package level.** Name packages by domain concept (`billing`, `storage`, `order`); avoid generic `util`, `common`, or `helpers` packages. Remember Go forbids package import cycles—keep dependency graphs acyclic and directed toward domain packages.
- **Define small interfaces at the consumer ("accept interfaces, return structs").** Because interfaces are satisfied implicitly, keep them 1–3 methods wide (like `io.Reader`) and declare them in the consuming package, not preemptively beside every concrete struct.
- **Design deep modules.** Follow Go's standard library (`io`, `net/http`, `os.File`): expose a small, clear surface that hides rich implementation details.
- **Compose with structs, not inheritance.** Go has no class inheritance. Be deliberate with **struct embedding**: it forwards methods syntactically (not virtual polymorphism—embedded methods receive the inner struct, not the outer) and exposes *all* exported methods of the embedded type. Use named fields unless full method promotion is intentional.

## Constructors, options & value objects
- **Use factory functions `NewX(...) (*X, error)` or `NewX(...) (X, error)`** when invariants must be enforced or zero values are invalid; otherwise make the zero value useful.
- **Use config structs or functional options** (`WithTimeout(d)`) when a constructor exceeds the `SKILL.md` parameter threshold (more than 3 parameters, or any optional setting) instead of a GoF Builder class.
- **Use value-receiver structs with unexported fields** for small immutable Value Objects; comparable structs automatically support `==` and map keys. Watch for aliasing of reference fields (slices, maps, pointers)—copy defensively at boundaries when immutability matters.

## Errors, context & transactions
- **Handle errors explicitly and wrap with `%w`.** Never silently discard a returned error with `_`; add operation context (`fmt.Errorf("load order %s: %w", id, err)`), combine multi-errors with `errors.Join`, and inspect with `errors.Is` / `errors.As` (use sentinel errors for expected conditions, typed errors when callers need structured fields). Reserve `panic` strictly for truly unrecoverable programmer bugs or impossible states—never for routine I/O or validation failures.
- **Bound every goroutine's lifetime:** never start a goroutine without knowing how and when it exits (via `ctx.Done()`, channel close, or `errgroup`).
- **Use generics with restraint:** reach for type parameters when writing data structures or type-preserving helpers, not to replace clear concrete types or small interfaces.
- **Pass `context.Context` as the first parameter** for cancellation, deadlines, and request-scoped metadata; do not store `context.Context` inside structs.
- **Use function types and middleware wrappers** (`http.Handler` / `http.HandlerFunc`) for Strategy, Decorator, and Chain of Responsibility instead of heavy object hierarchies.
- **Scope SQL transactions explicitly** with `tx, err := db.BeginTx(ctx, nil)`, `defer tx.Rollback()`, and `return tx.Commit()` (wrapped in a `WithTx(ctx, fn)` helper so callers cannot forget rollback).
- **Follow Go naming, logging & doc comments:** short receiver names (1–2 letters, consistent per type), concise local names in small scopes, structured logging via `log/slog`, and exported doc comments starting with the symbol's exact name.

## Quality tooling (when the repo has no configured script)
Check `Makefile` / CI config first; otherwise fall back to `gofmt -l .`, `go vet ./...`, `golangci-lint run` (if installed), and `go test -race ./...`.
