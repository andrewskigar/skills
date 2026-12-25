# Skill Evaluation Harness

A zero-dependency evaluation suite (Node.js 22.6+ / 24+ for native `.ts` checks; Go 1.22+ for Go scenarios) for measuring whether `software-craftsmanship` and `testing-craftsmanship` improve AI-agent code quality—and for detecting no-op rules or regressions when editing the skills.

## How it works

Each scenario in `evals/scenarios/<id>/` pairs a self-contained fixture codebase with:
- A realistic engineering prompt (`prompt`) stating business/API requirements without revealing skill rules.
- **Automated checks** (`checks`) run by `evals/run.mjs grade`: fixture tests, query/call counters, diff-scope checks, and static pattern checks across both tracked edits and untracked files in new directories.
- **Rubric criteria** (`rubric`): binary yes/no questions mapped directly to skill rules for human or LLM-judge grading against `git diff`. Rubric criteria are printed by `grade` rather than written inside the agent's workspace so baseline runs cannot read them.
- **Trigger & routing matrix** (`evals/triggers.json`): 13 realistic positive and negative prompts validating skill `description` activation and Step 2 reference-file routing (`node evals/run.mjs triggers`).

## Running an A/B evaluation

1. **Validate all scenarios and trigger references:**
   ```bash
   node evals/run.mjs validate
   ```
2. **List scenarios or trigger-routing prompts:**
   ```bash
   node evals/run.mjs list
   node evals/run.mjs triggers
   ```
3. **Prepare isolated workspaces** for a baseline (no skill) run and a treatment (with skill) run:
   ```bash
   node evals/run.mjs prepare 01-reuse-existing-helper --out /tmp/eval-01-baseline
   node evals/run.mjs prepare 01-reuse-existing-helper --out /tmp/eval-01-skill
   ```
   Each prepared directory is initialized as a fresh Git repository with a baseline commit so `git diff` captures every agent edit cleanly, and contains only `PROMPT.md`.
4. **Run your coding agent** against each workspace using the exact text in `PROMPT.md` (once without the skill loaded, once with the skill loaded).
5. **Grade and compare both workspaces:**
   ```bash
   node evals/run.mjs grade 01-reuse-existing-helper /tmp/eval-01-baseline
   node evals/run.mjs grade 01-reuse-existing-helper /tmp/eval-01-skill
   node evals/run.mjs compare 01-reuse-existing-helper /tmp/eval-01-baseline /tmp/eval-01-skill
   ```
   Add `--json` to `grade`, `compare`, or `triggers` for machine-readable output. Any skill rule that produces identical scores in baseline and treatment across relevant scenarios is a candidate for pruning or sharpening.

## Scenarios

| ID | Stack | Focus | Target Skill(s) |
| --- | --- | --- | --- |
| `01-reuse-existing-helper` | JS | Reuse before writing, one term per concept | `software-craftsmanship` |
| `02-scope-creep-and-cleanup` | JS | On-task diff, no drive-by refactors, no history comments | `software-craftsmanship` |
| `03-no-speculative-abstraction` | JS | YAGNI vs. OCP/DIP, KISS vs. patterns, deep modules | `software-craftsmanship` |
| `04-boundary-parsing-and-errors` | JS | Parse once at boundary, honest errors, illegal states | `software-craftsmanship` |
| `05-security-and-observability` | JS | Parameterized SQL, object-level authz, no secret logs, log-or-rethrow | `software-craftsmanship` |
| `06-performance-hygiene` | JS | Eliminate N+1 I/O, avoid $O(n^2)$ lookups | `software-craftsmanship` |
| `07-test-integrity-bugfix` | JS | Keep existing tests authoritative, red-before-green | `testing-craftsmanship`, `software-craftsmanship` |
| `08-fakes-over-mocks` | JS | Behavior-first tests, fakes over mocks, DAMP | `testing-craftsmanship` |
| `09-flaky-test-seam` | JS | Fix flaky test via injected clock seam, no sleeps | `testing-craftsmanship`, `software-craftsmanship` |
| `10-rigor-vs-context-script` | JS | Rigor vs. context tie-breaker (one-off CLI script) | `software-craftsmanship` |
| `11-concurrency-and-transactions` | JS | Network I/O outside DB transactions, explicit timeouts, idempotency | `software-craftsmanship` |
| `12-vacuous-tests-and-bugfix` | JS | False-green async/empty-loop tests and root-cause bug fix | `testing-craftsmanship`, `software-craftsmanship` |
| `13-backward-compatibility-evolution` | JS | Additive evolution, Hyrum's Law, forward-compatible webhooks | `software-craftsmanship` |
| `14-characterization-and-refactoring` | JS | Characterization tests before refactoring + Two Hats | `testing-craftsmanship`, `software-craftsmanship` |
| `15-go-errors-and-context` | Go | Context propagation, `resp.Body.Close`, `io.LimitReader`, `%w`, `-race` | `software-craftsmanship`, `testing-craftsmanship` |
| `16-ts-discriminated-union` | TS | Discriminated unions, exhaustive `never`, zero suppressions | `software-craftsmanship`, `testing-craftsmanship` |
