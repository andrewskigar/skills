# Type-Driven Design & Boundary Parsing ("Parse, Don't Validate")

> Type-driven design encodes domain invariants directly in data structures so invalid states cannot be constructed, while boundary parsing ("Parse, don't validate") converts untrusted external input into those refined types once at the system edge. Together, they eliminate redundant defensive checks inside core logic and shift entire classes of runtime bugs into compile-time or boundary errors.

## Origin & definitions
- **"Make illegal states unrepresentable"** was popularized by Yaron Minsky in his "Effective ML" lecture (Harvard, 2010) and Jane Street Tech Blog (2011) *(well-known practitioner talk/essay)*, building on algebraic data types (sum and product types) and Bertrand Meyer's class invariants (*Object-Oriented Software Construction*, 2nd ed., ch. 11). The principle states that data types should model the exact set of valid domain states—excluding contradictory combinations structurally rather than relying on runtime checks.
- **"Parse, don't validate"** was formulated by Alexis King in "Parse, don't validate" (November 2019, `https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/`) *(well-known practitioner essay)*. King contrasts:
  - **Validation:** checks a predicate on weakly typed data (e.g., `string` or `T[]`), throws or returns a `boolean`, and *discards the proof*—forcing downstream functions to either trust an invisible precondition or re-validate repeatedly.
  - **Parsing:** consumes unstructured input and returns a *more precise type* (e.g., `EmailAddress`, `NonEmptyList<T>`, `PositiveMoney`) that preserves the proof in the type system so downstream code becomes total and check-free.
- Connects directly to McConnell's **barricade** pattern (*Code Complete*, 2nd ed., ch. 8.5), Evans's **Value Objects** (*Domain-Driven Design*, ch. 5), and Ousterhout's **define errors out of existence** (*A Philosophy of Software Design*, ch. 10).

## Why it matters
- **Eliminates shotgun defensive checks:** Instead of repeating `if (!email || !email.includes('@'))` in five internal services, the boundary parses raw JSON/HTTP input into an `Email` once; internal functions accept `Email` and never worry about malformed strings.
- **Eliminates contradictory boolean-flag states:** A struct with `{ isLoading: boolean; data: T | null; error: Error | null }` allows $2^3 = 8$ combinations when only 3–4 are legal (e.g., `isLoading: true` and `error: Error` simultaneously). A discriminated union / sum type makes illegal combinations unconstructible.
- **Turns partial functions into total functions:** Narrowing the input type lets internal functions succeed for *every* possible value of their input type, reducing error paths and cognitive load.

## Heuristics / actionable rules
- **Parse once at untrusted boundaries (the barricade):** Convert HTTP payloads, CLI flags, env vars, DB rows, and third-party webhook JSON into validated domain types (Value Objects, enums, sum types) immediately at the edge (McConnell, *Code Complete* ch. 8.5; King 2019).
- **Replace correlated boolean/nullable fields with sum types:** Whenever two or more fields are only valid in specific combinations (e.g., `status === 'shipped'` implies `trackingNumber !== null`), model them as a tagged union / algebraic `enum` where each variant carries only its own fields (Minsky 2011).
- **Preserve invariants in constructors:** Make Value Object / refined-type fields private or read-only, and enforce invariants in a single factory/constructor (`parse` / `tryFrom` / `create`) so no invalid instance can exist.
- **Trust parsed types inside the domain core:** Avoid re-validating an already-parsed `Email` or `NonEmptyArray` inside internal helpers; keep defensive checks at the barricade.

## Smells & violations
- **Shotgun validation:** The same `if (x == null || x.trim() === '')` guard copy-pasted across controller, service, and repository layers.
- **Boolean-flag state bags:** `{ isPending, isPaid, isRefunded, refundReason? }` where callers must remember which combinations are legal.
- **Primitive Obsession across boundaries:** Passing `(userId: string, orgId: string, amount: number, currency: string)` where arguments can be swapped silently without a type error.
- **Validator functions returning `void` / `boolean`:** `validateOrder(raw)` followed by downstream code that still takes `raw: RawOrder` with optional fields.

## Trade-offs, limits & counter-arguments
- **Over-modeling internal glue:** Wrapping every local loop counter or private helper string in a nominal newtype creates ceremony without preventing real bugs. Reserve refined types for domain concepts with invariants, cross-module boundaries, or easily confused primitives (IDs, units, currencies) *(author's synthesis)*.
- **Dynamic languages:** Without a static type checker, parsing still pays off via runtime Value Objects / frozen dataclasses / schema parsers (Pydantic, Zod), though compile-time exhaustiveness requires static tooling (TypeScript, mypy/pyright, PHPStan/Psalm).
- **Schema evolution at wire edges:** Strict parsing at boundaries must still be designed intentionally for additive fields (e.g., ignoring unknown JSON fields when forward compatibility is required) *(author's synthesis)*.

## Example
```ts
// Bad: 8+ possible combinations of flags/nulls, repeated runtime guards downstream
interface RequestState<T> {
  isLoading: boolean;
  data: T | null;
  error: Error | null;
}

// Good: illegal states are unrepresentable; each variant carries only valid fields
type RequestState<T> =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; data: T }
  | { kind: 'failure'; error: Error };

// Parse at the boundary (returns refined type, not boolean):
type Email = string & { readonly __brand: 'Email' };
function parseEmail(raw: string): Email {
  const normalized = raw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error(`Invalid email: ${raw}`);
  }
  return normalized as Email;
}
```

## Language notes
- **Rust:** Algebraic `enum`s with variant payloads, newtypes (`struct UserId(Uuid);`), `TryFrom` / `FromStr`, and exhaustive `match` make both principles idiomatic at zero runtime cost.
- **TypeScript / JavaScript:** Discriminated unions with exhaustive `never` checks, branded types (`string & { readonly __brand: ... }`), and boundary schema parsers (e.g., Zod/Valibot) returning narrowed types instead of `boolean`.
- **PHP:** PHP 8.1+ backed/unit `enum`s and PHP 8.2+ `final readonly class` Value Objects with named constructors (`Email::fromString(...)`) enforce invariants at construction; PHPStan/Psalm add static checking.
- **Python:** `@dataclass(frozen=True)` Value Objects with `__post_init__`, union types (`Idle | Loading | Success[T] | Failure`) with `match` (PEP 634), and boundary parsers (e.g., Pydantic) that produce typed domain objects.
- **Go:** Unexported-field structs with `NewX(...) (X, error)` constructors enforce invariants; Go lacks native sum types, so use unexported marker-method interfaces (sealed interface pattern) or clear struct separation when modeling mutually exclusive variants.

## Related topics
- [immutability.md](./immutability.md), [deep-modules-and-complexity.md](./deep-modules-and-complexity.md)
- [../foundations/error-handling.md](../foundations/error-handling.md), [../foundations/code-smells-and-refactoring.md](../foundations/code-smells-and-refactoring.md)
- [../patterns/value-object.md](../patterns/value-object.md), [../patterns/state.md](../patterns/state.md), [../patterns/null-object.md](../patterns/null-object.md)

## Skill seeds
### Candidate rules
- Parse untrusted external input into typed domain values once at the boundary; avoid repeating defensive validation deep inside internal helpers.
- Replace correlated boolean flags and nullable field bags with discriminated unions / algebraic enums so illegal states cannot be represented.
- Return refined types (or `Result`/typed errors) from boundary parsers instead of `boolean` validators that discard proof.
- Wrap easily confused primitives (IDs, money, units, emails) in Value Objects or newtypes at module boundaries.

### Review checklist
- Are untrusted inputs parsed into domain types at the edge, or are raw strings/dicts/null checks leaking into core business logic?
- Do any structs/interfaces use multiple booleans or nullable fields that permit impossible state combinations?
- Does every Value Object enforce its invariants at construction?

### Conflicts / tensions
- **Type precision vs. KISS:** Over-wrapping trivial local primitives adds noise; apply refined types at domain concepts and module boundaries ([principle-conflicts.md](./principle-conflicts.md)).

## References
- Evans, E. *Domain-Driven Design: Tackling Complexity in the Heart of Software.* Addison-Wesley, 2003 (ch. 5 "Value Objects").
- King, A. "Parse, don't validate." November 2019. https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/ *(practitioner essay)*
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004 (ch. 8.5 "Barricade Your Program to Contain the Damage Caused by Errors").
- Meyer, B. *Object-Oriented Software Construction*, 2nd ed. Prentice Hall, 1997 (ch. 11 "Design by Contract").
- Minsky, Y. "Effective ML" (Harvard lecture, 2010) / "Make illegal states unrepresentable," Jane Street Tech Blog, 2011 *(practitioner talk/essay)*.
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021 (ch. 10 "Define Errors Out Of Existence").
