# Evolution & Backward Compatibility

> Software that lives in production must change while older clients, stored data, and rolling deployments are still running. Designing additive-first contracts, applying Expand-and-Contract for breaking changes, anticipating Hyrum's Law, balancing wire-edge strictness with forward compatibility, and running disciplined deprecations let systems evolve without coordinated "big bang" cutovers.

## Origin & definitions
- **Hyrum's Law:** Formulated by Hyrum Wright and documented in Titus Winters, Tom Manshreck, and Hyrum Wright, *Software Engineering at Google* (2020, ch. 1 "What Is Software Engineering?"): *"With a sufficient number of users of an API, it does not matter what you promise in the contract: all observable behaviors of your system will be depended on by somebody."* Implementation details—iteration order, error message text, timing, or quirks—become implicit contract once consumers can observe them.
- **Deprecation as engineering (Winters et al.):** *Software Engineering at Google* (2020, ch. 15 "Deprecation") frames deprecation not as a passive doc note, but as an active lifecycle—providing a clear replacement, emitting actionable warnings, measuring/migrating consumers (ideally with automated tooling), and only then removing the obsolete interface.
- **Robustness Principle (Postel's Law) vs. RFC 9413:** Jon Postel stated in RFC 761 (1980) and RFC 793 (1981): *"be conservative in what you do, be liberal in what you accept from others."* Decades of internet protocol experience revealed a critical downside: silently accepting malformed inputs causes **protocol ossification** and security/interoperability divergence. Martin Thomson and David Schinazi's IAB document **RFC 9413** (*Maintaining Robust Protocols*, June 2023) argues that protocols remain robust through active maintenance, clear extension points, and rejecting invalid inputs rather than silently tolerating errors.
- **Parallel Change (Expand-and-Contract):** Cataloged by Martin Fowler ("ParallelChange," 2014) and grounded in evolutionary database design by Pramod Sadalage and Martin Fowler ("Evolutionary Database Design," 2003) and Scott W. Ambler and Pramod J. Sadalage (*Refactoring Databases*, 2006). Breaking structural changes (renaming a column, splitting a field, changing an API signature) are split into three backward-compatible phases:
  1. **Expand:** Add the new schema/API alongside the old one and keep both synchronized (dual-write / backfill / compatibility shim).
  2. **Migrate:** Move all readers, writers, and callers to the new form while both remain valid.
  3. **Contract:** Remove the obsolete structure and compatibility glue once telemetry confirms zero remaining usage.
- **Forward & backward compatibility (Kleppmann):** *Designing Data-Intensive Applications* (2017, ch. 4 "Encoding and Evolution") distinguishes **backward compatibility** (newer code reads data written by older code) from **forward compatibility** (older code reads data written by newer code)—both of which are required simultaneously during zero-downtime rolling upgrades.

## Why it matters
- **Enables zero-downtime rolling deployments:** During a deploy, old and new versions of services run side by side against the same database, queues, and clients. An in-place column rename or required-field change breaks half the fleet immediately (Ambler & Sadalage 2006; Kleppmann 2017, ch. 4).
- **Eliminates coordinated "flag day" releases:** Additive changes and Expand-and-Contract let producers and consumers deploy independently on their own schedules instead of synchronizing every downstream team.
- **Reduces surprise breakage at scale:** Recognizing Hyrum's Law pushes engineers to keep public surfaces small, hide accidental details (like map ordering or raw internal exceptions), and treat observable changes as compatibility risks (Winters et al. 2020, ch. 1).
- **Prevents permanent compatibility debt:** Without deprecation discipline and a Contract phase, "temporary" compatibility shims accumulate indefinitely and bloat the codebase.

## Heuristics / actionable rules
- **Default to additive-first changes:** Prefer adding new optional fields, new enum variants (where clients handle unknown values), or new endpoints/methods over mutating or removing existing ones. New fields in requests/schemas must have safe defaults so older callers continue working.
- **Use Expand-and-Contract for breaking renames, type changes, or removals:** Never rename a live DB column, queue field, or public API property in a single deploy. Expand (add new + dual-write/backfill), migrate all readers/callers, verify zero usage, then contract in a later release (Fowler 2014; Ambler & Sadalage 2006).
- **Shrink observable surface area to blunt Hyrum's Law:** Export only what callers need, return explicit DTOs instead of raw ORM/DB models, avoid leaking internal error strings as machine contracts (use stable error codes), and do not guarantee incidental ordering unless specified (Winters et al. 2020, ch. 1).
- **Separate strict validation from forward-compatible extension handling at wire edges:** Following RFC 9413, validate known fields strictly and reject malformed values loudly—do not silently coerce garbage. Simultaneously, explicitly design extension points: ignore unknown additive fields on JSON/protobuf payloads when rolling-upgrade forward compatibility is needed, and reserve strict rejection of unknown fields for security-sensitive or closed-schema endpoints *(author's synthesis)*.
- **Follow a complete deprecation lifecycle:** Every deprecation should include (1) a documented replacement, (2) a machine-visible signal (compiler/runtime warning, HTTP `Deprecation`/`Sunset` header, linter rule), (3) usage tracking, and (4) an explicit removal milestone—never leave deprecated APIs unmonitored forever (Winters et al. 2020, ch. 15).
- **Never reuse removed field names, protobuf tag numbers, or enum values:** Reserve retired identifiers so old serialized payloads or cached messages are never silently misinterpreted as new semantics (Kleppmann 2017, ch. 4).

## Smells & violations
- **Big-bang in-place schema migration:** `ALTER TABLE users RENAME COLUMN name TO full_name` or `DROP COLUMN` deployed in the same release as the application code that stops reading the old column.
- **Leaking internal models on public boundaries:** Serializing database entities or internal structs directly as API JSON so every internal refactor becomes a breaking wire change.
- **Silent coercion of invalid input (misapplied Postel's Law):** Accepting `"true"`, `1`, `"yes"`, and `""` interchangeably for a boolean field, masking client bugs and locking the server into undocumented parsing quirks (Thomson & Schinazi, RFC 9413).
- **Breaking meaning without changing shape:** Keeping a field name (`amount`) identical while changing its units from dollars to cents, or changing a timestamp from local time to UTC.
- **Zombie deprecations:** Marking a method `@deprecated` with no replacement, no timeline, and no removal tracking, or removing a public API without any deprecation window.
- **Breaking implicit contracts casually:** Changing pagination sort order, HTTP status codes, or error code strings that clients rely on without versioning or migration notice.

## Trade-offs, limits & counter-arguments
- **Expand-and-Contract multiplies deployment steps:** Splitting one rename into three releases adds short-term dual-write complexity and migration code. For strictly internal, single-repo code with atomic compilation and no persisted data, refactor directly in one commit; reserve Expand-and-Contract for persisted schemas, queues, published libraries, and cross-service APIs *(author's synthesis)*.
- **Strictness vs. forward compatibility:** Rejecting unknown fields catches client typos (e.g., `emial` instead of `email`) immediately, whereas ignoring unknown fields lets older consumers survive additive rolling upgrades. Pick per boundary—strict on user-authored config/write commands, tolerant of unknown fields on versioned event/read payloads—and document the policy explicitly (RFC 9413; Kleppmann 2017, ch. 4).
- **Backward compatibility forever causes stagnation:** Over-committing to never breaking anything traps a system under decades of workarounds. Clear major-version boundaries, automated codemods, and bounded deprecation windows balance stability with long-term health (Winters et al. 2020, ch. 15).

## Example
```sql
-- Bad: single-step breaking rename breaks running app instances mid-deploy
ALTER TABLE orders RENAME COLUMN total_cents TO amount_cents;
```

```sql
-- Good: Expand-and-Contract across three independent deployments
-- Phase 1 (Expand): add new nullable column; app dual-writes both columns & backfills old rows
ALTER TABLE orders ADD COLUMN amount_cents BIGINT NULL;
-- (Backfill existing rows in batches; deploy app writing both total_cents and amount_cents)

-- Phase 2 (Migrate): deploy app reading amount_cents (falling back if needed) and writing amount_cents;
-- enforce NOT NULL once backfill completes and all writers are upgraded
ALTER TABLE orders ALTER COLUMN amount_cents SET NOT NULL;

-- Phase 3 (Contract): in a subsequent release, after zero readers reference total_cents
ALTER TABLE orders DROP COLUMN total_cents;
```

```ts
// Wire-edge validation vs. forward compatibility (RFC 9413 + boundary parsing):
// Bad (misapplied Postel's Law): silently coerces invalid known fields, hiding client bugs
function parseQuantityBad(raw: Record<string, unknown>): number {
  const n = Number(raw.quantity ?? raw.qty ?? 1); // silently turns garbage into NaN or defaults
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1;
}

// Good: validate known fields strictly, while explicitly allowing unknown additive fields
// on versioned event/read payloads so older consumers survive rolling upgrades
interface OrderEvent {
  readonly orderId: string;
  readonly quantity: number;
}

function parseOrderEvent(raw: Record<string, unknown>): OrderEvent {
  if (typeof raw.orderId !== 'string' || raw.orderId.trim() === '') {
    throw new Error('Invalid orderId: expected non-empty string');
  }
  if (typeof raw.quantity !== 'number' || !Number.isInteger(raw.quantity) || raw.quantity <= 0) {
    throw new Error('Invalid quantity: expected positive integer');
  }
  // Unknown additive fields (e.g., future `discountCode`) are intentionally ignored here;
  // for closed-schema write/config APIs, reject unknown keys explicitly instead.
  return { orderId: raw.orderId, quantity: raw.quantity };
}
```

## Language notes
- **PHP:** Follow LSP when evolving public methods (widening parameter types and narrowing return types are backward-compatible; adding optional parameters with defaults preserves callers, though reordering breaks named arguments in PHP 8+). Use PHP 8.4+'s `#[Deprecated]` attribute (and `@deprecated` PHPDoc for static analyzers like PHPStan/Psalm), and honor SemVer in `composer.json` constraints.
- **JavaScript / TypeScript:** Evolve interfaces additively with optional properties (`?`) and handle unknown cases cleanly in discriminated unions. Use `package.json` `"exports"` to hide internal modules from Hyrum's Law, annotate retired APIs with `/** @deprecated Use X instead */`, and choose intentionally between `.strip()` (ignore unknown keys for forward compatibility) and `.strict()` (reject unknown keys) in boundary parsers like Zod or Valibot.
- **Go:** The **Go 1 Compatibility Promise** (`https://go.dev/doc/go1compat`) exemplifies additive-first evolution: keep exported signatures stable, hide internals in unexported identifiers or `internal/` packages, use explicit `json:"..."` / protobuf tags so Go struct field renames do not alter wire formats, and mark retiring symbols with `// Deprecated: ...` doc comments (recognized by `go vet` and `staticcheck`).
- **Python:** Use keyword-only parameters (`def f(x, *, timeout=5):`) so new optional arguments can be added without positional collisions. Emit `warnings.warn(..., DeprecationWarning, stacklevel=2)` or use `@warnings.deprecated` (PEP 702, Python 3.13+), and configure Pydantic models explicitly with `extra='ignore'` vs. `extra='forbid'` depending on whether forward compatibility or typo detection is required.
- **Rust:** Annotate public enums and structs intended for additive growth with `#[non_exhaustive]` so downstream crates must include wildcard matches or use constructors rather than exhaustive literals, allowing new variants/fields in minor SemVer releases. Use `#[deprecated(since = "1.4.0", note = "use `new_fn` instead")]` and Cargo SemVer checks (`cargo-semver-checks`) to catch accidental breaking changes.

## Related topics
- [type-driven-design-and-boundary-parsing.md](./type-driven-design-and-boundary-parsing.md), [coupling.md](./coupling.md), [deep-modules-and-complexity.md](./deep-modules-and-complexity.md), [concurrency-and-reliability.md](./concurrency-and-reliability.md), [solid.md](./solid.md)
- [../foundations/separation-of-concerns-and-information-hiding.md](../foundations/separation-of-concerns-and-information-hiding.md)
- [../patterns/adapter.md](../patterns/adapter.md), [../patterns/facade.md](../patterns/facade.md)

## Skill seeds
### Candidate rules
- Prefer additive changes (new optional fields, defaults, new endpoints) over in-place mutations or removals on public APIs, events, and database schemas.
- Apply Expand-and-Contract (expand + dual-write/backfill → migrate callers → contract) for breaking renames, type changes, or removals across persisted data or independently deployed services.
- Minimize observable surface area (hide internal modules, serialize explicit DTOs rather than raw DB models, expose stable error codes) to reduce Hyrum's Law coupling.
- Validate known wire fields strictly (fail loudly on malformed values per RFC 9413) while making an explicit per-boundary choice on ignoring vs. rejecting unknown additive fields.
- Deprecate with a replacement, a machine-visible warning, usage tracking, and a planned removal milestone; never reuse retired field names or wire tags.

### Review checklist
- Will this API, event, or database change break older clients or app instances running during a rolling deployment?
- If renaming, retyping, or dropping a column/field, is it split into Expand, Migrate, and Contract phases?
- Does this change expose internal data structures, accidental ordering, or undocumented error text that consumers might start depending on?
- Does every new deprecation name a replacement, emit a detectable warning, and have a clear path to removal?

### Conflicts / tensions
- **Backward compatibility vs. YAGNI / cleanliness:** Keeping compatibility shims adds temporary complexity; schedule the Contract phase explicitly so shims do not become permanent debt ([principle-conflicts.md](./principle-conflicts.md)).
- **Strict boundary parsing vs. forward compatibility:** Rejecting unknown fields catches typos early, whereas ignoring unknown fields enables rolling upgrades; choose deliberately per boundary and document it.

## References
- Ambler, S. W., Sadalage, P. J. *Refactoring Databases: Evolutionary Database Design*. Addison-Wesley, 2006.
- Fowler, M. "ParallelChange." martinfowler.com bliki, 2014. https://www.martinfowler.com/bliki/ParallelChange.html
- Kleppmann, M. *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media, 2017 (ch. 4 "Encoding and Evolution").
- Postel, J. "DoD Standard Transmission Control Protocol." RFC 761, January 1980 (https://www.rfc-editor.org/rfc/rfc761.html); "Transmission Control Protocol." RFC 793, September 1981 (https://www.rfc-editor.org/rfc/rfc793.html).
- Sadalage, P., Fowler, M. "Evolutionary Database Design." martinfowler.com, 2003. https://martinfowler.com/articles/evodb/
- Thomson, M., Schinazi, D. "Maintaining Robust Protocols." RFC 9413, IAB, June 2023. https://www.rfc-editor.org/rfc/rfc9413.html
- Winters, T., Manshreck, T., Wright, H. (eds.). *Software Engineering at Google: Lessons Learned from Programming Over Time*. O'Reilly Media, 2020 (ch. 1 "What Is Software Engineering?", ch. 15 "Deprecation").
- The Go Authors. "Go 1 and the Future of Go Programs." https://go.dev/doc/go1compat
- The Rust Reference. "Type system attributes — The `non_exhaustive` attribute." https://doc.rust-lang.org/reference/attributes/type_system.html#the-non_exhaustive-attribute
- Python PEPs. "PEP 702 – Marking deprecations using the type system." https://peps.python.org/pep-0702/
