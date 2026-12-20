# Observer and Publish-Subscribe

> Observer (GoF) is an **in-process** pattern: a subject keeps a list of dependants and calls each of them, synchronously, when its state changes. **Publish-Subscribe** names the same one-to-many idea with the parties more decoupled. In POSA1's *Publisher-Subscriber* and its *Event Channel* variant, and in Hohpe & Woolf's **Publish-Subscribe Channel**, a broker or channel sits between publishers and subscribers. Delivery is often asynchronous and can cross process boundaries. Decide which one you mean before choosing guarantees: ordering, delivery, error handling, and transactions differ completely between the two.

## Origin & definitions

### GoF Observer
- **Source:** Gamma et al., *Design Patterns* (1994), ch. 5, *Observer*. Also known as **Dependents**, **Publish-Subscribe**.
- **Intent (GoF):** "Define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically."
- **Participants:**
  - **Subject**: knows its observers and offers attach/detach.
  - **Observer**: the update interface.
  - **ConcreteSubject**: stores state and notifies on change.
  - **ConcreteObserver**: keeps a reference to the subject and keeps its own state consistent with it.
- **Applicability (paraphrased):**
  - an abstraction has two aspects, one dependent on the other;
  - a change to one object requires changing an unknown number of others;
  - an object must notify others without assuming who they are.
- **GoF implementation issues:**
  - **push vs pull** models: the subject sends the details, or observers query the subject;
  - who triggers the update;
  - **dangling references** to deleted subjects;
  - making sure the subject is self-consistent *before* it notifies;
  - registering interest in specific "aspects";
  - a **ChangeManager** (a Mediator-like object) that encapsulates complex update semantics.

### POSA1 Publisher-Subscriber
- **Source:** Buschmann et al., *Pattern-Oriented Software Architecture Vol. 1* (1996), ch. 3 "Design Patterns", under the Communication category, *Publisher-Subscriber*.
- It keeps cooperating components' state synchronised through one-way propagation from a publisher to any number of subscribers.
- POSA1 describes variants:
  - **Gatekeeper**: distributed;
  - **Event Channel**: an intermediary channel decouples publishers from subscribers, so neither knows the other;
  - **Producer-Consumer**: buffered.
- The Event Channel variant is the bridge to brokered pub/sub.

### EIP Publish-Subscribe Channel
- **Source:** Hohpe & Woolf, *Enterprise Integration Patterns* (2003), chapter "Messaging Channels", *Publish-Subscribe Channel*. Online: https://www.enterpriseintegrationpatterns.com/patterns/messaging/PublishSubscribeChannel.html
- A channel with one input and one output per subscriber. Each subscriber receives its own copy of every message published.
- It contrasts with **Point-to-Point Channel**, where exactly one receiver consumes each message.
- Companion patterns in the same book:
  - **Durable Subscriber** (receives messages published while it was disconnected);
  - **Idempotent Receiver** (copes safely with duplicate messages);
  - **Message Expiration**;
  - **Dead Letter Channel**;
  - **Resequencer** (restores message order).

### In-process observer vs brokered pub/sub

| Aspect | GoF Observer (in-process) | Brokered pub/sub (EIP / message broker) |
|---|---|---|
| Who knows whom | Subject holds observer references | Neither side knows the other; both know the channel/topic |
| Delivery | Synchronous call, same thread (usually) | Asynchronous, possibly out-of-process |
| Failure | Observer exception propagates to subject's caller | Subscriber failure isolated; needs retry/DLQ |
| Ordering | Registration order (implementation-defined) | Often only per-partition or none |
| Delivery guarantee | Exactly once (it's a method call) | At-most-once or at-least-once; "exactly once" requires idempotency |
| Transactions | Shares caller's transaction | Separate; consistency is eventual |
| Typical tools | Listener lists, `EventTarget`, PSR-14 dispatcher | Kafka, RabbitMQ, SNS/SQS, Redis pub/sub |

*(author's synthesis; delivery-guarantee terminology follows EIP "Messaging Channels" and "Messaging Endpoints" chapters)*

## Why it matters

- **Decouples** a source from an open-ended set of reactions. The subject depends only on an abstract Observer ([coupling](../architecture/coupling.md), DIP in [solid](../architecture/solid.md)).
- It is the basis of Model-View separation (MVC in Smalltalk-80, which GoF cite as the motivating example), UI event handling, and domain events.
- Brokered pub/sub lets independently deployed services react to facts without temporal coupling (EIP "Messaging Channels").

## Heuristics / actionable rules

1. **Decide in-process vs brokered explicitly.** Don't put an in-process event bus behind an API that suggests durability, or the reverse. *(author's synthesis)*
2. **Notify only after the subject is consistent** (GoF). For domain events that must leave the process, publish only after the transaction commits. Store-and-forward (an "outbox" table) avoids losing or phantom-publishing events. The outbox technique is widespread practice, not from the canonical books. *(author's synthesis)*
3. **Every subscribe needs an unsubscribe.** Tie listener lifetime to the owner's lifetime, or use weak references. Otherwise you get leaks and calls to dead objects (GoF "dangling references").
4. **Don't let observers mutate the subject during notification**, or guard against re-entrancy. Cascading updates are a GoF-listed liability.
5. **Name events as past-tense facts** (`OrderPlaced`), not commands (`SendEmail`). If exactly one handler must act and the sender cares about the result, use a [Command](command.md) or a direct call. Fowler, "What do you mean by 'Event-Driven'?" (2017), separates Event Notification from commands.
6. **Make brokered subscribers idempotent** (EIP *Idempotent Receiver*), and expect duplicates and reordering.
7. **Keep payloads intentional:** an event-notification ID with a pull model, or Event-Carried State Transfer (Fowler 2017). Choose deliberately. Fat events couple subscribers to the publisher's schema.
8. **Make the flow discoverable.** Keep a registry or catalogue of who listens to what. Fowler (2017) warns that the logical flow becomes hard to see in event-notification systems.

## Smells & violations

- A listener is registered in a constructor and never removed (the "lapsed listener" leak).
- An observer calls back into the subject, which triggers another notify (infinite loop or cascade).
- An "event" with exactly one subscriber whose result the publisher waits for. That is a disguised request/response with extra indirection.
- An in-process event bus used for cross-aggregate consistency inside one transaction, with the ordering between handlers silently relied upon.
- Brokered consumers that assume exactly-once or global ordering.
- A business process you can only understand by grepping for string event names (Fowler 2017: hard to see the whole flow).
- Events published before the database commit, or published even when the transaction rolled back.

## Trade-offs, limits & counter-arguments

- **GoF consequences:**
  - abstract coupling between subject and observer: good;
  - broadcast communication: good;
  - **unexpected updates**: bad. Observers don't know the cost of their changes, and a simple protocol doesn't say *what* changed.
- **Debuggability.** Control flow is implicit. Stack traces stop at the dispatcher (in-process) or at the broker (brokered).
- **Eventual consistency.** Brokered pub/sub gives up atomicity across subscribers (EIP).
- **Synchronous observers serialise latency.** One slow listener blocks the subject's caller.
- **Hidden temporal coupling.** Handlers often depend implicitly on running order, even when the API promises nothing.

## When NOT to use

- Exactly one known receiver, and the caller needs the outcome. Call it directly or send a [Command](command.md).
- The steps form a sequence with required ordering and error handling (a workflow). Model it explicitly as an orchestrator or a [Chain of Responsibility](chain-of-responsibility.md) rather than as choreographed events.
- Strong consistency is required across the reactions. Use one transaction ([Unit of Work](unit-of-work.md)), not async events.
- You'd be adding a broker only to decouple modules inside one deployable. In-process events or a plain interface are cheaper. *(author's synthesis)*

## Example

```ts
// Bad: subject hard-codes every reaction (high coupling, edits for each new reaction)
class OrderService {
  place(o: Order) {
    this.repo.save(o);
    this.mailer.sendConfirmation(o);
    this.analytics.track("order", o.id);
    this.loyalty.addPoints(o.customerId, o.total);
  }
}

// Good (in-process observer): subject publishes a fact; listeners subscribe and can unsubscribe
type Listener<E> = (e: E) => void;
class Events<E> {
  private ls = new Set<Listener<E>>();
  on(l: Listener<E>) { this.ls.add(l); return () => this.ls.delete(l); } // returns unsubscribe
  emit(e: E) { for (const l of [...this.ls]) l(e); }                     // copy: safe if a listener unsubscribes
}

class OrderService {
  constructor(private repo: OrderRepo, readonly placed = new Events<OrderPlaced>()) {}
  place(o: Order) {
    this.repo.save(o);                       // state consistent first
    this.placed.emit({ orderId: o.id });     // then notify (pull model: id only)
  }
}
// Cross-service reactions: write OrderPlaced to an outbox in the same transaction,
// relay to a Publish-Subscribe Channel after commit; consumers must be idempotent.
```

## Language notes

- **JavaScript/TypeScript:**
  - DOM `EventTarget` (`addEventListener` / `removeEventListener`, `AbortSignal` for bulk removal; MDN) and Node's `EventEmitter` (Node.js docs) are built-in observers.
  - `EventEmitter` prints a possible-leak warning when more than `defaultMaxListeners` (10) listeners attach to one event.
  - An `'error'` event with no listener throws.
  - Observables (RxJS) generalise Observer to streams. That's a library, not a language idiom.
- **Python:**
  - There's no stdlib observer. Use lists of callables.
  - To avoid keeping dead observers alive, use `weakref.WeakSet` or `weakref.WeakMethod` (docs.python.org `weakref`).
  - For async fan-out, use `asyncio.Queue` per subscriber.
- **Go:**
  - Use callbacks (`func(Event)`) or channels.
  - Channel fan-out needs care. A slow subscriber on an unbuffered channel blocks the publisher, and goroutines that wait forever leak. Use buffered channels with drop/timeout policies, or `context.Context` for cancellation (Go blog "Go Concurrency Patterns: Pipelines and cancellation", 2014).
- **Rust:**
  - Ownership makes a classic observer list awkward: the subject holding `&mut` references to observers fights the borrow checker.
  - Idioms:
    - `Vec<Box<dyn Fn(&Event)>>` callbacks;
    - `Weak<RefCell<T>>` to avoid reference cycles (Rust Book ch. "Smart Pointers": "Reference Cycles Can Leak Memory");
    - channels. `std::sync::mpsc` is multi-producer **single**-consumer, so broadcast needs one channel per subscriber or a broadcast channel from an async runtime.
- **PHP:**
  - **PSR-14 Event Dispatcher** (https://www.php-fig.org/psr/psr-14/) standardises in-process dispatch:
    - `EventDispatcherInterface::dispatch(object $event): object`;
    - `ListenerProviderInterface::getListenersForEvent()`;
    - `StoppableEventInterface` lets a listener halt propagation, which gives it Chain-of-Responsibility semantics.
  - Dispatch is synchronous. Asynchronous delivery is left to the implementation and usually done with a message queue.
  - PHP's per-request lifecycle makes listener leaks less common in classic FPM, but they matter in long-running workers (RoadRunner, Swoole). *(author's synthesis)*

## Related topics

- [Command](command.md): messages that ask for something to be done. Events state that something happened.
- [Chain of Responsibility](chain-of-responsibility.md): stoppable events behave like a chain.
- [Unit of Work](unit-of-work.md): where to collect domain events so they can be dispatched after commit.
- [Proxy](proxy.md): remote observers go through proxies.
- Principles: [coupling](../architecture/coupling.md), [solid](../architecture/solid.md) (DIP/OCP), [law-of-demeter](../architecture/law-of-demeter.md), [deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md) (implicit flow raises cognitive load).

## Skill seeds

### Candidate rules
- Return or store a disposer for every subscription, and call it when the subscriber's owner is destroyed.
- Emit events only after the subject's state is consistent. For events that leave the process, emit only after commit.
- Name events as past-tense facts. If the caller needs a result from exactly one handler, use a direct call or command instead.
- Brokered event consumers must be idempotent and must not assume global ordering.
- Don't let a listener synchronously modify the subject that is notifying it.
- PHP: use PSR-14 interfaces for in-process events rather than a custom dispatcher.

### Review checklist
- Is it clear whether this is in-process (synchronous, same transaction) or brokered (asynchronous, eventual)?
- Is every subscription paired with an unsubscription or weak reference?
- Could a failing or slow listener break or stall the publisher?
- Are handlers independent of each other's execution order?
- Is there a discoverable list of subscribers for each event?
- Are events published only after the state change is durable?

### Conflicts / tensions
- Decoupling versus understandability: implicit flow raises cognitive load ([deep-modules-and-complexity](../architecture/deep-modules-and-complexity.md)).
- Fat events (fewer round-trips) versus thin events (less schema coupling) ([coupling](../architecture/coupling.md)).
- Asynchronous decoupling versus transactional consistency ([unit-of-work](unit-of-work.md)).

## References

- Gamma, E., Helm, R., Johnson, R., Vlissides, J. *Design Patterns*. Addison-Wesley, 1994. Ch. 5 "Observer".
- Buschmann, F., Meunier, R., Rohnert, H., Sommerlad, P., Stal, M. *Pattern-Oriented Software Architecture, Vol. 1: A System of Patterns*. Wiley, 1996. Ch. 3 "Publisher-Subscriber".
- Hohpe, G., Woolf, B. *Enterprise Integration Patterns*. Addison-Wesley, 2003. Chapters "Messaging Channels" (Publish-Subscribe Channel, Point-to-Point Channel, Dead Letter Channel), "Message Routing" (Resequencer), "Messaging Endpoints" (Durable Subscriber, Idempotent Receiver). https://www.enterpriseintegrationpatterns.com/
- Fowler, M. "What do you mean by 'Event-Driven'?" 2017. https://martinfowler.com/articles/201701-event-driven.html
- PHP-FIG. PSR-14 Event Dispatcher. https://www.php-fig.org/psr/psr-14/
- MDN. EventTarget. https://developer.mozilla.org/en-US/docs/Web/API/EventTarget
- Node.js. Events. https://nodejs.org/api/events.html
- Python. `weakref`. https://docs.python.org/3/library/weakref.html
- Go Blog. "Go Concurrency Patterns: Pipelines and cancellation." 2014. https://go.dev/blog/pipelines
- *The Rust Programming Language*, "Reference Cycles Can Leak Memory." https://doc.rust-lang.org/book/
