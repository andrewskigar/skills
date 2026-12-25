# Agent Skills & Software Engineering Research

A curated research base of primary-source software engineering principles and portable AI-agent skills designed to help coding agents write clean, cohesive, consistent code across existing codebases and greenfield projects.

Built to follow the open [Agent Skills specification](https://agentskills.io) for cross-agent compatibility with **Claude Code**, **Antigravity**, **Pi**, and **Codex**.

## Repository layout

- [`skills/`](skills/) — Portable agent skills ready to install or link.
  - [`skills/software-craftsmanship/`](skills/software-craftsmanship/SKILL.md) — Authoring-first engineering skill with progressive-disclosure references for architecture principles, component boundaries, concurrency/reliability, security baseline, observability & performance hygiene, API evolution, design patterns, code smells/refactoring, and language idioms (**PHP**, **JavaScript/TypeScript/React**, **Go**, **Python**, **Rust**).
  - [`skills/testing-craftsmanship/`](skills/testing-craftsmanship/SKILL.md) — Behavior-first testing discipline covering Meszaros test doubles (preferring real implementations and fakes over mocks), contract tests, integration/database/boundary isolation, vacuous-test guards, test smells, deterministic seams, characterization tests, and language-specific test idioms.
- [`scripts/install.mjs`](scripts/install.mjs) — Zero-dependency installer that links (Windows Directory Junctions / POSIX symlinks) or copies skills globally or into another project repository.
- [`research/`](research/README.md) — Primary-source research base (44 topic notes + [master bibliography](research/sources.md)) covering foundations (including security baseline, logging/observability, and performance hygiene), architectural integrity (coupling, cohesion, composition, Law of Demeter, SOLID, deep modules, type-driven design, component boundaries, concurrency, evolution, principle conflicts), and 20 core design patterns.
- [`evals/`](evals/README.md) — Zero-dependency evaluation harness (16 JS/TS/Go scenarios + 13 trigger-routing cases, automated checks, and rubrics) for A/B testing coding agents with vs. without the skills (`node evals/run.mjs validate`).

## Installing a skill

### Recommended: use the installer script

Link both skills globally (uses Windows Directory Junctions with no admin privileges required, or POSIX symlinks on Linux/macOS) so updates in this repo stay automatically in sync:

```bash
node scripts/install.mjs --dry-run
node scripts/install.mjs --force
```

Install into another project repository (use `--copy` if you want to commit the skills directly into that repo):

```bash
node scripts/install.mjs --project /path/to/other-project --copy
```

### Target directories

| Agent | Per-project | Global |
| --- | --- | --- |
| **Antigravity / Codex / Pi** | `.agents/skills/<skill-name>/` | `~/.agents/skills/<skill-name>/` |
| **Antigravity (Gemini config)** | — | `~/.gemini/config/skills/<skill-name>/` |
| **Claude Code** | `.claude/skills/<skill-name>/` | `~/.claude/skills/<skill-name>/` |

### Manual linking

Linux / macOS:

```bash
SRC="/path/to/skills/skills/software-craftsmanship"
mkdir -p "$HOME/.agents/skills" "$HOME/.claude/skills"
ln -s "$SRC" "$HOME/.agents/skills/software-craftsmanship"
ln -s "$SRC" "$HOME/.claude/skills/software-craftsmanship"
```

Windows PowerShell (Directory Junctions work without Administrator privileges):

```powershell
$src = "D:\Projects\skills\skills\software-craftsmanship"
New-Item -ItemType Junction -Path "$HOME\.agents\skills\software-craftsmanship" -Target $src
New-Item -ItemType Junction -Path "$HOME\.claude\skills\software-craftsmanship" -Target $src
New-Item -ItemType Junction -Path "$HOME\.gemini\config\skills\software-craftsmanship" -Target $src
```
