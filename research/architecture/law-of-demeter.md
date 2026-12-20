# Law of Demeter & Tell, Don't Ask

> The Law of Demeter (LoD), formulated by Lieberherr, Holland & Riel (1988) and Lieberherr & Holland (1989), restricts an object's method to communicating only with its immediate structural neighbors ("only talk to your friends"), preventing tight coupling to deep object graphs. Paired with Hunt & Thomas's **Tell, Don't Ask** (1999; 2003), it pushes behavior onto the objects that own the data instead of pulling data out through "train wreck" getter chains. Martin Fowler and Robert C. Martin both emphasize its limits: LoD applies to behavioral *objects*, not plain *data structures* or fluent/collection pipelines, and enforcing it blindly creates bloated middle-man wrappers.

## Origin & definitions

### Lieberherr, Holland & Riel (1988) and Lieberherr & Holland (1989)
- Introduced in Karl J. Lieberherr, Ian M. Holland, and Arthur J. Riel, "Object-Oriented Programming: An Objective Sense of Style" (OOPSLA '88, 1988), and refined in Karl J. Lieberherr and Ian M. Holland, "Assuring Good Style for Object-Oriented Programs" (*IEEE Software* 6(5):38–48, September 1989).
- Named after the Demeter software engineering project at Northeastern University (not the Greek goddess directly, though the project itself took her name).
- The 1989 paper defines both a **class form** (static, checking types of supplier classes) and an **object form** (dynamic, checking which objects a method sends messages to).
- **Object form**: a method `m` of an object `O` may invoke methods only on:
  1. `O` itself (`this` / `self`),
  2. `m`'s parameters,
  3. any objects created/instantiated within `m`,
  4. `O`'s direct component objects (instance variables/fields), and
  5. (in some formulations, e.g. Lieberherr & Holland 1989) global variables accessible to `O` in the scope of `m`.
- Crucially, `m` should **not** invoke methods on an object *returned* by a call to another object (a "stranger"): `a.getB().doC()` violates the object form because `B` is neither a field, parameter, nor locally created object of the caller.
- Summarized colloquially as **"only talk to your immediate friends"** or the **Principle of Least Knowledge** (Hunt & Thomas, *The Pragmatic Programmer* 1999 ch. 5 "Decoupling and the Law of Demeter"; 20th anniv. ed. 2019 Topic 29 "Decoupling").

### Tell, Don't Ask (Hunt & Thomas)
- Popularized by Andy Hunt and Dave Thomas in *The Pragmatic Programmer* (1999; 2019 Topic 29) and their *IEEE Software* column "The Art of Enbugging" (Jan/Feb 2003, 20(1):10–11).
- Core idea: procedural code gets information from an object and then makes decisions on its behalf; object-oriented code **tells** the object what to do and lets it manage its own state.
- Classic example from Hunt & Thomas (2003): a paperboy should not reach into a customer's pocket, pull out their wallet, inspect the cash, and take payment (`customer.getWallet().getCash()`). Instead, the paperboy tells the customer `customer.pay(amount)`.

### Objects vs. Data Structures and "Train Wrecks" (Martin)
- Robert C. Martin, *Clean Code* (2008, ch. 6 "Objects and Data Structures"), distinguishes **objects** (which hide data behind abstractions and expose behavior) from **data structures** (DTOs, records, configs, which expose data and have little or no meaningful behavior).
- A chained call like `ctxt.getOptions().getScratchDir().getAbsolutePath()` is called a **train wreck** (*Clean Code* ch. 6).
- Martin's key nuance: navigating a **data structure** (`ctxt.options.scratchDir.absolutePath`) is *not* a Law of Demeter violation because data structures naturally expose their internal structure; the violation occurs when you navigate through *objects* to reach inside their collaborators, or when hybrids mix both.

### Fowler's critique and refactorings
- Martin Fowler (*Refactoring*, 1999 / 2nd ed. 2018; bliki "TellDontAsk" 2013; "Mocks Aren't Stubs" 2007) argues that LoD is better thought of as the **"Suggestion of Demeter"**.
- Applying LoD without judgment leads to the **Middle Man** smell: classes cluttered with trivial forwarding methods that do nothing but delegate one hop down.
- Fowler captures this tension as a pair of inverse refactorings (*Refactoring* 2nd ed., ch. 7 "Encapsulation"):
  - **Hide Delegate**: add a delegating method on the server so clients don't depend on the delegate's interface (reduces coupling / satisfies LoD).
  - **Remove Middle Man**: when a class becomes mostly delegating wrappers, let clients call the delegate directly.
- Similarly, in his "TellDontAsk" bliki, Fowler notes that while co-locating data and behavior is valuable, eliminating *every* query method is counterproductive — queries are essential for reporting, UI rendering, serialization, and testing.

## Why it matters
- **Limits structural coupling**: if `A` calls `b.getC().getD().doWork()`, `A` is coupled not only to `B`, but also to `C`, `D`, and the navigation path between them. Refactoring `B` to stop holding `C` breaks `A`.
- **Protects encapsulation**: forces behavior to live next to the data it operates on, preventing anemic domain objects whose invariants are scattered across callers.
- **Simplifies testing**: mocking a deep chain (`mockA.getB().getC()`) produces brittle tests coupled to internal structure (Fowler, "Mocks Aren't Stubs").

## Heuristics / actionable rules
1. **Ask "why am I fetching this?"**: if you reach through an object (`a.getB().getC()`) only to perform an action on `C` or make a decision based on `C`, move that decision or action into a method on `A` or `B` (Tell, Don't Ask).
2. **Distinguish objects from data structures**: do not flag field/property traversal on plain DTOs, config structs, ASTs, or JSON payloads as LoD violations.
3. **Allow fluent APIs and collection pipelines**: chained calls that return `this` (builders) or transform a value/collection (`items.filter(...).map(...).reduce(...)`) do not navigate hidden collaborators — they operate on the same conceptual type or value stream.
4. **Don't just wrap getters**: replacing `order.getCustomer().getAddress().getZip()` with `order.getCustomerAddressZip()` merely shifts the coupling into a *Middle Man* unless `Order` genuinely owns a domain operation (e.g. `order.shippingZone()`).
5. **Pass what the method needs**: if a method genuinely needs `D`, pass `D` directly as a parameter rather than passing `A` and traversing `A → B → C → D`.

## Smells & violations
- **Message Chains** (Fowler, *Refactoring* ch. 3): `a.getB().getC().getD()` across behavioral objects.
- **Feature Envy** (Fowler, *Refactoring* ch. 3): a method makes multiple getter calls on another object to compute a result or mutate it.
- **Middle Man** (Fowler, *Refactoring* ch. 3): over-correction where a class consists mostly of one-line delegation methods.
- Brittle unit tests with chained mocks (`when(a.getB()).thenReturn(mockB); when(mockB.getC()).thenReturn(mockC)`).
- Repeated null-checks along a navigation chain (`if (a && a.getB() && a.getB().getC())`).

## Trade-offs, limits & counter-arguments
- **Middle Man bloat**: strict LoD enforcement inflates classes with forwarding methods that add noise and shallow indirection (Fowler's *Remove Middle Man*; Ousterhout's critique of pass-through methods, *APOSD* ch. 7).
- **Fluent interfaces & builders**: `query.where(...).orderBy(...).limit(10)` chains dots deliberately; counting dots mechanically produces false positives. See [principle-conflicts.md](./principle-conflicts.md#2-law-of-demeter-vs-fluent-apis--data-structures).
- **Data-oriented & functional code**: in functional or data-oriented styles (where data and functions are intentionally separated), "Ask" is normal — functions inspect immutable records and return new values. Tell-Don't-Ask is an OO encapsulation heuristic, not a universal law across paradigms *(author's synthesis)*.
- **Read models / views**: serialization, logging, and UI presentation legitimately query object state without mutating it.

## Example
```ts
// BAD: Law of Demeter violation + "Ask, Don't Tell" (paperboy & wallet)
function chargeCustomer(customer: Customer, amount: Money): void {
  const wallet = customer.getWallet();
  if (wallet.getBalance().isLessThan(amount)) {
    throw new InsufficientFundsError();
  }
  wallet.deduct(amount);
}

// GOOD: Tell, Don't Ask — caller talks only to its friend (Customer)
class Customer {
  constructor(private wallet: Wallet) {}

  pay(amount: Money): void {
    this.wallet.withdraw(amount); // Wallet enforces balance invariant
  }
}

function chargeCustomer(customer: Customer, amount: Money): void {
  customer.pay(amount);
}
```
```ts
// ACCEPTABLE: fluent collection pipeline & plain data-structure navigation (not LoD violations)
const activeEmails = users
  .filter(u => u.active)
  .map(u => u.contact.email);
```

## Language notes
- **JavaScript / TypeScript**: optional chaining (`a?.b?.c?.d`) makes deep navigation syntactically easy, which can mask LoD violations on domain objects; distinguish plain JSON/DTO access (fine) from navigating service/domain objects (smell). Array methods (`.filter().map()`) are idiomatic pipelines, not train wrecks.
- **Go**: structs are often plain data containers with exported fields; navigating config or DTO structs is idiomatic. However, embedding structs exposes inner methods directly (which can look like LoD compliance while actually leaking the embedded type's full API).
- **Rust**: iterator chains (`.iter().filter(...).map(...).collect()`) and `Option`/`Result` combinators (`.and_then().map_or()`) are idiomatic value transformations, not LoD violations. Ownership/borrowing naturally discourages reaching into another struct's mutable internals.
- **Python**: `@property` hides whether an attribute is computed or stored, making Hide Delegate cleaner; however, duck typing makes deep attribute chains (`obj.a.b.c`) brittle when intermediate types change.
- **PHP**: nullsafe operator (`$a?->b()?->c()`) has the same trade-off as JS optional chaining; fluent builders (e.g. query builders) are common and should not be flagged as train wrecks.

## Related topics
- [coupling.md](./coupling.md) — LoD directly limits structural coupling.
- [cohesion.md](./cohesion.md) — moving behavior to the object that owns the data increases cohesion.
- [principle-conflicts.md](./principle-conflicts.md#2-law-of-demeter-vs-fluent-apis--data-structures) — when dot-chaining is acceptable.
- [deep-modules-and-complexity.md](./deep-modules-and-complexity.md) — pass-through methods (Middle Man) as shallow-module complexity.
- [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md) — Message Chains, Feature Envy, Middle Man.

## Skill seeds
### Candidate rules
- Do not chain method calls across multiple behavioral objects (`a.getB().getC().doX()`); move the operation onto `A` or `B`, or pass the needed collaborator directly.
- When code queries an object's state solely to decide how to mutate that same object, move the decision into a method on the object (Tell, Don't Ask).
- Do not flag plain data-structure traversal (DTOs, configs, JSON), fluent builders, or collection/iterator pipelines as Law of Demeter violations.
- Do not fix a Law of Demeter violation by adding trivial pass-through getters (`getCustomerAddressZip()`); expose a meaningful domain operation instead.
- If a test requires chaining mocks (`mockA.getB().getC()`), treat it as a design smell in the production code rather than adding deeper mock chains.

### Review checklist
- Does the code navigate through more than one behavioral object to read or mutate state?
- Is a caller pulling fields out of an object to make a decision that belongs inside that object?
- Did fixing a message chain introduce a Middle Man class full of one-line forwarding methods?
- Are chained calls operating on a fluent API, value pipeline, or plain data structure (acceptable), or reaching across encapsulated domain/service objects (violation)?

### Conflicts / tensions
- LoD vs. fluent APIs and data structures → [principle-conflicts.md](./principle-conflicts.md#2-law-of-demeter-vs-fluent-apis--data-structures)
- Hide Delegate (LoD) vs. Remove Middle Man (avoiding shallow pass-through wrappers) → [deep-modules-and-complexity.md](./deep-modules-and-complexity.md)

## References
- Lieberherr, K. J., Holland, I. M., Riel, A. J. "Object-Oriented Programming: An Objective Sense of Style." *OOPSLA '88 Proceedings*, pp. 323–334, 1988. https://doi.org/10.1145/62083.62113
- Lieberherr, K. J., Holland, I. M. "Assuring Good Style for Object-Oriented Programs." *IEEE Software* 6(5):38–48, 1989. https://doi.org/10.1109/52.35588
- Hunt, A., Thomas, D. *The Pragmatic Programmer.* Addison-Wesley, 1999 (ch. 5); 20th Anniversary ed., 2019 (Topic 29).
- Hunt, A., Thomas, D. "The Art of Enbugging." *IEEE Software* 20(1):10–11, 2003. https://doi.org/10.1109/MS.2003.1159022
- Martin, R. C. *Clean Code.* Prentice Hall, 2008 (ch. 6 "Objects and Data Structures").
- Fowler, M. *Refactoring*, 2nd ed. Addison-Wesley, 2018 (ch. 3 "Bad Smells in Code", ch. 7 "Hide Delegate" / "Remove Middle Man").
- Fowler, M. "TellDontAsk." martinfowler.com bliki, 2013. https://martinfowler.com/bliki/TellDontAsk.html
- Fowler, M. "Mocks Aren't Stubs." martinfowler.com, 2007. https://martinfowler.com/articles/mocksArentStubs.html
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021 (ch. 7 "Different Layer, Different Abstraction").
