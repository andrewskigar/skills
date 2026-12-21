# Agent Skills & Software Engineering Research

A curated research base of primary-source software engineering principles and portable AI-agent skills designed to help coding agents write clean, cohesive, consistent code across existing codebases and greenfield projects.

Built to follow the open [Agent Skills specification](https://agentskills.io) for cross-agent compatibility with **Claude Code**, **Antigravity**, **Pi**, and **Codex**.

## Repository layout

- [`skills/`](skills/) — Portable agent skills ready to install or symlink.
  - [`skills/software-craftsmanship/`](skills/software-craftsmanship/SKILL.md) — Authoring-first engineering skill with progressive-disclosure references for architecture principles, component boundaries, concurrency/reliability, security baseline, observability & performance hygiene, API evolution, design patterns, code smells/refactoring, and language idioms (**PHP**, **JavaScript/TypeScript/React**, **Go**, **Python**, **Rust**).
  - [`skills/testing-craftsmanship/`](skills/testing-craftsmanship/SKILL.md) — Behavior-first testing discipline covering Meszaros test doubles (preferring real implementations and fakes over mocks), contract tests, test smells, deterministic seams, characterization tests, and language-specific test idioms.
- [`research/`](research/README.md) — Primary-source research base (44 topic notes + [master bibliography](research/sources.md)) covering foundations (including security baseline, logging/observability, and performance hygiene), architectural integrity (coupling, cohesion, composition, Law of Demeter, SOLID, deep modules, type-driven design, component boundaries, concurrency, evolution, principle conflicts), and 20 core design patterns.
- [`evals/`](evals/README.md) — Zero-dependency Node.js evaluation harness (10 scenarios + automated checks and rubrics) for A/B testing coding agents with vs. without the skills (`node evals/run.mjs validate`).

## Installing a skill

Copy or symlink a skill directory from `skills/<skill-name>/` into your agent's skills folder:

| Agent | Per-project | Global |
| --- | --- | --- |
| **Antigravity / Codex / Pi** | `.agents/skills/<skill-name>/` | `~/.agents/skills/<skill-name>/` |
| **Claude Code** | `.claude/skills/<skill-name>/` | `~/.claude/skills/<skill-name>/` |

Example (Linux / macOS):

```bash
SRC="/path/to/skills/skills/software-craftsmanship"
mkdir -p "$HOME/.agents/skills" "$HOME/.claude/skills"
ln -s "$SRC" "$HOME/.agents/skills/software-craftsmanship"
ln -s "$SRC" "$HOME/.claude/skills/software-craftsmanship"
```

Example (Windows PowerShell):

```powershell
$src = "D:\Projects\skills\skills\software-craftsmanship"
New-Item -ItemType SymbolicLink -Path "$HOME\.agents\skills\software-craftsmanship" -Target $src
New-Item -ItemType SymbolicLink -Path "$HOME\.claude\skills\software-craftsmanship" -Target $src
```
