# Go Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Go.

## Packages, interfaces & composition
- **Organize cohesion at the package level.** Name packages by domain concept (`billing`, `storage`, `order`) rather than generic `util`, `common`, or `helpers` packages. Keep dependency graphs acyclic and directed toward domain packages (Go forbids import cycles).
- **Define small interfaces at the consumer ("accept interfaces, return structs").** Because interfaces are satisfied implicitly, keep them 1–3 methods wide (like `io.Reader`) and declare them in the consuming package rather than preemptively beside every concrete struct.
- **Design deep modules.** Follow Go's standard library (`io`, `net/http`, `os.File`): expose a small, clear surface that hides rich implementation details.
- **Compose with named fields by default.** Go has no class inheritance; struct embedding forwards methods syntactically (embedded methods receive the inner struct, not the outer) and exposes *all* exported methods of the embedded type—embed only when full method promotion is intentional.

## Constructors, options & value objects
- **Use factory functions `NewX(...) (*X, error)` or `NewX(...) (X, error)`** when invariants must be enforced or zero values are invalid; otherwise make the zero value useful.
- **Use config structs or functional options** (`WithTimeout(d)`) when a constructor exceeds the `SKILL.md` parameter threshold instead of a GoF Builder class.
- **Use value-receiver structs with unexported fields** for small immutable Value Objects; comparable structs automatically support `==` and map keys. Copy reference fields (slices, maps, pointers) defensively at boundaries when immutability matters.

## Errors, resources, context & transactions
- **Handle every error explicitly and wrap with `%w`.** Add operation context (`fmt.Errorf("load order %s: %w", id, err)`), combine multi-errors with `errors.Join`, and inspect with `errors.Is` / `errors.As` (sentinel errors for expected conditions, typed errors when callers need structured fields). Return an explicit untyped `nil` for `error`—never a typed `nil` pointer wrapped inside an interface (`var err *MyErr = nil; return err` is non-nil!). Reserve `panic` strictly for truly impossible programmer bugs.
- **Close I/O bodies, bound reads, and check write-close errors:** always `defer resp.Body.Close()` after a non-nil `*http.Response`, cap untrusted response/request reads with `io.LimitReader`, and check `Close()` errors on writable files or streams where buffered flushes can fail.
- **Bound every goroutine's lifetime:** ensure every started goroutine has an explicit exit path (`ctx.Done()`, channel close, or `errgroup`).
- **Use generics with restraint:** reach for type parameters for data structures and type-preserving helpers rather than replacing clear concrete types or small interfaces.
- **Pass `context.Context` as the first parameter** for cancellation, deadlines, and request-scoped values rather than storing it inside structs.
- **Use function types and middleware wrappers** (`http.Handler` / `http.HandlerFunc`) for Strategy, Decorator, and Chain of Responsibility instead of heavy object hierarchies.
- **Scope SQL transactions explicitly** with `tx, err := db.BeginTx(ctx, nil)`, `defer tx.Rollback()`, and `return tx.Commit()` (wrapped in a `WithTx(ctx, fn)` helper so callers cannot forget rollback).
- **Follow Go naming, logging & doc comments:** short receiver names (1–2 letters, consistent per type), concise local names in tight scopes, structured logging via `log/slog`, and exported doc comments starting with the symbol's exact name.

## Quality tooling (when the repo has no configured script)
Check `Makefile` / CI config first; otherwise fall back to `gofmt -l .`, `go vet ./...`, `golangci-lint run` (if installed), and `go test -race ./...`.
