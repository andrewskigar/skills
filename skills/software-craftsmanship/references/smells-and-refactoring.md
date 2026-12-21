# Code Smells & Refactoring Guide

Load this reference when refactoring existing code, diagnosing maintainability problems, or conducting a code review.

## Refactoring discipline
- **Wear Two Hats (Beck / Fowler).** Keep *refactoring* (changing structure without changing observable behavior) separate from *adding functionality*. Commit or verify tests between hats.
- **Move in small, verified steps.** Run the test suite after each structural transformation. If the code lacks tests, add characterization tests around the boundary before refactoring.
- **Refactor on the path of change.** Leave untouched legacy areas alone unless they directly obstruct the task; prioritize high-churn code over cold code.
- **Treat smells as investigation triggers, not rewrite orders.** Refactor only when the change measurably reduces what a reader or future maintainer must hold in mind; otherwise note the smell and move on.
- **Preserve public contracts while refactoring.** When restructuring a public API, keep old entry points working through deprecation wrappers (see `evolution-and-compatibility.md`) rather than breaking callers silently.

## Smell-to-refactoring lookup

### Bloated units & duplication
| Smell | Signal | Primary moves |
| --- | --- | --- |
| **Duplicated Code** | Same *domain knowledge* or invariant repeated in 2+ places. | Extract Function / Pull Up / Slide Statements; leave coincidental similarity across different actors separate. |
| **Long Function** | Mixes abstraction levels or hides reusable steps. | Extract Function (only when the extracted name is simpler than its body), Replace Temp with Query, Decompose Conditional. |
| **Long Parameter List** | Exceeds the `SKILL.md` parameter threshold: more than 3 parameters, or any boolean/mode flag. | Introduce Parameter Object, Preserve Whole Object, split flag-driven functions. |
| **Primitive Obsession** | Raw `string`/`int` carrying domain rules (money, email, status, units). | Replace Primitive with Object (Value Object / newtype / enum). |
| **Repeated Switches** | Same type/tag `switch` duplicated across multiple modules. | Replace Conditional with Polymorphism (open set) or centralize exhaustive `match` (closed set). |
| **Data Clumps** | Same 3+ fields always travel together in params or structs. | Extract Class / Introduce Parameter Object. |

### Coupling & boundary leaks
| Smell | Signal | Primary moves |
| --- | --- | --- |
| **Divergent Change** | One module changes for multiple unrelated actors/reasons. | Split Phase, Extract Class / Module by actor. |
| **Shotgun Surgery** | One small requirement forces tiny edits across many files. | Move Function/Field, Inline Class, Combine Functions into Module (deepen the module). |
| **Feature Envy** | A function reads more data from another object than from its own. | Move Function next to the data it uses (Tell, Don't Ask). |
| **Message Chains** | `a.b().c().d()` reaching through behavioral objects. | Hide Delegate, Extract & Move Function (allow chaining on DTOs/builders/streams). |
| **Middle Man** | A class mostly forwards calls 1:1 with no added abstraction. | Remove Middle Man, Inline Function/Class. |
| **Insider Trading** | Two modules constantly reach into each other's internals. | Move Function/Field, Hide Delegate, merge if they share one secret. |
| **Global / Mutable Data** | Ambient mutable singletons, shared module `let`, or caller-mutated inputs. | Encapsulate Variable, pass via DI, return immutable copies/views. |

### Over-engineering & dead weight
| Smell | Signal | Primary moves |
| --- | --- | --- |
| **Speculative Generality** | Unused hooks, 1:1 `IFoo`/`FooImpl` with one concrete type, "future-proof" frameworks. | Collapse Hierarchy, Inline Function/Class, Remove Dead Code. |
| **Lazy Element** | A tiny class/wrapper that adds indirection without hiding complexity. | Inline Function / Inline Class. |
| **Refused Bequest** | Subclass ignores or throws on inherited methods (LSP violation). | Replace Subclass with Delegate (composition over inheritance). |
| **Flag Argument** | Boolean/mode parameter switching a function between two behaviors. | Remove Flag Argument — split into two explicit functions. |
| **Comments masking bad code** | Long comments explaining tangled control flow or stale TODOs. | Extract Function / Rename / Introduce Assertion, then delete the redundant comment. Keep *why* comments. |

## Code review checklist (for review passes)
When reviewing a diff or PR, prioritize structural risk over style nitpicks:
1. **Correctness & invariants**: Are boundary inputs validated once? Are failure modes handled or propagated with context?
2. **Change blast radius**: Does the change respect module boundaries, or does it leak internals / couple unrelated actors?
3. **Depth vs. bloat**: Are new abstractions *deep* and justified by real variation, or speculative/shallow?
4. **State & concurrency**: Is shared/mutable state avoided or explicitly synchronized?
5. **Idiomatic fit**: Does it match the codebase and target language idioms (see the matching `lang-*.md` file)?
