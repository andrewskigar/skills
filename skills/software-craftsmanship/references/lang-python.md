# Python Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing Python (3.10+).

## Modules, functions & protocols
- **Prefer cohesive modules and functions over static-method classes.** Group related pure functions in domain-named modules (`pricing.py`, `date_range.py`); avoid `utils.py` grab bags, and keep modules free of import-time side effects (I/O, network calls, global registration).
- **Annotate public signatures strictly:** type-hint parameters and return values on public functions and avoid `Any` where `object`, a `Protocol`, or a generic `TypeVar` fits.
- **Use `typing.Protocol` (PEP 544) for structural interfaces** at consumer boundaries instead of forcing concrete classes to inherit from abstract base classes. Use `abc.ABC` + `@abstractmethod` (and `typing.final`, PEP 591) only when you genuinely need a shared Template Method skeleton.
- **Use first-class callables and `functools.partial`** for Strategy and Command instead of single-method classes.
- **Distinguish Python `@decorator` (PEP 318/3129) from GoF Decorator:** `@decorator` wraps a function or class at *definition time*; use explicit runtime wrapper objects (or higher-order functions) when behavior must be composed dynamically per instance.

## Immutability, value objects & parameters
- **Use `@dataclass(frozen=True, slots=True)`** (PEP 557) for immutable Value Objects—it generates structural `__eq__` and `__hash__` automatically; enforce invariants in `__post_init__`.
- **Avoid mutable default arguments** (`def f(items=None):`) and module-level mutable globals (common coupling).
- **Use keyword-only arguments (`def f(*, a: int, b: str)`)** (PEP 3102) for functions that exceed the `SKILL.md` parameter threshold (more than 3 parameters, or any boolean/optional setting) to weaken positional coupling.
- **Use `Enum` / `StrEnum` and `match` (PEP 634)** for closed state machines and variants instead of raw string comparisons.

## Composition, errors & resources
- **Prefer composition over multiple inheritance.** Keep mixins small and stateless if used at all; avoid deep diamond hierarchies that obscure MRO.
- **Follow EAFP ("Easier to Ask for Forgiveness than Permission")** where idiomatic (e.g. `try: value = mapping[key] except KeyError:`) instead of racy LBYL pre-checks, while still validating untrusted boundary inputs explicitly.
- **Catch narrow exceptions and chain causes** with `raise DomainError(...) from exc` (PEP 3134). Never use bare `except:` or silent `except Exception: pass`.
- **Use context managers (`with` / `async with`, PEP 343)** for Unit of Work, transactions, and resource lifetimes so commit/rollback and cleanup are guaranteed on exit.
- **Use `None` with strict type hints (`T | None`)** by default; reach for Null Object (e.g. `logging.NullHandler`) only when many callers share identical no-op behavior.
- **Document public APIs with concise PEP 257 docstrings** explaining contracts, invariants, and raised exceptions rather than repeating type annotations.
- **Prefer standard modern libraries:** use `pathlib.Path` over `os.path` string joins, `logging` over `print()` for diagnostics, and f-strings over `%` / `.format()` (except lazy `%s` formatting in `logging` calls).

## Quality tooling (when the repo has no configured script)
Check `pyproject.toml` / `Makefile` first; otherwise fall back to `ruff check`, `ruff format --check`, `mypy` or `pyright`, and `pytest`.
