# Composite

> Composite organizes objects into tree structures to represent part-whole hierarchies, allowing clients to treat individual leaf objects and nested compositions of objects uniformly through a single interface. It eliminates recursive `if (isGroup) ... else ...` branching in callers — at the cost of a classic GoF design tension between *transparency* (putting child-management methods on the common interface) and *type safety* (putting them only on the composite).

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), Ch. 4 "Structural Patterns", Composite.
- **Intent (GoF):** "Compose objects into tree structures to represent part-whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly."
- **Participants / structure (GoF):**
  - `Component` — declares the interface for objects in the composition and (optionally) default behavior common to all classes.
  - `Leaf` — represents leaf objects in the composition; has no children; defines behavior for primitive objects.
  - `Composite` — defines behavior for components having children, stores child `Component`s, and implements child-related operations (typically delegating and aggregating across children).
  - `Client` — manipulates objects in the composition through the `Component` interface.
- **Applicability (GoF, paraphrased):** you want to represent part-whole hierarchies of objects; you want clients to be able to ignore the difference between compositions of objects and individual objects, treating all objects in the composite structure uniformly.
- **Key GoF design tension (Implementation #4, "Declaring the child management operations"):**
  - *Transparency:* declare `add`/`remove`/`getChild` on `Component` so clients never distinguish leaves from composites — but calling `add` on a `Leaf` must fail at runtime or silently no-op (violating Liskov Substitution / Interface Segregation).
  - *Safety:* declare `add`/`remove` only on `Composite` so invalid child mutations are compile-time errors — but clients building/mutating trees must know they hold a `Composite`.
  - GoF notes this is a fundamental trade-off: "In this pattern we have emphasized transparency over safety," while modern statically typed code often favors safety (or immutable construction) *(author's synthesis)*.

## Why it matters

- Removes repetitive **type-checking and tree-traversal conditionals** (`if (node.type === "folder") ...`) from client code.
- Makes adding new `Leaf` or `Composite` variants easy without changing existing client code (Open/Closed Principle in [SOLID](../architecture/solid.md)).
- Naturally models recursive domains: UI widget trees, file systems, menus, ASTs/expressions, organization charts, composite [specifications](specification.md) (`And`, `Or`, `Not`), and macro [commands](command.md).

## Heuristics / actionable rules

1. **Favor safety over transparency for tree mutation:** keep `Component` focused on the *uniform domain operations* (`render()`, `size()`, `evaluate()`) and pass children via the `Composite` constructor or methods on `Composite` only — avoiding `Leaf.add()` throwing `UnsupportedOperationException` (LSP & ISP in [SOLID](../architecture/solid.md)) *(author's synthesis)*.
2. **Guard against cycles** if the tree is mutable (`a.add(b); b.add(a)` causes infinite recursion) — immutable bottom-up construction prevents cycles structurally ([immutability](../architecture/immutability.md)).
3. **Define clear aggregation semantics** for empty composites (e.g. sum = `0`, `all` = `true`, `any` = `false`) and document them.
4. **Don't force non-uniform operations onto `Component`:** if most operations differ sharply between leaves and containers, an **algebraic data type / discriminated union** with exhaustive pattern matching is often cleaner than an OO Composite *(author's synthesis)*.
5. Cache expensive recursive aggregates (GoF Implementation #6) only when profiling proves traversal is a bottleneck, and invalidate parent caches carefully.

## Smells & violations

- `Leaf` methods that throw `NotImplementedError` / `UnsupportedOperationException` on `add()`/`remove()` (transparency-over-safety LSP violation).
- Clients checking `instanceof Composite` or `isLeaf()` inside every domain operation (defeating the purpose of Composite).
- A "tree" that is only ever 1 level deep (a flat container holding items, not a recursive hierarchy) — a plain collection suffices.
- Unbounded recursion without cycle protection on mutable graphs.

## Trade-offs, limits & counter-arguments

- **Hard to restrict child types (GoF consequence):** because `Component` is uniform, constraining a composite to accept only certain child types often requires runtime checks instead of the type system.
- **Overly general `Component` interface:** trying to make leaves and composites look identical can force meaningless methods onto leaves (violating LSP/ISP in [SOLID](../architecture/solid.md)).
- **Operations vs. variants trade-off:** OO Composite makes adding new *node types* easy, but adding a new *operation* touches every `Leaf` and `Composite` class (contrast with Visitor or sum types + pattern matching, where adding operations is easy and adding node types touches every `match`).

## When NOT to use

- The structure is a **fixed 2-level container** (e.g. `Order` containing `LineItem`s) with no recursive nesting — model it directly as an entity with a list.
- Leaves and containers share almost **no uniform operations** — use separate types or a discriminated union.
- You have a **general graph** (shared parents, cycles, arbitrary edges) rather than a strict tree/DAG — use an explicit graph representation.

## Example

```ts
// Uniform domain interface (safety-first: no add/remove on Component)
interface Priceable {
  priceCents(): number;
}

class LineItem implements Priceable {
  constructor(readonly name: string, private readonly cents: number) {}
  priceCents(): number { return this.cents; }
}

class Bundle implements Priceable {
  constructor(readonly name: string, private readonly items: readonly Priceable[]) {}
  priceCents(): number {
    return this.items.reduce((sum, item) => sum + item.priceCents(), 0);
  }
}

// Bad: caller branches on item vs bundle and manually recurses
// Good: caller treats single items and arbitrarily nested bundles uniformly
function totalWithTax(item: Priceable, taxRate: number): number {
  return Math.round(item.priceCents() * (1 + taxRate));
}
```

## Language notes

- **PHP:** define a narrow `Component` interface (`Priceable`) and pass `Priceable ...$children` to the `Composite` constructor (immutable, cycle-free, type-safe). Avoid throwing `BadMethodCallException` from leaf classes.
- **JavaScript/TypeScript:** for open-ended node types, an interface (`Component`) with `Leaf`/`Composite` classes or plain objects works cleanly. For **closed AST/tree hierarchies** where you add operations frequently, a **discriminated union** (`type Expr = { kind: "lit"; value: number } | { kind: "add"; left: Expr; right: Expr }`) with exhaustive `switch` is often more idiomatic than OO Composite.
- **Go:** define a small `Component` interface (`type Node interface { Size() int64 }`) implemented by both leaf structs and a composite struct holding `[]Node`. Because Go has no inheritance, safety-first (mutation only on the composite struct) is naturally idiomatic.
- **Python:** use `typing.Protocol` (PEP 544) or `abc.ABC` for the `Component` interface, and `tuple[Component, ...]` on `@dataclass(frozen=True)` composites for immutable trees.
- **Rust:** **recursive `enum`s** (`enum Expr { Lit(i64), Add(Box<Expr>, Box<Expr>) }` or `Vec<Node>`) are usually preferred over trait-object Composites (`Vec<Box<dyn Component>>`) when the set of node variants is closed — they give exhaustive `match`, no vtable indirection, and easy ownership. Use `Vec<Box<dyn Component>>` only when downstream callers must be able to add new node types openly.

## Related topics

- [decorator.md](decorator.md) — GoF: Decorator is structurally similar to Composite with a single child, but Decorator adds responsibilities rather than aggregating a tree.
- [chain-of-responsibility.md](chain-of-responsibility.md) — GoF: parent links in a Composite often form a Chain of Responsibility.
- [builder.md](builder.md) — GoF: Builders frequently construct Composite trees.
- [specification.md](specification.md), [command.md](command.md) — composite specifications (`And`/`Or`/`Not`) and macro commands are classic applications.
- Principles: [composition over inheritance](../architecture/composition-over-inheritance.md), [SOLID (OCP, LSP, ISP)](../architecture/solid.md), [immutability](../architecture/immutability.md).

## Skill seeds

### Candidate rules
- Use Composite only for genuinely recursive part-whole tree hierarchies where callers should treat leaves and groups uniformly.
- Keep child-management methods off the `Component` interface (prefer type safety and immutable construction over throwing `UnsupportedOperationException` on leaves).
- In TypeScript and Rust, prefer a discriminated union / `enum` over an OO Composite when the set of node variants is closed and new operations are added often.
- Prevent cycles in mutable composites or construct trees bottom-up as immutable values.

### Review checklist
- Is the hierarchy genuinely recursive (nested groups inside groups), not just a flat list?
- Do leaves throw "not supported" errors for composite methods?
- Does client code still branch on `isLeaf` / `instanceof` instead of calling the uniform interface?
- Are empty-composite edge cases and cycle prevention handled?
- Would a closed sum type / discriminated union be simpler than an open OO hierarchy?

### Conflicts / tensions
- Transparency vs. type safety / LSP ([SOLID](../architecture/solid.md)) — explicitly noted by GoF.
- Openness to new node types (OO Composite) vs. openness to new operations (sum types / Visitor).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley. Ch. 4, Composite.
- Levkivskyi, I., Lehtosalo, J., Langa, Ł. (2017). PEP 544 – Protocols: Structural subtyping. https://peps.python.org/pep-0544/
- Klabnik, S., Nichols, C. *The Rust Programming Language*, Ch. 15 "Smart Pointers" (`Box<T>` for recursive types) and Ch. 17 "Trait Objects". https://doc.rust-lang.org/book/
