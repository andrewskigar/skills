# Naming

> Names are the most pervasive form of documentation in code: every variable, function, type and module name is read far more often than it is written. Three canonical sources converge on the same core idea — a name should create a precise, accurate image of what the entity is or does, in the vocabulary of the reader — while differing on length, encoding conventions and how much a name should carry versus a comment. McConnell (*Code Complete*, ch. 11) grounds naming in empirical studies and conventions; Martin (*Clean Code*, ch. 2) gives a list of crisp rules; Ousterhout (*A Philosophy of Software Design*, ch. 14) frames naming as a design signal: if a good name is hard to find, the design is probably muddled.

## Origin & definitions

- **McConnell, *Code Complete* 2nd ed., ch. 11 "The Power of Variable Names".** Sections cover: considerations in choosing good names (11.1), naming specific types of data — loop indexes, status variables, temporaries, booleans, enums, constants (11.2), the power of naming conventions (11.3), informal naming conventions (11.4), standardized prefixes (11.5), creating short names that are readable (11.6), and kinds of names to avoid (11.7). The central criterion: a name should fully and accurately describe the entity it represents; a useful test is to state in words what the variable represents and use that statement (normalised) as the name. McConnell also says names should be problem-oriented ("what" rather than "how") and reports studies suggesting that moderate name lengths (roughly 10–16 characters on average) are associated with less debugging effort than very short or very long names (ch. 11.1). Routine naming is covered separately in ch. 7.3 "Good Routine Names".
- **Martin, *Clean Code*, ch. 2 "Meaningful Names"** (the chapter is credited to Tim Ottinger in the book). Section headings include: Use Intention-Revealing Names; Avoid Disinformation; Make Meaningful Distinctions; Use Pronounceable Names; Use Searchable Names; Avoid Encodings (Hungarian notation, member prefixes, interface/implementation prefixes); Avoid Mental Mapping; Class Names (nouns); Method Names (verbs); Don't Be Cute; Pick One Word per Concept; Don't Pun; Use Solution Domain Names; Use Problem Domain Names; Add Meaningful Context; Don't Add Gratuitous Context.
- **Ousterhout, *A Philosophy of Software Design* (APOSD), ch. 14 "Choosing Names".** Good names are a form of documentation and reduce the need for comments. Names should be *precise* (a vague name like `result`, `count`, `data` admits many interpretations) and *consistent* (the same name always means the same thing, and is never used for anything else). Ousterhout argues that difficulty finding a precise, intuitive name is a red flag that the underlying entity may not have a clean design (ch. 14; also listed among the book's red flags as "Hard to Pick Name"). The chapter includes a sidebar disagreeing with the Go community's preference for very short names (ch. 14).

## Why it matters

- Readers form a mental model from names before they read bodies; a wrong or vague name produces wrong models and bugs (Ousterhout ch. 14 recounts a bug caused by the same name being used for two different kinds of block numbers).
- Names are the primary search keys in a codebase: single-letter or generic names are unsearchable (Clean Code ch. 2 "Use Searchable Names").
- Good names reduce the need for explanatory comments (Code Complete ch. 32.2 "Programming Style as Documentation"; APOSD ch. 14).
- Consistent vocabulary lowers cognitive load: a reader who learns that `fetch` means remote I/O can rely on that everywhere (Clean Code ch. 2 "Pick One Word per Concept"; APOSD ch. 14 and ch. 17 "Consistency").

## Heuristics / actionable rules

**Content**
1. Name for *what* the thing is or *why* it exists, not *how* it is computed (Code Complete ch. 11.1; Clean Code ch. 2 "Use Intention-Revealing Names").
2. Be precise: avoid generic names (`data`, `info`, `tmp`, `result`, `value`, `manager`, `handle`) unless the scope is a few lines and meaning is obvious (APOSD ch. 14; Code Complete ch. 11.2 on temporaries).
3. Include units or qualifiers when they carry meaning: `timeoutMs`, `priceCents`, `widthPx` *(author's synthesis, consistent with Code Complete ch. 11.1 "fully and accurately describe")*.
4. Booleans read as predicates: `isEnabled`, `hasChildren`, `done`, avoid negatives such as `notFound` that produce double negatives (Code Complete ch. 11.2 "Naming Boolean Variables").
5. Put computed-value qualifiers (Total, Sum, Max, Min, Count, Avg) consistently — McConnell recommends putting them at the end (`revenueTotal`, `revenueAverage`) (Code Complete ch. 11.1).
6. Use opposites precisely and consistently: begin/end, first/last, min/max, open/close, source/target (Code Complete ch. 11.1).

**Form by kind of entity**
7. Classes/types: nouns or noun phrases (`Customer`, `AddressParser`); avoid vague suffixes `Manager`, `Processor`, `Data`, `Info` (Clean Code ch. 2 "Class Names").
8. Functions/methods: verbs or verb phrases for commands (`save`, `deletePage`), and names that describe the returned value for queries (`total()`, `isValid()`) (Clean Code ch. 2 "Method Names"; Code Complete ch. 7.3 — for a function, use a description of the return value; for a procedure, a strong verb followed by an object).
9. Avoid meaningless verbs in routine names: `handleCalculation`, `processInput`, `doStuff` (Code Complete ch. 7.3).
10. Name length proportional to scope: short names are fine for loop indices and tiny scopes; long-lived, widely-visible names need full descriptiveness (Code Complete ch. 11.1, scope discussion; Clean Code ch. 2 "Use Searchable Names": the length of a name should correspond to the size of its scope).

**Distinctions and vocabulary**
11. Make meaningful distinctions: `a1/a2`, `ProductInfo` vs `ProductData`, `getAccount` vs `getAccountInfo` give no clue to the difference (Clean Code ch. 2).
12. One word per concept; don't use `fetch`, `retrieve` and `get` for the same operation across a codebase (Clean Code ch. 2), and don't pun — don't use one word for two different concepts (Clean Code ch. 2 "Don't Pun"; APOSD ch. 14 "Use names consistently").
13. Use problem-domain names for domain concepts and solution-domain names (`Queue`, `Visitor`, `JobQueue`) for technical concepts (Clean Code ch. 2). This aligns with Evans's *Ubiquitous Language* (*Domain-Driven Design*, ch. 2).
14. Avoid disinformation: don't call something `accountList` if it is not a list; avoid names differing in small ways (`XYZControllerForEfficientHandlingOfStrings` vs `...StorageOfStrings`); avoid lowercase `l` and uppercase `O` as names (Clean Code ch. 2).
15. Avoid encodings: no Hungarian notation, no `m_` member prefixes, no `I` prefix for interfaces in languages with good tooling (Clean Code ch. 2 "Avoid Encodings"). McConnell is more tolerant of *standardized* prefixes (e.g. semantic prefixes like UDT abbreviations) when a team adopts them consistently (Code Complete ch. 11.5) — a genuine disagreement.
16. Avoid cute/jokey names, homonyms, misspellings, names that differ only by capitalization or numerals (Clean Code ch. 2 "Don't Be Cute"; Code Complete ch. 11.7 "Kinds of Names to Avoid").
17. Abbreviate consistently, if at all; never abbreviate by removing one character; make abbreviations pronounceable; document project-wide abbreviations (Code Complete ch. 11.6).
18. Add context through structure (a class, module or namespace) rather than prefixes; don't add gratuitous context such as a product prefix on every class (Clean Code ch. 2 "Add Meaningful Context"/"Don't Add Gratuitous Context").

**Design signal**
19. If you cannot find a short, precise name, reconsider the design: the entity may be doing several things or have an unclear purpose (APOSD ch. 14; Fowler, *Refactoring* 2nd ed., ch. 3 "Mysterious Name": a struggle to name something is often a sign of a deeper design malaise).

## Smells & violations

- **Mysterious Name** (Refactoring 2nd ed., ch. 3): names that do not communicate what a function/variable/class does. Refactorings: Change Function Declaration, Rename Variable, Rename Field.
- Generic names in broad scopes: `data`, `obj`, `item`, `list`, `x`, `flag`, `status`.
- Names contradicting behaviour: `getX()` that performs I/O or mutation; `isValid()` that throws; `list` that is a `Set`.
- Numbered names: `user1`, `user2`, `handler2`, `newFoo`, `fooNew`.
- Synonym sprawl: `fetchUser`, `getCustomer`, `loadClient` meaning the same thing.
- Type-encoding: `strName`, `iCount`, `arrItems`, `IUserService` (where language idiom does not require it).
- Negative booleans: `isNotDisabled`, `noErrors = false`.
- A name needing a comment to explain it (`int d; // elapsed time in days`) — the classic Clean Code ch. 2 example; prefer `elapsedTimeInDays`.

## Trade-offs, limits & counter-arguments

- **Length.** Clean Code and McConnell favour descriptive names; the Go community favours short names for local variables, with longer names for things used far from their declaration (Effective Go "Names"; Go Code Review Comments "Variable Names"). Ousterhout disagrees with very short names except for tiny scopes, arguing that readability depends on the distance between declaration and use and on precision (APOSD ch. 14 sidebar). Reconciliation: tie name length to scope and distance-to-declaration *(author's synthesis)*.
- **Conventions vs encodings.** McConnell supports standardized naming conventions/prefixes as team-wide discipline (Code Complete ch. 11.3–11.5); Martin rejects type encodings as noise that modern IDEs make obsolete. Language idioms override both (e.g. `I` prefix in C#, `_` for private in Python).
- **Names cannot carry everything.** Ousterhout argues names can't replace interface comments; units, invariants, and why-information belong in comments (APOSD ch. 13–14). Clean Code tends to push more into names. See [comments-and-documentation.md](comments-and-documentation.md).
- **Very long names** (`AbstractSingletonProxyFactoryBean`-style) can become noise; if a name needs many words, the entity may need splitting *(author's synthesis, consistent with APOSD ch. 14 red flag)*.

## Example

```ts
// Bad: vague, encoded, inconsistent, unit-less
function proc(d: any[], f: boolean): number {
  let tmp = 0;
  for (const x of d) if (!f || x.s === 1) tmp += x.amt;
  return tmp;
}
const lst = fetchUsr(id);      // "fetch" here...
const cust = getCustomer(id);  // ..."get" there, same operation

// Good: intention-revealing, consistent vocabulary, units in name
function totalPaidAmountCents(invoices: Invoice[], paidOnly: boolean): number { ... }
// Better still: remove the flag argument (see functions-and-methods.md)
function totalAmountCents(invoices: Invoice[]): number { ... }
const paidTotalCents = totalAmountCents(invoices.filter(isPaid));
const user = getUser(id);
const customer = getCustomer(id);
```

## Language notes

- **Go**: MixedCaps; exported identifiers start with an uppercase letter; short local names (`i`, `r`, `buf`) are idiomatic; package name is part of the qualified name, so avoid stutter (`bufio.Reader`, not `bufio.BufReader`); getters omit `Get` (`Owner()`, `SetOwner()`); one-method interfaces use the `-er` suffix (`Reader`, `Stringer`) (Effective Go, "Names", "Package names", "Getters", "Interface names").
- **Python**: `snake_case` for functions/variables, `CapWords` for classes, `UPPER_CASE` for constants, leading underscore for internal names; avoid `l`, `O`, `I` as single-character names (PEP 8, "Naming Conventions").
- **Rust**: `snake_case` for functions/variables/modules, `UpperCamelCase` for types/traits, `SCREAMING_SNAKE_CASE` for constants; conversion methods follow `as_` (cheap borrow), `to_` (expensive), `into_` (consuming); getters usually omit `get_` (Rust API Guidelines, "Naming" C-CASE, C-CONV, C-GETTER).
- **PHP**: PSR-1 requires `StudlyCaps` class names, `camelCase` method names, and `UPPER_CASE` class constants; property naming is left to the project but should be consistent (PSR-1 §3–4).
- **JavaScript/TypeScript**: `camelCase` for variables/functions, `PascalCase` for classes/constructors and types, `UPPER_SNAKE` commonly for module-level constants (community convention; MDN uses these throughout). Avoid `I`-prefixed interfaces in TypeScript — common convention, not an official rule *(label: convention)*.

## Related topics

- [functions-and-methods.md](functions-and-methods.md) — routine names, flag arguments
- [comments-and-documentation.md](comments-and-documentation.md) — what names can't say
- [code-smells-and-refactoring.md](code-smells-and-refactoring.md) — Mysterious Name smell
- [separation-of-concerns-and-information-hiding.md](separation-of-concerns-and-information-hiding.md) — hard-to-name modules as a design signal

## Skill seeds

### Candidate rules
- Name variables and fields for what they represent in the problem domain, not for their type or how they are computed.
- Do not introduce names `data`, `info`, `tmp`, `obj`, `val`, `result`, `item`, `manager`, `helper`, `util` at scopes wider than a few lines.
- Name boolean variables and functions as positive predicates (`is…`, `has…`, `can…`, `should…`).
- Name commands with verb phrases and queries with a description of the returned value.
- Include units in names of numeric quantities whose unit is not otherwise typed (`Ms`, `Seconds`, `Bytes`, `Cents`).
- Use one term per concept across the codebase; before adding a name, search for existing synonyms and reuse the established term.
- Never reuse a name for a different concept in the same codebase.
- Follow the target language's official naming convention (PEP 8, PSR-1, Effective Go, Rust API Guidelines) over any general rule here.
- Do not add type or scope encodings (`str`, `m_`, `I`) unless the language/framework convention requires them.
- Scale name length to scope: short names only for tiny scopes; descriptive names for anything exported or long-lived.
- If no precise name can be found for a function or class, flag it for design review rather than settling on a vague name.

### Review checklist
- Can you tell what each identifier represents without reading its definition?
- Does any name contradict what the code actually does (side effects in `get`/`is`, wrong collection type)?
- Is the same concept named the same way everywhere in the change?
- Are there numbered or near-duplicate names (`x1`, `x2`, `newFoo`)?
- Do numeric names carry units where types don't?
- Are boolean names positive predicates?
- Does any name require a comment to explain its meaning?
- Do names follow the language's official convention?

### Conflicts / tensions
- Descriptive length vs Go's short-name idiom — resolve by scope/distance (see Language notes).
- Names vs comments: Clean Code pushes meaning into names; Ousterhout says names alone can't document interfaces ([comments-and-documentation.md](comments-and-documentation.md)).
- Extracting many small functions multiplies the number of names to invent and remember ([functions-and-methods.md](functions-and-methods.md)).
- Team standardized prefixes (McConnell) vs "avoid encodings" (Martin).

## References

- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004. Ch. 7.3 "Good Routine Names"; ch. 11 "The Power of Variable Names"; ch. 32.2.
- Martin, R. C. *Clean Code: A Handbook of Agile Software Craftsmanship*. Prentice Hall, 2008. Ch. 2 "Meaningful Names".
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021. Ch. 14 "Choosing Names"; ch. 17 "Consistency".
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018. Ch. 3 "Bad Smells in Code" (Mysterious Name).
- Evans, E. *Domain-Driven Design*. Addison-Wesley, 2003. Ch. 2 "Communication and the Use of Language".
- The Go Authors. "Effective Go." https://go.dev/doc/effective_go
- The Go Authors. "Go Code Review Comments." https://go.dev/wiki/CodeReviewComments
- van Rossum, G., Warsaw, B., Coghlan, N. "PEP 8 – Style Guide for Python Code." https://peps.python.org/pep-0008/
- Rust Project. "Rust API Guidelines – Naming." https://rust-lang.github.io/api-guidelines/naming.html
- PHP-FIG. "PSR-1: Basic Coding Standard." https://www.php-fig.org/psr/psr-1/
