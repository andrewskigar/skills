# Security Baseline

Load this reference when handling untrusted input, authentication/authorization, SQL/shell/HTML sinks, secrets, file paths, webhooks, LLM outputs, or outbound URLs.

## Injection, mass assignment & output boundaries
- **Parameterize every interpreter boundary:** Use bound parameters for SQL, argument arrays (`shell: false`, `execFile`, `exec.Command`) for subprocesses, and context-aware auto-escaping for HTML/templates. Never concatenate untrusted input into queries, shell commands, or raw HTML sinks (`dangerouslySetInnerHTML`, `v-html`, `{!! ... !!}`, `|safe`).
- **Allowlist writable fields (prevent mass assignment):** Explicitly pick and validate allowed fields before writing to ORM models or DB updates rather than spreading raw request payloads (`req.body`, `$_POST`) directly into persistence calls.
- **Use safe serialization formats:** Parse untrusted payloads with schema-validated JSON or Protobuf—never `pickle.loads`, PHP `unserialize()`, or unsafe YAML `load()`.
- **Treat LLM output as untrusted data:** Validate and sanitize model-generated strings with the same boundary rules as user input—never pass raw LLM output directly into SQL, shell commands, HTML sinks, or `eval`.

## Access control, webhooks, paths & outbound requests
- **Enforce authorization on every sensitive operation:** Verify both authentication *and* object-level authorization (does *this* actor own or have permission for *this* resource?) server-side—never trust client-supplied role/owner fields or hidden UI state.
- **Verify inbound webhooks cryptographically:** Validate the raw request body's HMAC signature with constant-time comparison and enforce a bounded timestamp replay window before processing webhook events.
- **Constrain filesystem paths (prevent traversal):** Resolve canonical paths and verify they remain inside an allowlisted base directory before reading or writing user-supplied filenames.
- **Constrain outbound URLs (prevent SSRF):** Validate user-supplied webhook/fetch URLs against an allowlist or block private, loopback, link-local, and cloud-metadata IP ranges across all resolved DNS addresses; disable automatic redirects or re-validate every redirect target to prevent redirect/DNS-rebinding bypasses.

## Secrets, PII & cryptography
- **Keep secrets out of code and logs:** Load keys, passwords, and tokens from environment or a secret manager. Redact credentials, auth headers, and raw PII from logs and external error responses (return safe generic errors externally while recording structured details internally).
- **Use vetted crypto primitives:** Use standard password hashes (Argon2id/bcrypt/scrypt), CSPRNGs (`crypto.randomBytes`, `secrets`, `crypto/rand`, `random_bytes`, `OsRng`) for security tokens, and constant-time comparison (`timingSafeEqual`, `hmac.compare_digest`, `subtle.ConstantTimeCompare`, `hash_equals`) for secrets and HMACs—never roll custom cryptography.
