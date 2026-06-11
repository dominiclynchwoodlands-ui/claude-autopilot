# autopilot — repo CLAUDE.md

This repo contains a single Claude Code skill (command) and its optional companion hook.

## What's here

- `commands/autopilot.md` — the skill file. Drop it in `~/.claude/commands/` or `.claude/commands/` in any project.
- `hooks/autopilot-detector.js` — optional auto-trigger hook. Wiring instructions in README.md.
- `README.md` — install guide and companion overview.

## Editing the skill

The skill file is plain markdown with a YAML frontmatter block. Edit it directly — there is no build step.

Key sections you might want to customize:
- **Model ladder** (Subagent Rules & Cost Policy) — swap in your preferred apex model.
- **Phase 5.5** — the independent review block is wrapped in `<!-- ===== OPTIONAL ===== -->` markers. Delete the whole section to disable it cleanly.
- **Phase 6 docs** — if your project uses a specific doc convention, update the Phase 6 doc steps to match.

## NEVER rules

- Do not commit API keys, `.env` files, or credentials.
- Do not add personal paths or account-specific identifiers to any file in this repo.

## Contributing

Open an issue or PR. Keep changes generic — this repo is for anyone's Claude Code setup, not a specific project.
