# Strategy

> Strategy puts each variant of an algorithm behind a shared interface so the client can pick one at runtime, without conditionals and without subclassing the client. In languages with first-class functions the "interface" is often just a function type, so the pattern shrinks to "pass a function". It is the main GoF example of *composition over inheritance* and the runtime, object-based counterpart of [Template Method](template-method.md).

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), ch. 5 "Behavioral Patterns", *Strategy*. Also known as **Policy**.
- **Intent (GoF):** "Define a family of algorithms, encapsulate each one, and make them interchangeable. Strategy lets the algorithm vary independently from clients that use it."
- **Participants / structure (GoF):**
  - **Strategy**: the interface shared by all supported algorithms.
  - **ConcreteStrategy**: one implementation of that interface.
  - **Context**: configured with a ConcreteStrategy and holds a reference to it. It may expose its own data to the strategy, either by passing arguments or by passing itself.
- **Applicability (GoF, paraphrased):** use Strategy when
  - many related classes differ only in behaviour;
  - you need several variants of an algorithm (for example, different space/time trade-offs);
  - an algorithm uses data the client should not know about;
  - a class picks between behaviours with large conditional statements. Move each branch into its own Strategy.
- GoF's book-wide principle "Favor object composition over class inheritance" (ch. 1) is what Strategy puts into practice. See [composition-over-inheritance](../architecture/composition-over-inheritance.md).

## Why it matters

- **Removes type-switches.** Replaces `switch (kind)` scattered across the code with polymorphic dispatch. This lines up with the Open/Closed Principle: you add a variant without editing the Context ([solid](../architecture/solid.md)). Fowler's refactoring *Replace Conditional with Polymorphism* (*Refactoring*, 2nd ed., ch. 10) is the usual route into it.
- **Testability.** You can test each algorithm on its own, and test the Context with a stub strategy.
- **Runtime selection.** You can choose the algorithm from configuration, user input, or feature flags.
- **Lower coupling.** The Context depends only on the narrow Strategy interface ([coupling](../architecture/coupling.md)).

## Heuristics / actionable rules

1. Introduce Strategy only when **at least two real variants exist now**, or when a variant must be chosen at runtime. Don't introduce it for one implementation (YAGNI, Beck *Extreme Programming Explained*).
2. Keep the Strategy interface **narrow**, ideally one method. If a strategy needs a lot of Context data, pass a small parameter object rather than the whole Context. GoF note this trade-off under *Implementation*.
3. In languages with first-class functions, **prefer a function type** to a one-method interface or class. Switch to an object when the strategy carries configuration, needs several cooperating methods, or must be named and discoverable. *(author's synthesis)*
4. Choose the strategy **at the edges**: composition root, factory, or configuration. Don't choose it inside the Context. This keeps the Context free of the conditional you were trying to remove (see [dependency-injection](dependency-injection.md)).
5. Make strategies **stateless or immutable** where possible, so they can be shared ([immutability](../architecture/immutability.md)). GoF point out that stateless strategies can be shared like Flyweights.
6. Give the Context a sensible default strategy when most clients don't care. GoF mention making the Strategy optional.

## Smells & violations

- The same `switch`/`if-else` on a "type" or "mode" appears in several methods. That is the *Repeated Switches* smell (*Refactoring*, 2nd ed., ch. 3).
- A subclass hierarchy exists only to override one algorithmic step, and clients need to switch between variants at runtime.
- Boolean or enum flags passed through a method to pick behaviour ("flag argument"; Martin, *Clean Code*, ch. 3).
- **Over-application:**
  - a `XxxStrategy` interface with a single implementation and no runtime variation;
  - a strategy whose interface takes the entire Context. That is a hidden two-way dependency.

## Trade-offs, limits & counter-arguments

- **Clients must know the strategies exist** to pick one. GoF list this as a liability.
- **Communication overhead.** One interface for every algorithm means some strategies receive parameters they ignore (GoF).
- **More objects / indirection.** A reader has to follow the injection to find out what runs. Ousterhout warns against shallow abstractions that add interface cost without hiding much ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- **A closed set of variants may suit a sum type better.** In languages with enums and exhaustive `match`/`switch` (Rust, TypeScript discriminated unions), a fixed set of algorithms can be a single function over the enum. That gives exhaustiveness checking, at the cost of open extension. This is the classic "expression problem" trade-off. *(author's synthesis)*

## When NOT to use

- There is only one algorithm and no credible second one.
- The variation is a constant or a parameter, not behaviour. Pass a value.
- The variants are fixed and few, and changing them means changing the enclosing type anyway. An exhaustive `match` over an enum is clearer.
- The algorithm skeleton is fixed and only one or two steps vary, *and* the choice never changes at runtime. A [Template Method](template-method.md), or simply a function with a callback parameter, may be simpler.

## Example

```ts
// Bad: the conditional is repeated wherever pricing happens
function price(order: Order, kind: "regular" | "sale" | "member"): number {
  switch (kind) {
    case "regular": return order.subtotal;
    case "sale":    return order.subtotal * 0.8;
    case "member":  return Math.max(0, order.subtotal - 10);
  }
}

// Good: the strategy is a function type; selection happens at the edge
type Pricing = (order: Order) => number;

const regular: Pricing = o => o.subtotal;
const sale = (pct: number): Pricing => o => o.subtotal * (1 - pct); // carries config via closure
const member: Pricing = o => Math.max(0, o.subtotal - 10);

class Checkout {
  constructor(private readonly pricing: Pricing) {}
  total(order: Order) { return this.pricing(order) + shipping(order); }
}

new Checkout(sale(0.2)).total(order);
```

## Language notes

- **JavaScript/TypeScript:** functions are first-class, so a strategy is usually a function value or an object literal that matches an interface. TS structural typing means a ConcreteStrategy never has to declare `implements`. `Array.prototype.sort(compareFn)` is a built-in Strategy (MDN).
- **Python:** pass callables. `sorted(key=...)` and `functools.cmp_to_key` are standard-library strategies (docs.python.org). Use `typing.Protocol` (PEP 544) or `Callable[[Order], float]` to type them. Classes are only worth it when a strategy carries state or has several methods.
- **Go:** use a one-method interface (implicit satisfaction, Effective Go "Interfaces and other types") or a function type. The standard library pattern `type HandlerFunc func(...)` with a method that makes the function satisfy the interface (`net/http.HandlerFunc`) gives you both at once. `sort.Slice(x, less)` takes a closure strategy.
- **Rust:**
  - Three options:
    - **generics with a trait bound** (`fn run<S: Pricing>(s: &S)`): static dispatch, monomorphised, zero-cost;
    - **trait objects** (`Box<dyn Pricing>`): dynamic dispatch, chosen at runtime;
    - **closures** (`impl Fn(&Order) -> f64` or `Box<dyn Fn...>`).
  - For a closed set of variants, an `enum` with a `match` is idiomatic and checked for exhaustiveness (Rust Book ch. "Enums and Pattern Matching"; "Using Trait Objects That Allow for Values of Different Types").
- **PHP:**
  - Use an interface plus classes, or `callable` / `Closure`.
  - PHP 8.1 first-class callable syntax (`strlen(...)`) makes passing functions ergonomic (php.net, RFC "First-class callable syntax").
  - PHP 8.1 enums can carry methods for a closed set of strategies.
  - Strategies are typically wired by a PSR-11 container.

## Related topics

- [Template Method](template-method.md): the inheritance-based alternative. Strategy varies the *whole* algorithm through composition; Template Method varies *steps* through subclassing.
- [State](state.md): structurally identical. The difference is intent and who drives the switch: with State, the states swap themselves; with Strategy, the client sets it.
- [Command](command.md): a command object encapsulates *a request*, a strategy encapsulates *how* something is done.
- [Decorator](decorator.md): changes an object's "skin", while Strategy changes its "guts" (GoF's own contrast in Decorator).
- [Specification](specification.md): a hard-coded specification is effectively a predicate Strategy (Evans & Fowler).
- [Dependency Injection](dependency-injection.md): how strategies are usually supplied.
- [Null Object](null-object.md): a do-nothing default strategy.
- Principles: [composition-over-inheritance](../architecture/composition-over-inheritance.md), [solid](../architecture/solid.md) (OCP, DIP), [coupling](../architecture/coupling.md).

## Skill seeds

### Candidate rules
- When the same conditional on a type or mode appears in two or more places, extract the variants behind one Strategy interface or function type.
- In JS/TS, Python, and Go, model a single-method strategy as a function type unless it needs state or more than one method.
- Don't create a Strategy interface with only one implementation unless runtime substitution (including test doubles at an I/O boundary) is required now.
- Select the concrete strategy at construction or composition time, never through a flag inside the Context.
- In Rust, use an `enum` + `match` for a closed set of variants and a trait or closure for an open set.

### Review checklist
- Is there more than one real strategy, or a concrete need for runtime substitution?
- Does the Context still contain a conditional that chooses between strategies?
- Is the Strategy interface minimal, without passing the whole Context?
- Could a plain function or closure replace the strategy class hierarchy?
- Are strategies stateless or immutable, and therefore safely shareable?

### Conflicts / tensions
- YAGNI / simplicity versus OCP: speculative strategies add indirection ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- Exhaustive enums (closed, safe) versus strategies (open, extensible).
- [Template Method](template-method.md) versus Strategy: inheritance versus composition ([composition-over-inheritance](../architecture/composition-over-inheritance.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley, 1994. Ch. 1; ch. 5 "Strategy".
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 3 (Repeated Switches), ch. 10 (Replace Conditional with Polymorphism).
- Martin, R. C. *Clean Code*. Prentice Hall, 2008. Ch. 3 "Functions".
- Beck, K. *Extreme Programming Explained*. Addison-Wesley, 1999.
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021.
- Go: *Effective Go*, https://go.dev/doc/effective_go; `net/http` HandlerFunc, https://pkg.go.dev/net/http#HandlerFunc
- Python: PEP 544 "Protocols", https://peps.python.org/pep-0544/
- Rust: *The Rust Programming Language*, https://doc.rust-lang.org/book/
- PHP: RFC "First-class callable syntax", https://wiki.php.net/rfc/first_class_callable_syntax
