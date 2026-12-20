# Template Method

> Template Method puts the fixed skeleton of an algorithm in a base class and lets subclasses override individual steps without changing the overall structure. It is the classic inheritance-based expression of the **Hollywood Principle** ("don't call us, we'll call you") and the compile-time, inheritance counterpart to [Strategy](strategy.md). In modern codebases—especially in languages with first-class functions or without class inheritance—passing step callbacks or composing a Strategy is often preferable unless an inheritance hierarchy is already justified.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), ch. 5 "Behavioral Patterns", *Template Method*.
- **Intent (GoF):** "Define the skeleton of an algorithm in an operation, deferring some steps to subclasses. Template Method lets subclasses redefine certain steps of an algorithm without changing the algorithm's structure."
- **Participants / structure (GoF):**
  - **AbstractClass**: defines abstract *primitive operations* that subclasses override to implement steps of an algorithm, and implements a *template method* defining the skeleton of the algorithm in terms of those primitive operations (plus optional *hook operations* with default behaviour and *concrete operations* that subclasses shouldn't override).
  - **ConcreteClass**: implements the primitive operations to carry out subclass-specific steps.
- **Applicability (GoF, paraphrased):**
  - implement the invariant parts of an algorithm once and leave varying behaviour to subclasses;
  - factor common behaviour among subclasses into a single class to avoid duplication (Fowler's *Pull Up Method* / *Form Template Method*, *Refactoring*, 1st ed. ch. 11);
  - control subclass extensions by defining *hook* operations at specific points rather than letting subclasses override arbitrary methods.
- **Hollywood Principle & Inversion of Control:** GoF explicitly cite the "Hollywood principle" ("Don't call us, we'll call you") under *Consequences*: the parent class calls the operations of a subclass, not the other way around. Fowler's bliki "InversionOfControl" (2005) uses Template Method (e.g., JUnit's `setUp`/`tearDown` lifecycle) as a canonical example of framework-level Inversion of Control.
- **Relation to Strategy:** GoF contrast the two directly: Template Method uses *inheritance* to vary *parts* of an algorithm, whereas [Strategy](strategy.md) uses *delegation / composition* to vary the *entire* algorithm (often at runtime). See [composition-over-inheritance](../architecture/composition-over-inheritance.md).

## Why it matters

- **Eliminates duplicated control flow.** When several variants share the same sequence—such as open -> parse -> validate -> close, or setup -> run -> teardown—extracting the skeleton prevents subtle drift between copies.
- **Enforces invariants around extension points.** The base class guarantees pre- and post-conditions (locking, cleanup, logging, transaction boundaries) that subclasses cannot accidentally skip, provided the template method itself is not overridden (GoF *Implementation*: declare the template method non-virtual / `final`).
- **Clear extension contract.** Marking which steps are required (abstract primitive operations) and which are optional (hooks with default no-op or sensible behaviour) makes the framework's expectations explicit.

## Heuristics / actionable rules

1. **Make the template method `final` (or non-virtual)** so subclasses cannot break the invariant skeleton (GoF *Implementation*).
2. **Minimise the number of primitive operations** a subclass must override (GoF *Implementation*). Too many required steps make subclasses tedious and fragile.
3. **Distinguish required primitive operations from optional hooks** via visibility and naming conventions (e.g., `doXxx` for hooks, as GoF suggest under *Implementation*). Document whether a hook replaces or augments default behaviour.
4. **Never require subclasses to call `super.step()`.** If the base class needs work done before or after a subclass step, put that work in the template method around a hook call. Calling `super` is fragile because subclasses easily forget it or call it in the wrong order. *(author's synthesis; standard consequence of GoF's hook guidance)*
5. **Prefer [Strategy](strategy.md) or higher-order functions** when the varying step needs to change at runtime, when there is no natural "is-a" hierarchy, or when the language lacks class inheritance ([composition-over-inheritance](../architecture/composition-over-inheritance.md)).
6. **Ensure subclasses honour the base class's contract** (Liskov Substitution Principle, [solid](../architecture/solid.md)): a primitive operation must not weaken postconditions or throw unexpected exceptions that break the template method's invariants.

## Smells & violations

- **The "call `super`" trap:** base-class documentation says "subclasses overriding `process()` MUST call `super.process()` first." That signals a missing template method + hook split.
- **Deep inheritance chains** where level 3 overrides a step from level 1 and breaks assumptions of level 2 (fragile base class problem; see [composition-over-inheritance](../architecture/composition-over-inheritance.md)).
- **Subclasses that override the template method itself** to skip a step or reorder the workflow.
- **Refused Bequest** (*Refactoring*, 2nd ed., ch. 3): a subclass leaves several primitive operations throwing `NotImplementedError` or returning dummy values because it doesn't truly fit the skeleton.
- **Over-application:** an abstract base class with a single concrete subclass, or a skeleton of two lines where a plain function taking a callback would be clearer.

## Trade-offs, limits & counter-arguments

- **Static, compile-time binding.** You cannot swap a step at runtime without constructing a different subclass instance.
- **Tight coupling between base and subclass.** Subclasses are coupled to the base class's internal calling order and protected state ([coupling](../architecture/coupling.md)). Changing the skeleton can break every subclass.
- **Yo-yo problem / scattered flow.** Understanding one execution requires jumping back and forth between the base class and the subclass, increasing cognitive load ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **Single-inheritance limits.** In single-inheritance languages (PHP, Java, TypeScript classes), using Template Method consumes the subclass's one inheritance slot.

## When NOT to use

- You need to vary the step or algorithm **at runtime** or combine multiple independent variations—use [Strategy](strategy.md) or [Decorator](decorator.md).
- Only **one** step varies in a short function—pass a callback/closure parameter instead of building an abstract class hierarchy.
- There is only one implementation (YAGNI, Beck *Extreme Programming Explained*).
- Subclasses need to alter the *order* of steps or omit mandatory steps—the skeleton isn't actually invariant.

## Example

```ts
// Bad: duplicated skeleton across exporters; easy to forget cleanup or header formatting
class CsvExporter {
  export(rows: Row[]): string {
    const out = ["id,name"];
    for (const r of rows) out.push(`${r.id},${r.name}`);
    return out.join("\n") + "\n";
  }
}
class JsonLinesExporter {
  export(rows: Row[]): string {
    const out: string[] = [];
    for (const r of rows) out.push(JSON.stringify(r));
    return out.join("\n") + "\n";
  }
}

// Good (Template Method): invariant skeleton in base class; optional hook + required step
abstract class LineExporter {
  // Template method: fixed skeleton (treat as final)
  export(rows: Row[]): string {
    const out: string[] = [];
    const header = this.formatHeader();
    if (header !== null) out.push(header);
    for (const r of rows) out.push(this.formatRow(r));
    return out.join("\n") + "\n";
  }
  protected formatHeader(): string | null { return null; } // optional hook
  protected abstract formatRow(row: Row): string;          // required primitive operation
}

class CsvLineExporter extends LineExporter {
  protected override formatHeader() { return "id,name"; }
  protected override formatRow(r: Row) { return `${r.id},${r.name}`; }
}

// Functional alternative (often preferred in TS/JS/Python/Go when no hierarchy is needed):
function exportLines(rows: Row[], formatRow: (r: Row) => string, header?: string): string {
  const out = header ? [header] : [];
  for (const r of rows) out.push(formatRow(r));
  return out.join("\n") + "\n";
}
```

## Language notes

- **JavaScript/TypeScript:** TypeScript supports `abstract class` and `protected abstract` methods, though it has no `final` modifier on methods to stop overrides at compile time. Because functions are first-class, passing callbacks or a configuration object of step functions is usually more idiomatic than subclassing.
- **Python:** Use `abc.ABC` and `@abstractmethod` (`abc` module, docs.python.org) for the abstract base class, and `typing.final` (PEP 591) for static type-checkers to flag overrides of the template method. As in JS/TS, a higher-order function accepting callables is often simpler unless stateful hooks are needed.
- **Go:** Go has **no class inheritance** (Effective Go, "Embedding"). Embedding a struct does *not* provide virtual dispatch back to the outer type—calling a method on the embedded struct sees the embedded receiver, not the outer struct. The idiomatic Go equivalent is a struct or function holding a small interface (composition / Strategy) for the varying steps.
- **Rust:** Rust has no class inheritance. The closest idiomatic equivalent is a **trait with provided (default) methods** that call required trait methods (Rust Book, "Traits: Defining Shared Behavior"). Because trait methods can be overridden by implementors, if the skeleton must not be overridden, make it a free function or inherent method generic over the trait (`fn export<E: RowFormatter>(fmt: &E, rows: &[Row])`).
- **PHP:** PHP supports `abstract class`, `protected abstract` primitive operations, and `final public function` for the template method (php.net, "Final Keyword" / "Class Abstraction"), making GoF's exact structure directly enforceable at runtime.

## Related topics

- [Strategy](strategy.md): composition-based alternative; varies the whole algorithm and allows runtime swapping.
- [Factory Method](factory-method.md): GoF note that Factory Method is often called *by* a Template Method as one of its primitive operations.
- [Decorator](decorator.md): wraps an object dynamically rather than overriding hooks statically.
- Principles: [composition-over-inheritance](../architecture/composition-over-inheritance.md), [solid](../architecture/solid.md) (OCP, LSP), [coupling](../architecture/coupling.md), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md).

## Skill seeds

### Candidate rules
- Declare the template method `final` (where the language supports it) so subclasses cannot alter the invariant algorithm skeleton.
- Never design an overridable method that requires subclasses to call `super`; split it into a final template method calling a `protected` hook.
- Prefer passing a callback/closure or [Strategy](strategy.md) over Template Method when only one or two steps vary or when steps must be selected at runtime.
- In Go, do not attempt Template Method via struct embedding; inject a small interface or function instead.
- In Rust, put an invariant skeleton in a free function or inherent method taking a trait bound rather than a default trait method that implementors could override.

### Review checklist
- Is the algorithm skeleton genuinely invariant across all variants?
- Is the template method prevented from being overridden?
- Are required primitive operations clearly separated from optional hooks with sensible defaults?
- Does any subclass leave primitive operations unimplemented or call `super` to preserve invariants?
- Would a higher-order function or Strategy be simpler and avoid an unnecessary inheritance hierarchy?

### Conflicts / tensions
- Code reuse via inheritance versus [composition-over-inheritance](../architecture/composition-over-inheritance.md) and fragile base classes.
- Framework control (Hollywood Principle / IoC) versus direct, readable control flow ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley, 1994. Ch. 5 "Template Method".
- Fowler, M. *Refactoring: Improving the Design of Existing Code*. Addison-Wesley, 1999 (Ch. 11, Form Template Method); 2nd ed., 2018 (Ch. 3, Refused Bequest).
- Fowler, M. "InversionOfControl." bliki, 2005. https://martinfowler.com/bliki/InversionOfControl.html
- Beck, K. *Extreme Programming Explained*. Addison-Wesley, 1999.
- Go: *Effective Go*, "Embedding", https://go.dev/doc/effective_go#embedding
- Python: `abc` module, https://docs.python.org/3/library/abc.html; PEP 591 "Adding a final qualifier to typing", https://peps.python.org/pep-0591/
- Rust: *The Rust Programming Language*, "Traits: Defining Shared Behavior", https://doc.rust-lang.org/book/
- PHP: Class Abstraction & Final Keyword, https://www.php.net/manual/en/language.oop5.abstract.php and https://www.php.net/manual/en/language.oop5.final.php
