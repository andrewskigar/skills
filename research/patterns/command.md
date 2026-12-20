# Command

> Command turns a request into an object. Because the request is now a value that can be stored, passed around, queued, logged, undone, or combined with others, *when* and *where* it executes is decoupled from *who* asked for it. In languages with closures, a command is often just a function. Use an explicit object when you need undo, serialisation, logging, or inspection. Today's command buses, job queues, and CQRS "commands" are descendants of the pattern.

## Origin & definitions

- **Source:** Gamma et al., *Design Patterns* (1994), ch. 5, *Command*. Also known as **Action**, **Transaction**.
- **Intent (GoF):** "Encapsulate a request as an object, thereby letting you parameterize clients with different requests, queue or log requests, and support undoable operations."
- **Participants:**
  - **Command**: declares `execute()`, and optionally `unexecute()`.
  - **ConcreteCommand**: binds a Receiver to an action.
  - **Client**: creates the ConcreteCommand and sets its receiver.
  - **Invoker**: asks the command to carry out the request (a menu item, button, or queue worker).
  - **Receiver**: knows how to do the actual work.
- **Applicability (GoF, paraphrased):**
  - parameterise objects by an action to perform. GoF call commands "an object-oriented replacement for callbacks";
  - specify, queue, and execute requests at different times;
  - support undo;
  - log changes so they can be reapplied after a crash;
  - structure a system around high-level operations built from primitives (transactions).
- **MacroCommand:** a [Composite](composite.md) of commands (GoF).
- **POSA1 Command Processor** (Buschmann et al. 1996, ch. 3, Management category) extends Command. A *command processor* component manages command objects, schedules their execution, and provides undo/redo.
- **Name clash:** Meyer's **Command-Query Separation** principle (*Object-Oriented Software Construction*, 2nd ed.) uses "command" to mean a state-changing *method*, as opposed to a query. That is a different concept. **CQRS** (Fowler bliki "CQRS", 2011) applies CQS at the architectural level and usually models writes as command messages handled by command handlers.

## Why it matters

- **Decouples the invoker from the receiver.** A button, a CLI, an HTTP endpoint, and a queue worker can all trigger the same operation ([coupling](../architecture/coupling.md)).
- **Time decoupling.** You can defer, schedule, retry, or distribute a request.
- **Undo/redo and auditing.** Commands are a natural log of intent.
- **A uniform place for cross-cutting concerns.** Wrap a command bus with logging, transactions, or authorisation middleware ([Chain of Responsibility](chain-of-responsibility.md), [Decorator](decorator.md)).

## Heuristics / actionable rules

1. **Make command objects immutable data** that describes the request: what to do and with which arguments. Put the *behaviour* in a handler or receiver whenever you need to serialise or queue the command ([immutability](../architecture/immutability.md)). *(author's synthesis; this is the common command/handler split)*
2. If a command must be undoable, store **enough state to reverse it** (GoF). Prefer a compensating operation to snapshotting the whole receiver ([Memento] if needed).
3. Name commands **imperatively, in domain language** (`PlaceOrder`, `CancelSubscription`) and handle each one in exactly one handler. Contrast this with events, which are facts with zero or more handlers ([Observer / Pub-Sub](observer-pub-sub.md)).
4. **Validate at construction** (shape) and in the handler (business rules). Never trust a command that came off a queue.
5. Make queued or retried commands **idempotent** or give them an ID for de-duplication. This mirrors EIP's Idempotent Receiver.
6. In languages with closures, a plain `() => void` is enough for fire-and-forget callbacks. Upgrade to a command object only when you need undo, serialisation, or introspection. *(author's synthesis)*

## Smells & violations

- A UI handler or controller contains business logic that a CLI or job also needs, so the logic gets duplicated across invokers.
- A "command" class with dozens of setters that's mutated after it has been dispatched.
- A command bus with one handler per command and no cross-cutting middleware, used in a small app where a direct service call would do. That's indirection without benefit.
- Commands that return rich domain data. This blurs CQS. Return an ID or acknowledgement, or use a query.
- Undo implemented by re-reading the database instead of from state captured in the command.

## Trade-offs, limits & counter-arguments

- **GoF consequences:**
  - the invoker is decoupled from the receiver;
  - commands are first-class objects;
  - commands can be assembled into composites;
  - adding new commands is easy.
- **More classes.** You get one class per operation, and often a matching handler too. In small codebases a command bus can hide simple calls behind dynamic dispatch, which hurts navigation ("go to definition" lands on the bus). *(author's synthesis)*
- **Undo is hard** when commands have external side effects such as emails or payments. You need compensations, not reversal.
- **Serialisable commands** couple producers and consumers to a schema, so version them.

## When NOT to use

- There's a single caller and synchronous execution, with no undo, queuing, or logging. Call the method directly.
- The "request" is just a callback. Pass a function.
- You're introducing a command bus "for architecture" in a CRUD app with no cross-cutting needs.

## Example

```ts
// Bad: undo logic and execution entangled in UI code
button.onclick = () => { doc.insert(pos, text); history.push({ pos, len: text.length }); };

// Good: command objects with execute/undo, invoker owns history
interface Command { execute(): void; undo(): void; }

class InsertText implements Command {
  constructor(private readonly doc: Doc, private readonly pos: number, private readonly text: string) {}
  execute() { this.doc.insert(this.pos, this.text); }
  undo()    { this.doc.delete(this.pos, this.text.length); }
}

class Editor {                // Invoker
  private done: Command[] = [];
  run(c: Command) { c.execute(); this.done.push(c); }
  undo() { this.done.pop()?.undo(); }
}

// Queue-friendly variant: immutable data + handler
type PlaceOrder = Readonly<{ kind: "PlaceOrder"; commandId: string; customerId: string; lines: Line[] }>;
async function handlePlaceOrder(cmd: PlaceOrder, deps: { orders: OrderRepo }) { /* ... */ }
```

## Language notes

- **JavaScript/TypeScript:**
  - Closures cover the callback use case.
  - Discriminated unions (`{ kind: "PlaceOrder", ... }`) are the idiomatic *serialisable* command and give exhaustive `switch` in handlers.
  - Redux-style "actions" are serialisable commands or events reduced by a pure function (a library idiom).
- **Python:**
  - Callables and `functools.partial` (docs.python.org) bind a receiver and its arguments into a deferred call, a lightweight Command.
  - Use `@dataclass(frozen=True)` for immutable command data.
- **Go:**
  - A command is a `func()` or a struct with `Execute(ctx context.Context) error`.
  - Pass `context.Context` for cancellation and deadlines when commands are queued (`context` package docs).
- **Rust:**
  - `Box<dyn FnOnce()>` models a run-once command and expresses consumption in the type system.
  - Use an `enum Command { Insert{..}, Delete{..} }` with `match` for a closed, serialisable set (serde-friendly).
  - Undo stacks usually store enums rather than trait objects so they can be cloned and serialised. *(author's synthesis)*
- **PHP:**
  - Command plus handler classes dispatched through a bus is common in PHP frameworks (e.g. Symfony Messenger, Laravel jobs).
  - Use `readonly` classes (PHP 8.2) for immutable commands.
  - Handlers are resolved from a PSR-11 container.

## Related topics

- [Strategy](strategy.md): Strategy encapsulates *how*; Command encapsulates *a request to do something*.
- [Composite](composite.md): macro commands.
- [Chain of Responsibility](chain-of-responsibility.md): command-bus middleware.
- [Observer / Pub-Sub](observer-pub-sub.md): commands have one handler and are imperative; events have many handlers and are facts.
- [Unit of Work](unit-of-work.md): a command handler is often the transaction boundary.
- [Decorator](decorator.md): wrapping handlers with logging or retry.
- Principles: [coupling](../architecture/coupling.md), [immutability](../architecture/immutability.md), [solid](../architecture/solid.md) (SRP).

## Skill seeds

### Candidate rules
- Model a queued, logged, or undoable operation as an immutable command value with a single handler.
- Name commands as imperative domain verbs. Name events as past-tense facts.
- Give every command that may be retried a unique ID, and make its handler idempotent.
- Use a plain function or closure, not a command class, when there is no undo, queuing, or logging requirement.
- Undoable commands must capture the state needed for reversal at execute time.

### Review checklist
- Does the command carry data only, with behaviour in a handler or receiver?
- Is it immutable after creation?
- Is there exactly one handler?
- Is it safe to execute twice?
- Is the command abstraction justified (undo, queue, log, multiple invokers)?

### Conflicts / tensions
- Command bus indirection versus discoverability and simplicity ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- CQS purity (commands return nothing) versus pragmatic APIs that return created IDs.

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns*. Addison-Wesley, 1994. Ch. 5 "Command".
- Buschmann, F. et al. *Pattern-Oriented Software Architecture, Vol. 1*. Wiley, 1996. Ch. 3 "Command Processor".
- Meyer, B. *Object-Oriented Software Construction*, 2nd ed. Prentice Hall, 1997 (Command-Query Separation).
- Fowler, M. "CQRS." bliki, 2011. https://martinfowler.com/bliki/CQRS.html
- Fowler, M. "CommandQuerySeparation." bliki, 2005. https://martinfowler.com/bliki/CommandQuerySeparation.html
- Hohpe, G., Woolf, B. *Enterprise Integration Patterns*. Addison-Wesley, 2003 ("Command Message", "Idempotent Receiver").
- Python. `functools.partial`. https://docs.python.org/3/library/functools.html
- Go. `context` package. https://pkg.go.dev/context
