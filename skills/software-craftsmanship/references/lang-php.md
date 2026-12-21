# PHP Idioms & Quality Reference

Apply these idioms alongside `SKILL.md` when writing or reviewing modern PHP (8.1+).

## Types, immutability & value objects
- **Use `declare(strict_types=1);`** at the top of files when the codebase adopts strict typing; type all parameters, properties, and return values.
- **Make classes `final` by default** unless explicitly designed for extension; prefer composition over inheritance.
- **Model Value Objects as `final readonly class`** (PHP 8.2+) or `readonly` properties (8.1+) with constructor invariant checks and an explicit `equals(self $other): bool` method (`==` compares structurally, `===` compares identity). Prefer typed objects over associative arrays (`array<string, mixed>`) for domain data and DTOs.
- **Use backed/unit `enum`s** (PHP 8.1+) for closed state sets and domain statuses instead of string/int constants.

## Constructors, functions & parameters
- **Use constructor property promotion** to keep DI concise and explicit.
- **Use named arguments** when calling functions that exceed the `SKILL.md` parameter threshold (more than 3 parameters, or any optional/boolean parameter) to eliminate positional coupling; prefer splitting flag arguments into separate methods.
- **Use first-class callables (`$fn(...)`) and closures** for single-method Strategy or Command callbacks instead of boilerplate one-method classes.

## Interfaces, traits & PSR boundaries
- **Avoid speculative 1:1 interfaces.** Define interfaces at real I/O or third-party boundaries (persistence, HTTP, mail, clock) or when 2+ implementations exist. Use concrete `final` classes for single-implementation internal domain services.
- **Follow PSR & PER standards at boundaries:** PER Coding Style for formatting, PSR-3 (`LoggerInterface`), PSR-7/PSR-17 (HTTP messages/factories), PSR-11 (containers—at Composition Root only, never as a Service Locator inside domain classes), PSR-14 (event dispatcher), PSR-15 (HTTP middleware), PSR-18 (HTTP client), and PSR-20 (`ClockInterface`).
- **Keep PHP `trait`s small and stateless.** Avoid traits that rely on undocumented properties or methods of the host class (horizontal fragile base class); prefer composed helper objects.
- **Avoid static service-locator "Facades" in domain code** (e.g. calling framework static facades directly inside business logic); inject dependencies explicitly through constructors.

## Errors, persistence & runtime
- **Use typed domain exceptions** extending `\RuntimeException` or `\DomainException` (distinguish recoverable domain failures from `\LogicException` / `\Error` programmer bugs); chain `$previous` when wrapping lower-level exceptions.
- **Use PHP 8.4 Lazy Objects** (`ReflectionClass::newLazyGhost` / `newLazyProxy`) when true virtual-proxy laziness is needed instead of hand-rolled proxy subclasses.
- **Manage Unit of Work lifecycles carefully** (e.g. Doctrine `EntityManager`): wrap multi-write use cases in `wrapInTransaction()`, and in long-running workers (RoadRunner, Swoole, queue consumers) `clear()` between jobs and reset if an exception closes the manager.
- **Respect PSR-4 cohesion:** one cohesive class/interface/enum per file; avoid grab-bag `Utils` or `Helper` classes.

## Quality tooling (when the repo has no configured script)
Check `composer.json` scripts first; otherwise fall back to PHPStan or Psalm (at the project's configured level), PHP-CS-Fixer / PHPCS, and PHPUnit / Pest.
