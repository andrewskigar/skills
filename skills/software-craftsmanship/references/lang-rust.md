# Rust Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Rust.

## Ownership, immutability & types
- **Lean into immutability by default and exclusive `&mut`.** Pass borrowed slices and views (`&str`, `&[T]`, `impl AsRef<Path>`) across boundaries when ownership is unnecessary; confine `&mut` to local builders or hot loops where the borrow checker guarantees exclusivity. Reach for `Rc<RefCell<T>>` / `Arc<Mutex<T>>` only when shared interior mutability is genuinely required, and fix ownership structure instead of scattering `.clone()` to appease the borrow checker.
- **Make invalid states unrepresentable.** Model closed domain variants and state machines with algebraic `enum`s + exhaustive `match` (or the **typestate pattern** with zero-sized marker types when call order must be enforced at compile time).
- **Model Value Objects as structs or newtypes** (`struct Email(String);`) with private fields, `#[derive(Debug, Clone, PartialEq, Eq, Hash)]` (and `Copy` for small stack values), and fallible constructors (`TryFrom` / `new(...) -> Result<Self, E>` per Rust API Guidelines `C-CTOR`, `C-COMMON-TRAITS`).
- **Use the newtype pattern** to implement foreign traits on foreign types cleanly (orphan rule) and eliminate Primitive Obsession at zero runtime cost.

## Traits, generics & deep modules
- **Compose with traits and structs** (Rust has no struct inheritance): prefer static dispatch (`impl Trait` / generics) for zero-cost Strategy and Decorators, and reach for `dyn Trait` only when runtime heterogeneity or type erasure is needed.
- **Design deep modules with `pub(crate)` visibility.** Keep internal types, fields, and helpers private or `pub(crate)`; expose a tight, well-documented `pub` surface.
- **Use Rust's Builder idiom (`C-BUILDER`)** for complex configuration exceeding the `SKILL.md` parameter threshold; prefer non-consuming `&mut self` builders when reusable or consuming `self` builders when moving owned values.
- **Template Method equivalent:** use traits with default provided methods, or—when the skeleton must remain fixed—a free function or inherent method generic over a small trait (`fn run<S: Step>(step: &S)`).

## Errors, async & resource lifecycles
- **Use `Result<T, E>` and `?` for recoverable errors; `Option<T>` for absence.** Reserve `panic!` / `.unwrap()` / `.expect()` for tests, prototypes, or provably unreachable invariants (documenting the invariant in `.expect("...")`).
- **Use typed error enums at library/domain boundaries** (`thiserror` / `std::error::Error` with `source()`) and contextual error wrappers at application edges so callers match failure modes without parsing strings.
- **Keep async executors non-blocking:** inside async tasks (Tokio/async-std), use async timers/I/O and offload CPU-heavy or blocking work via `spawn_blocking`—never call `std::thread::sleep`, blocking `std::fs`, or hold a `std::sync::MutexGuard` across an `.await` point.
- **Use RAII (`Drop`) for Unit of Work and transactions** (e.g. `sqlx::Transaction`, `rusqlite::Transaction`): uncommitted transactions roll back automatically on drop, and the borrow checker prevents escaping references.
- **Write rustdoc comments (`///`)** on public items covering contracts, invariants, `# Errors`, and `# Panics` (per Rust API Guidelines), and justify every `unsafe` block with an explicit `// SAFETY:` comment stating the upheld invariant.

## Quality tooling (when the repo has no configured script)
Check workspace `Cargo.toml` / `justfile` / CI config first; otherwise fall back to `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.
