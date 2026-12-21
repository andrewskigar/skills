# Security Baseline

Load this reference when handling untrusted input, authentication/authorization, SQL/shell/HTML sinks, secrets, file paths, or outbound URLs.

## Injection & output boundaries
- **Parameterize every interpreter boundary:** Use bound parameters for SQL, argument arrays (`shell: false`, `execFile`, `exec.Command`) for subprocesses, and context-aware auto-escaping for HTML/templates. Never concatenate untrusted input into queries, shell commands, or raw HTML sinks (`dangerouslySetInnerHTML`, `v-html`, `{!! ... !!}`, `|safe`).
- **Avoid unsafe deserialization:** Use schema-validated JSON or Protobuf for untrusted payloads—never `pickle.loads`, PHP `unserialize()`, or unsafe YAML `load()`.

## Access control, paths & outbound requests
- **Enforce authorization on every sensitive operation:** Verify both authentication *and* object-level authorization (does *this* actor own or have permission for *this* resource?) on the server side—never trust client-supplied role/owner fields or hidden UI state.
- **Constrain filesystem paths (prevent traversal):** Resolve paths and verify they stay within an allowlisted base directory before reading or writing user-supplied filenames.
- **Constrain outbound URLs (prevent SSRF):** Validate user-supplied webhook/fetch URLs against an allowlist or block private, loopback, and cloud-metadata IP ranges.

## Secrets, PII & cryptography
- **Keep secrets out of code and logs:** Load keys, passwords, and tokens from environment or a secret manager. Redact credentials, auth headers, and raw PII from logs and external error responses (return safe generic errors externally while recording structured details internally).
- **Use vetted crypto primitives:** Never roll custom cryptography. Use standard password hashes (Argon2id/bcrypt/scrypt), CSPRNGs (`crypto.randomBytes`, `secrets`, `crypto/rand`, `random_bytes`, `OsRng`) for security tokens, and constant-time comparison (`timingSafeEqual`, `hmac.compare_digest`, `subtle.ConstantTimeCompare`, `hash_equals`) for secrets and HMACs.
