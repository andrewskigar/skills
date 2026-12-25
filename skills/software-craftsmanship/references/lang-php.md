# PHP Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing modern PHP (8.1+).

## Types, immutability & value objects
- **Declare `declare(strict_types=1);`** at the top of files when the codebase adopts strict typing; type all parameters, properties, and return values.
- **Use strict comparisons (`===`, `!==`, `in_array(..., true)`)** to prevent PHP type-juggling bugs and security flaws (`'0e123' == '0e456'`).
- **Make classes `final` by default** unless explicitly designed for extension; prefer composition over inheritance.
- **Model Value Objects as `final readonly class`** (PHP 8.2+) or `readonly` properties (8.1+) with constructor invariant checks and an explicit `equals(self $other): bool` method (`==` compares structurally, `===` compares identity). Prefer typed objects over associative arrays (`array<string, mixed>`) for domain data and DTOs.
- **Use backed/unit `enum`s** (PHP 8.1+) for closed state sets and domain statuses instead of string/int constants.

## Constructors, functions & parameters
- **Use constructor property promotion** to keep DI concise and explicit.
- **Use named arguments** when calling functions that exceed the `SKILL.md` parameter threshold to eliminate positional coupling; split flag arguments into separate methods.
- **Use first-class callables (`$fn(...)`) and closures** for single-method Strategy or Command callbacks instead of boilerplate one-method classes.

## Interfaces, traits & PSR boundaries
- **Use concrete `final` classes for single-implementation internal services.** Reserve interfaces for real I/O or third-party boundaries (persistence, HTTP, mail, clock) or when 2+ implementations exist.
- **Follow PSR & PER standards at boundaries:** PER Coding Style for formatting, PSR-3 (`LoggerInterface`), PSR-7/PSR-17 (HTTP messages/factories), PSR-11 (containers—at Composition Root only, never as a Service Locator inside domain classes), PSR-14 (event dispatcher), PSR-15 (HTTP middleware), PSR-18 (HTTP client), and PSR-20 (`ClockInterface`).
- **Keep PHP `trait`s small and stateless:** favor composed helper objects over traits that rely on undocumented properties or methods of the host class.
- **Inject dependencies explicitly through constructors** rather than calling framework static "Facade" service locators inside domain logic.

## Errors, persistence & runtime
- **Use typed domain exceptions** extending `\RuntimeException` or `\DomainException` (distinguish recoverable domain failures from `\LogicException` / `\Error` programmer bugs); chain `$previous` when wrapping lower-level exceptions.
- **Use PHP 8.4 Lazy Objects** (`ReflectionClass::newLazyGhost` / `newLazyProxy`) when true virtual-proxy laziness is needed instead of hand-rolled proxy subclasses.
- **Manage Unit of Work lifecycles carefully** (e.g. Doctrine `EntityManager`): wrap multi-write use cases in `wrapInTransaction()`, and in long-running workers (RoadRunner, Swoole, queue consumers) `clear()` between jobs and reset if an exception closes the manager.
- **Respect PSR-4 cohesion:** one cohesive class/interface/enum per file, organized by domain concept rather than grab-bag `Utils` or `Helper` classes.

## Quality tooling (when the repo has no configured script)
Check `composer.json` scripts first; otherwise fall back to PHPStan or Psalm (at the project's configured level), PHP-CS-Fixer / PHPCS, and PHPUnit / Pest.
