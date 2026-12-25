# Evolution & Backward Compatibility

Load this reference when modifying public APIs, shared libraries, serialized payloads/events, config formats, or database schemas in an existing codebase.

## Core evolution rules
- **Assume Hyrum's Law on public surfaces:** With enough consumers, any observable behavior (field names, error shapes, ordering, defaults) becomes a de facto contract. Change public contracts deliberately, not accidentally.
- **Prefer additive changes first:** Adding optional fields, new endpoints, new enum handling with safe defaults, or new nullable columns preserves existing callers and enables zero-downtime rollouts.
- **Use Expand-and-Contract (Parallel Change) for breaking changes:**
  1. *Expand*: add the new field/column/endpoint alongside the old one (dual-write / backfill if persistent).
  2. *Migrate*: move callers and readers to the new contract while keeping the old one working.
  3. *Contract*: remove the deprecated path only after callers have migrated.
- **Keep DDL migrations zero-downtime safe:** On live tables, create indexes concurrently (`CREATE INDEX CONCURRENTLY` / online DDL), add new required columns in staged steps (nullable → batched backfill → validate/enforce `NOT NULL`), and defer destructive column/table drops to a follow-up deploy after running code stops reading them.
- **Be strict on validation, explicit on forward compatibility (RFC 9413):** Reject malformed inputs clearly at boundaries instead of silently guessing, while explicitly deciding whether unknown extra fields are ignored (for forward-compatible JSON/events) or rejected (for strict configs).
- **Deprecate with a replacement:** Mark deprecated APIs with language-native annotations, point to the replacement, track remaining usage, and state a planned removal milestone rather than silently flipping behavior under the same name.
- **Retire names permanently:** Never reuse a removed field name, enum value, wire tag (Protobuf field number), or column name for a different meaning—old producers and stored data still carry it.

## Language idioms
- **Go:** Honor compatibility on exported package APIs (Go 1 compatibility mindset); add new struct fields with safe zero values; use explicit JSON struct tags so field renames preserve wire formats.
- **Rust:** Mark public structs/enums that may grow with `#[non_exhaustive]` and deprecate with `#[deprecated(since = "...", note = "...")]` so downstream crates upgrade cleanly under SemVer.
- **TypeScript / JavaScript:** Prefer optional properties on options objects and additive union members; keep positional parameter order and serialized JSON keys stable.
- **PHP:** Add optional parameters with defaults at the end (or options objects); use `#[Deprecated]` / `@deprecated` annotations; keep serialized DTO/event field names decoupled from internal renames.
- **Python:** Use keyword-only optional parameters with defaults for new behavior; mark removals with `@warnings.deprecated` (PEP 702) / `DeprecationWarning`.
