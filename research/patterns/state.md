# State

> State represents each lifecycle mode of an object as its own state type (or sum-type variant) so the object's behaviour changes as its internal state transitions, replacing tangled `switch (this.status)` blocks scattered across every method. Structurally identical to [Strategy](strategy.md), it differs in intent: strategies are chosen by the client and independent of each other, whereas states form a state machine whose transitions are governed by the Context or the states themselves.

## Origin & definitions

- **Source:** Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994), ch. 5 "Behavioral Patterns", *State*. Also known as **Objects for States**.
- **Intent (GoF):** "Allow an object to alter its behavior when its internal state changes. The object will appear to change its class."
- **Participants / structure (GoF):**
  - **Context**: defines the interface of interest to clients and maintains an instance of a `ConcreteState` subclass that represents the current state.
  - **State**: defines an interface encapsulating the behaviour associated with a particular state of the Context.
  - **ConcreteState**: each subclass implements behaviour associated with one state of the Context.
- **Applicability (GoF, paraphrased):**
  - an object's behaviour depends on its state and must change at runtime depending on that state;
  - operations have large, multipart conditional statements that depend on the object's state, and the same conditional structure is repeated across multiple operations.
- **GoF implementation choices:**
  - **Who defines state transitions?** Either the *Context* (centralised transition table, simpler when criteria are fixed) or the *ConcreteState* subclasses themselves (decentralised, easier to add states, but introduces coupling between state subclasses).
  - **Sharing state objects:** if state objects carry no instance fields, they can be shared across contexts like Flyweights.
  - **Creating/destroying states:** allocate on demand if states are rarely entered or carry per-state data; reuse pre-allocated instances if transitions are frequent and states are stateless.

## Why it matters

- **Localises state-specific behaviour.** Everything that belongs to `PendingReview` lives in one place instead of being smeared across five `if (status === ...)` blocks ([cohesion](../architecture/cohesion.md)).
- **Makes illegal states unrepresentable (especially with sum types / typestate).** Per-state data (e.g., `shippedAt` only exists in `Shipped`; `trackingNumber` does not exist in `Draft`) attaches to the state itself rather than sitting as nullable fields on the Context. *(author's synthesis)*
- **Explicit transitions.** Transition rules become visible and atomic—changing state replaces one state object (or enum variant) rather than mutating three boolean flags that can fall out of sync (GoF *Consequences*).
- **Cleaner extension.** Adding a new state means adding a new state class or enum variant rather than hunting down every conditional in the Context (Fowler, *Refactoring*, 2nd ed., ch. 10, *Replace Conditional with Polymorphism*).

## Heuristics / actionable rules

1. **Use State when behaviour varies across multiple operations** for the same set of modes, or when different states carry different state-specific fields.
2. **Eliminate boolean-flag combinations** (`isPaid && !isCancelled && isShipped`) by collapsing them into a single explicit state type. *(author's synthesis)*
3. **Keep transitions atomic and explicit.** Never leave an object half-transitioned; validate preconditions before switching state.
4. **Decide deliberately who owns transitions:**
   - Put transitions in a **table or the Context** when you want the whole state machine readable in one place.
   - Put transitions in **ConcreteState** classes when each state's transition logic is complex and you want open-ended state addition (GoF *Implementation*).
5. **Prefer algebraic sum types (discriminated unions / enums) or typestate** over GoF class hierarchies when the set of states is closed and known—the compiler checks exhaustiveness and attaches per-state data cleanly. *(author's synthesis)*
6. **Handle invalid transitions explicitly** (return an error/Result or throw a domain exception); don't silently no-op unless idempotency is an explicit requirement.

## Smells & violations

- **Boolean flag soup:** three or more booleans (`isDraft`, `isApproved`, `isArchived`) whose invalid combinations (`isDraft && isArchived`) are guarded by ad-hoc `if` checks.
- **Repeated state switches:** the same `switch (this.state)` appears in 3+ methods of the same class (*Repeated Switches*, Fowler *Refactoring*, 2nd ed., ch. 3).
- **Nullable fields that only apply in one state** (`approvedBy?: User`, `rejectedReason?: string` all on one flat struct).
- **Over-application:** a 2-state toggle (`open`/`closed`) with one `if` check turned into three classes and an interface.

## Trade-offs, limits & counter-arguments

- **More types / indirection.** GoF note that State increases the number of classes, though it is usually better than large conditionals when there are many states.
- **Scattered transition graph.** When each `ConcreteState` decides its own next state, you must read every state class to reconstruct the full state diagram (GoF *Implementation* trade-off). A transition table or single `match` function keeps the graph visible in one place.
- **GoF class-based State vs sum types:** GoF's class hierarchy makes adding a *new state* easy (OCP), while adding a *new event/operation* requires editing the `State` interface and every subclass. A sum type (`enum` + `match`) flips this: adding an operation is easy, and adding a state is compiler-checked everywhere. *(author's synthesis)*

## When NOT to use

- There are only 2–3 states and only **one** method checks the state—a single `if`/`switch` is simpler and clearer.
- States never transition at runtime and are chosen once by the caller—that is [Strategy](strategy.md), not State.
- The workflow is a long-running, durable multi-step process with timers and external retries—model it as an explicit workflow/saga or state-machine table backed by persistence, not just in-memory state objects. *(author's synthesis)*

## Example

```ts
// Bad: flat struct with nullable fields and repeated status switches
type OrderStatus = "draft" | "paid" | "shipped";
class Order {
  status: OrderStatus = "draft";
  paidAt?: Date;
  trackingNo?: string;
  pay() {
    if (this.status !== "draft") throw new Error("cannot pay");
    this.status = "paid";
    this.paidAt = new Date();
  }
  ship(trackingNo: string) {
    if (this.status !== "paid") throw new Error("cannot ship");
    this.status = "shipped";
    this.trackingNo = trackingNo;
  }
}

// Good (discriminated union / sum-type State): per-state data, exhaustive transitions
type OrderState =
  | { kind: "draft" }
  | { kind: "paid"; paidAt: Date }
  | { kind: "shipped"; paidAt: Date; trackingNo: string };

function pay(state: OrderState, now: Date): OrderState {
  if (state.kind !== "draft") throw new Error(`cannot pay in state ${state.kind}`);
  return { kind: "paid", paidAt: now };
}

function ship(state: OrderState, trackingNo: string): OrderState {
  if (state.kind !== "paid") throw new Error(`cannot ship in state ${state.kind}`);
  return { kind: "shipped", paidAt: state.paidAt, trackingNo };
}
```

## Language notes

- **JavaScript/TypeScript:** Discriminated unions (`type State = { kind: "draft" } | ...`) with `switch` and a `never` exhaustiveness check are usually cleaner than GoF state classes because per-state data is type-checked and serialisable. Use GoF classes only when states have large, complex behaviour sets.
- **Python:** For small state machines, an `enum.Enum` + transition dict or `match`/`case` (PEP 634, Python 3.10+) over `@dataclass(frozen=True)` state variants works well. Classic GoF state classes remain straightforward when behaviour per state is substantial.
- **Go:** Go has no sum types. Use either a small `state` interface with unexported concrete structs on the Context (classic GoF), or an `iota` enum + `switch` when transitions are simple and best viewed in one place.
- **Rust:** *The Rust Programming Language* ("Implementing an Object-Oriented Design Pattern") explicitly compares GoF's `Option<Box<dyn State>>` against **encoding states as distinct types (the typestate pattern)** (`DraftPost` -> `PendingReviewPost` -> `Post`), where invalid operations become compile-time errors. When runtime state storage in a single collection or struct is needed, an `enum` with per-variant data and exhaustive `match` is idiomatic.
- **PHP:** PHP 8.1 enums can carry methods and represent stateless states cleanly (`enum OrderStatus: string`). When states carry distinct data or complex behaviour, use a `State` interface with `readonly` state classes (PHP 8.2) transitioning by returning the next state object.

## Related topics

- [Strategy](strategy.md): identical UML structure; Strategy is client-selected and independent, State models lifecycle transitions.
- [Command](command.md): events/inputs driving a state machine are often modelled as commands.
- [Null Object](null-object.md): a terminal or inactive state (e.g., `ClosedState`) behaves similarly to a Null Object.
- Principles: [cohesion](../architecture/cohesion.md), [solid](../architecture/solid.md) (OCP), [immutability](../architecture/immutability.md) (returning new state values rather than mutating flags).

## Skill seeds

### Candidate rules
- Replace 3+ boolean status flags on an entity with an explicit state type (enum, discriminated union, or State objects).
- Attach state-specific fields to the state variant/class rather than leaving them nullable on the Context.
- In TypeScript and Rust, prefer discriminated unions / enums (or typestate in Rust when transitions are statically known) over GoF trait/class hierarchies for closed state machines.
- Reject invalid state transitions explicitly with an error or exception rather than silently ignoring them, unless idempotency is documented.

### Review checklist
- Are there repeated `switch`/`if` chains on a status field across multiple methods?
- Can invalid combinations of status flags or nullable fields be constructed?
- Is the full transition graph easy to see and verify?
- Are state transitions atomic (no half-updated fields if an error occurs)?
- Is the state abstraction justified (more than 2 states or non-trivial per-state behaviour)?

### Conflicts / tensions
- Centralised transition readability (table / `match`) versus open-ended state extensibility (GoF subclasses).
- Compile-time typestate safety (Rust) versus runtime flexibility (storing heterogeneous states in one collection).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley, 1994. Ch. 5 "State".
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 3 (Repeated Switches), ch. 10 (Replace Conditional with Polymorphism).
- Rust: *The Rust Programming Language*, "Implementing an Object-Oriented Design Pattern", https://doc.rust-lang.org/book/
- Python: PEP 634 "Structural Pattern Matching", https://peps.python.org/pep-0634/
- PHP: Enumerations, https://www.php.net/manual/en/language.enumerations.php
