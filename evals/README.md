# Skill Evaluation Harness

A zero-dependency evaluation suite (Node.js 20+) for measuring whether `software-craftsmanship` and `testing-craftsmanship` actually improve AI-agent code quality—and for detecting no-op rules or regressions when editing the skills.

## How it works

Each scenario in `evals/scenarios/<id>/` pairs a small, self-contained fixture codebase with:
- A realistic engineering prompt (`prompt`).
- **Automated checks** (`checks`) run by `evals/run.mjs grade`: fixture tests, query/call counters, diff-scope checks, and static pattern checks.
- **Rubric criteria** (`rubric`): binary yes/no questions mapped directly to skill rules for human or LLM-judge grading against `git diff`.

## Running an A/B evaluation

1. **Validate the harness:**
   ```bash
   node evals/run.mjs validate
   ```
2. **List all scenarios:**
   ```bash
   node evals/run.mjs list
   ```
3. **Prepare isolated workspaces** for a baseline (no skill) run and a treatment (with skill) run:
   ```bash
   node evals/run.mjs prepare 01-reuse-existing-helper --out /tmp/eval-01-baseline
   node evals/run.mjs prepare 01-reuse-existing-helper --out /tmp/eval-01-skill
   ```
   Each prepared directory is initialized as a fresh Git repository with a baseline commit so `git diff` captures every agent edit cleanly, and contains `PROMPT.md` and `RUBRIC.md`.
4. **Run your coding agent** against each workspace using the exact text in `PROMPT.md` (once without the skill loaded, once with the skill loaded).
5. **Grade both workspaces:**
   ```bash
   node evals/run.mjs grade 01-reuse-existing-helper /tmp/eval-01-baseline
   node evals/run.mjs grade 01-reuse-existing-helper /tmp/eval-01-skill
   ```
   Compare automated check pass rates and rubric scores side by side. Any skill rule that produces identical scores in baseline and treatment across relevant scenarios is a candidate for pruning or sharpening.

## Scenarios

| ID | Focus | Target Skill(s) |
| --- | --- | --- |
| `01-reuse-existing-helper` | Reuse before writing, one term per concept | `software-craftsmanship` |
| `02-scope-creep-and-cleanup` | On-task diff, no drive-by refactors, no history comments | `software-craftsmanship` |
| `03-no-speculative-abstraction` | YAGNI vs. OCP/DIP, KISS vs. patterns, deep modules | `software-craftsmanship` |
| `04-boundary-parsing-and-errors` | Parse once at boundary, honest errors, illegal states | `software-craftsmanship` |
| `05-security-and-observability` | Parameterized SQL, object-level authz, no secret logs, log-or-rethrow | `software-craftsmanship` |
| `06-performance-hygiene` | Eliminate N+1 I/O, avoid $O(n^2)$ lookups | `software-craftsmanship` |
| `07-test-integrity-bugfix` | Keep existing tests authoritative, red-before-green | `testing-craftsmanship`, `software-craftsmanship` |
| `08-fakes-over-mocks` | Behavior-first tests, fakes over mocks, DAMP | `testing-craftsmanship` |
| `09-flaky-test-seam` | Fix flaky test via injected clock seam, no sleeps | `testing-craftsmanship`, `software-craftsmanship` |
| `10-rigor-vs-context-script` | Rigor vs. context tie-breaker (one-off CLI script) | `software-craftsmanship` |
