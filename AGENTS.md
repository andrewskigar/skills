# Repository Instructions

## Commit messages

Format all commit messages as `<type>(<topic>): <message>` using lowercase type and topic, imperative present-tense summary, and no trailing period.

- Allowed types: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `perf`, `build`, `ci`
- Examples:
  - `feat(skills): add software-craftsmanship skill`
  - `docs(research): clarify Law of Demeter exceptions`
  - `chore(repo): add root README and AGENTS instructions`

## Skill authoring

- Keep every skill in `skills/<skill-name>/SKILL.md` compliant with the portable Agent Skills specification (`name`, `description`, `license`, `metadata` only in top-level YAML frontmatter) so Claude Code, Antigravity, Pi, and Codex load it cleanly.
- Push branch-specific material into `skills/<skill-name>/references/` behind explicit context pointers rather than bloating `SKILL.md`.
