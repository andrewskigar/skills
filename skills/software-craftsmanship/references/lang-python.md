# Python Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Python (3.10+).

## Modules, functions & protocols
- **Prefer cohesive modules and functions over static-method classes.** Group related pure functions in domain-named modules (`pricing.py`, `date_range.py`) instead of `utils.py` grab bags, and keep module import free of side effects (I/O, network calls, global registration).
- **Annotate public signatures strictly:** type-hint parameters and return values on public functions, reaching for `object`, a `Protocol`, or a generic `TypeVar` rather than `Any`.
- **Use `typing.Protocol` (PEP 544) for structural interfaces** at consumer boundaries instead of forcing concrete classes to inherit from abstract base classes. Reserve `abc.ABC` + `@abstractmethod` (and `typing.final`, PEP 591) for genuine shared Template Method skeletons.
- **Use first-class callables and `functools.partial`** for Strategy and Command instead of single-method classes.
- **Distinguish Python `@decorator` (PEP 318/3129) from GoF Decorator:** `@decorator` wraps a function or class at *definition time*; use explicit runtime wrapper objects (or higher-order functions) when behavior must compose dynamically per instance.

## Immutability, value objects & parameters
- **Use `@dataclass(frozen=True, slots=True)`** (PEP 557) for immutable Value Objects—it generates structural `__eq__` and `__hash__` automatically; enforce invariants in `__post_init__` and use `field(default_factory=...)` for any mutable field defaults.
- **Use `None` sentinels instead of mutable default arguments** (`def f(items: Sequence[str] | None = None):`) and pass state explicitly rather than mutating module-level globals.
- **Use keyword-only arguments (`def f(*, a: int, b: str)`)** (PEP 3102) when a function exceeds the `SKILL.md` parameter threshold to eliminate positional coupling.
- **Use `Enum` / `StrEnum` (3.11+) and `match` (PEP 634)** for closed state machines and variants instead of raw string comparisons.

## Composition, async, errors & resources
- **Prefer composition over multiple inheritance:** keep mixins small and stateless if used at all, avoiding deep diamond hierarchies that obscure MRO.
- **Keep the `asyncio` event loop non-blocking:** inside `async def` functions, use async HTTP/DB clients and `asyncio.sleep`—never call blocking sync I/O (`requests`, `time.sleep`, sync DB drivers) directly on the loop without offloading via `asyncio.to_thread`. Use `asyncio.TaskGroup` / `asyncio.timeout` on Python 3.11+ (or `asyncio.wait_for` on 3.10).
- **Follow EAFP ("Easier to Ask for Forgiveness than Permission")** where idiomatic (`try: value = mapping[key] except KeyError:`) instead of racy LBYL pre-checks, while validating untrusted boundary inputs explicitly.
- **Catch narrow exceptions and chain causes** with `raise DomainError(...) from exc` (PEP 3134). Never use bare `except:` or silent `except Exception: pass`.
- **Use context managers (`with` / `async with`, PEP 343)** for Unit of Work, transactions, and resource lifetimes so commit/rollback and cleanup run on every exit path.
- **Use `None` with strict type hints (`T | None`)** by default; reach for Null Object (e.g. `logging.NullHandler`) only when many callers share identical no-op behavior.
- **Document public APIs with concise PEP 257 docstrings** explaining contracts, invariants, and raised exceptions rather than repeating type annotations.
- **Prefer standard modern libraries:** use `pathlib.Path` over `os.path` string joins, `logging` over `print()` for diagnostics, and f-strings over `%` / `.format()` (keeping lazy `%s` formatting inside `logging` calls).

## Quality tooling (when the repo has no configured script)
Check `pyproject.toml` / `Makefile` first; otherwise fall back to `ruff check`, `ruff format --check`, `mypy` or `pyright`, and `pytest`.
