# Security Baseline for Everyday Code

> Security is not a post-hoc audit layer; it is a boundary discipline. Most high-impact application vulnerabilities—injection, broken access control, path traversal, SSRF, secret leakage, and unsafe deserialization—stem from treating untrusted input as trusted code or data without parameterization, encoding, or authorization checks.

## Origin & definitions
- **OWASP Top 10** (`https://owasp.org/www-project-top-ten/`) and **OWASP Application Security Verification Standard (ASVS)** (`https://owasp.org/www-project-application-security-verification-standard/`) codify the recurring failure classes and verifiable engineering controls for web and backend applications.
- **MITRE CWE Top 25 Most Dangerous Software Weaknesses** (`https://cwe.mitre.org/top25/`) catalogs root-cause programming defects across languages (notably CWE-89 SQL Injection, CWE-79 XSS, CWE-78 OS Command Injection, CWE-22 Path Traversal, CWE-918 SSRF, CWE-502 Deserialization of Untrusted Data, CWE-798 Hardcoded Credentials, CWE-862 Missing Authorization).
- **Saltzer & Schroeder's Design Principles** ("The Protection of Information in Computer Systems," *Proceedings of the IEEE*, 1975) established foundational security invariants still used today: *fail-safe defaults*, *complete mediation* (check authority on every access), *least privilege*, and *economy of mechanism*.

## Why it matters
- **Boundary mistakes are disproportionately expensive:** A single string-concatenated query, unvalidated redirect, or logged bearer token can compromise an entire system regardless of how clean the surrounding architecture is.
- **AI agents frequently introduce classic vulnerabilities:** Without explicit guardrails, generated code often interpolates SQL/shell strings, echoes raw HTML, reads arbitrary file paths from request parameters, or logs entire request objects containing credentials *(author's synthesis)*.

## Heuristics / actionable rules
- **Parameterize every interpreter boundary:** Use bound parameters for SQL, argument arrays (no shell interpolation) for subprocesses, and context-aware auto-escaping for HTML/templates (OWASP ASVS V5; CWE-89, CWE-78, CWE-79).
- **Enforce authorization on every sensitive operation (complete mediation):** Check both authentication *and* object-level authorization (can *this* actor access *this* resource?) on the server side—never rely on hidden UI controls or client-supplied role/owner fields (OWASP Top 10 A01; Saltzer & Schroeder 1975).
- **Keep secrets out of code, configs, and logs:** Load API keys, passwords, and signing secrets from environment/secret managers; redact credentials, tokens, and PII before logging or returning error details (CWE-798, OWASP ASVS V7).
- **Constrain filesystem and outbound URL inputs:** Resolve and verify file paths stay inside an allowlisted base directory (prevent `../` traversal, CWE-22); validate outbound webhook/fetch URLs against an allowlist or block private/metadata IP ranges (prevent SSRF, CWE-918).
- **Avoid unsafe deserialization of untrusted data:** Use safe data-only formats (JSON, Protobuf) with schema validation instead of code-executing formats (`pickle`, PHP `unserialize()`, YAML unsafe load, Java serialization) (CWE-502).
- **Use vetted cryptography primitives and constant-time comparisons:** Never roll custom crypto; use standard libraries for password hashing (Argon2id/bcrypt/scrypt), CSPRNGs for tokens, and constant-time equality for HMACs/tokens.

## Smells & violations
- **String-built SQL or shell commands:** `f"SELECT * FROM users WHERE id = {id}"` or `exec("convert " + filename)`.
- **IDOR (Insecure Direct Object Reference):** Fetching `order = repo.find(req.params.id)` without checking `order.ownerId === currentUser.id`.
- **Raw HTML injection:** `dangerouslySetInnerHTML`, `v-html`, `{!! $var !!}`, or `|safe` fed by user-controlled strings without a sanitizer.
- **Secret sprawl:** Hardcoded tokens/passwords in source files, tests committed with real keys, or `logger.error("auth failed", { headers: req.headers })`.
- **Weak randomness for security tokens:** Using `Math.random()`, `rand.Int`, or `random.choice` for session IDs, reset links, or CSRF tokens.

## Trade-offs, limits & counter-arguments
- **Defense in depth vs. friction:** Overly broad input-stripping regexes ("sanitize everything") corrupt legitimate data (names with apostrophes, international characters) while still failing to stop context-specific injection. Prefer *structural separation* (parameterized queries, output encoding at the sink) over ad-hoc character stripping *(author's synthesis)*.
- **Allowlists vs. denylists:** Denylists are easy to bypass; prefer explicit allowlists (allowed columns for `ORDER BY`, allowed URL hosts, allowed file extensions) wherever the valid set is finite.

## Example
```ts
// Bad: SQL injection + missing ownership check + secret in log
async function getInvoice(db: Db, req: Request, user: User) {
  const row = await db.query(`SELECT * FROM invoices WHERE id = '${req.params.id}'`);
  if (!row) logger.warn('missing invoice', { headers: req.headers });
  return row;
}

// Good: parameterized query + object-level authorization + safe structured log
async function getInvoice(db: Db, invoiceId: InvoiceId, user: User) {
  const row = await db.query(
    'SELECT id, total_cents, status FROM invoices WHERE id = $1 AND account_id = $2',
    [invoiceId, user.accountId],
  );
  if (!row) logger.warn('invoice not found', { invoiceId, accountId: user.accountId });
  return row;
}
```

## Language notes
- **PHP:** Use PDO prepared statements (`ATTR_EMULATE_PREPARES => false`); escape HTML with `htmlspecialchars(..., ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')` or auto-escaping Twig/Blade; use `random_bytes()` and `hash_equals()`; never pass untrusted input to `unserialize()`.
- **JavaScript / TypeScript / React:** Avoid `dangerouslySetInnerHTML` and `eval`/`new Function`; use `child_process.execFile`/`spawn` with argument arrays (`shell: false`); use `crypto.randomBytes` and `crypto.timingSafeEqual`.
- **Go:** Use `database/sql` placeholders (`$1`/`?`), `html/template` (auto-escaping) instead of `text/template` for HTML, `exec.Command` without `sh -c`, `crypto/rand` (not `math/rand`), and `crypto/subtle.ConstantTimeCompare`.
- **Python:** Pass parameters as a tuple/dict to DB-API `cursor.execute(sql, params)`; use `subprocess.run([...], shell=False)`; use `secrets` module (not `random`) and `hmac.compare_digest`; never call `pickle.loads` or `yaml.load` (use `yaml.safe_load`) on untrusted input.
- **Rust:** Prefer compile-time checked or parameterized queries (`sqlx::query!`), `std::process::Command` with `.arg()` (no shell), `OsRng`/`getrandom` for secrets, and `subtle::ConstantTimeEq`.

## Related topics
- [error-handling.md](./error-handling.md), [logging-and-observability.md](./logging-and-observability.md)
- [../architecture/type-driven-design-and-boundary-parsing.md](../architecture/type-driven-design-and-boundary-parsing.md), [../architecture/component-architecture-and-boundaries.md](../architecture/component-architecture-and-boundaries.md)

## Skill seeds
### Candidate rules
- Parameterize every SQL query, shell invocation (argument arrays, no shell), and HTML/template output; never concatenate untrusted input into commands or queries.
- Enforce both authentication and object-level authorization on the server for every sensitive operation.
- Never hardcode secrets or log credentials, tokens, authorization headers, or raw PII.
- Validate file paths against a base directory (no traversal) and constrain outbound user-supplied URLs (prevent SSRF).
- Never deserialize untrusted data with code-executing formats (`pickle`, PHP `unserialize`, unsafe YAML); use schema-validated JSON/Protobuf.
- Use CSPRNGs and constant-time comparisons for security tokens, signatures, and secrets.

### Review checklist
- Does any query, shell call, or HTML sink concatenate untrusted input?
- Does every data-access endpoint verify the caller is authorized for that specific record/tenant?
- Could any log statement or error response leak secrets, tokens, or PII?
- Are security tokens generated with a cryptographic RNG and compared in constant time?

### Conflicts / tensions
- **Fail-fast diagnostics vs. information disclosure:** Detailed internal errors aid debugging but leak stack traces or schema details to external attackers; return safe generic errors to untrusted callers while recording structured details internally ([error-handling.md](./error-handling.md)).

## References
- MITRE. "CWE Top 25 Most Dangerous Software Weaknesses." https://cwe.mitre.org/top25/
- OWASP. "Application Security Verification Standard (ASVS)." https://owasp.org/www-project-application-security-verification-standard/
- OWASP. "OWASP Top 10." https://owasp.org/www-project-top-ten/
- Saltzer, J. H., Schroeder, M. D. "The Protection of Information in Computer Systems." *Proceedings of the IEEE* 63(9):1278–1308, September 1975. https://doi.org/10.1109/PROC.1975.9939
