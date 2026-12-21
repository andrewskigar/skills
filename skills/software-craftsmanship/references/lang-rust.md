# Rust Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Rust.

## Ownership, immutability & types
- **Lean into immutability by default and exclusive `&mut`.** Pass borrowed slices and views (`&str`, `&[T]`, `impl AsRef<Path>`) across boundaries instead of requiring owned `String`/`Vec<T>` when ownership is not needed; confine `&mut` to local builders or hot loops where the borrow checker guarantees no aliasing. Avoid `Rc<RefCell<T>>` / `Arc<Mutex<T>>` unless shared interior mutability is genuinely required, and fix ownership structure instead of scattering `.clone()` to satisfy the borrow checker.
- **Make invalid states unrepresentable.** Model closed domain variants and state machines with algebraic `enum`s + exhaustive `match` (or the **typestate pattern** with zero-sized marker types when call order must be enforced at compile time).
- **Model Value Objects as structs or newtypes** (`struct Email(String);`) with private fields, `#[derive(Debug, Clone, PartialEq, Eq, Hash)]` (and `Copy` for small stack values), and fallible constructors (`TryFrom` / `new(...) -> Result<Self, E>` per Rust API Guidelines `C-CTOR`, `C-COMMON-TRAITS`).
- **Use the newtype pattern** to implement foreign traits on foreign types cleanly (orphan rule) and to eliminate Primitive Obsession at zero runtime cost.

## Traits, generics & deep modules
- **Use traits + composition, never inheritance.** Rust has no struct inheritance; prefer static dispatch (`impl Trait` / generics) for zero-cost Strategy and Decorators, and reach for `dyn Trait` only when runtime heterogeneity or type erasure is actually needed.
- **Design deep modules with `pub(crate)` visibility.** Keep internal types, fields, and helpers private or `pub(crate)`; expose a tight, well-documented `pub` surface.
- **Use Rust's Builder idiom (`C-BUILDER`)** for complex configuration with many optional fields; prefer non-consuming `&mut self` builders when reusable or consuming `self` builders when moving owned values.
- **Template Method equivalent:** use traits with default provided methods, or—when the skeleton must not be overridden—a free function / inherent method generic over a small trait (`fn run<S: Step>(step: &S)`).

## Errors, nulls & resource lifecycles
- **Use `Result<T, E>` and `?` for recoverable errors; `Option<T>` for absence.** Never reach for Null Object when `Option<T>` expresses optionality cleanly. Reserve `panic!` / `.unwrap()` / `.expect()` for tests, prototypes, or provably unreachable invariants (and always explain the invariant in `.expect("...")`).
- **Use typed error enums at library/domain boundaries** (`thiserror` / `std::error::Error` with `source()`) and contextual error wrappers at application edges so callers can match failure modes without parsing strings.
- **Use RAII (`Drop`) for Unit of Work and transactions** (e.g. `sqlx::Transaction`, `rusqlite::Transaction`): uncommitted transactions roll back automatically on drop, and the borrow checker prevents escaping references.
- **Write rustdoc comments (`///`)** on public items covering contracts, invariants, `# Errors`, and `# Panics` (per Rust API Guidelines), and justify every `unsafe` block with an explicit `// SAFETY:` comment stating the upheld invariant.

## Quality tooling (when the repo has no configured script)
Check workspace `Cargo.toml` / `justfile` / CI config first; otherwise fall back to `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.
