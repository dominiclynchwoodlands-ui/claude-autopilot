# autopilot

A Claude Code skill that runs a full, defined 6-phase pipeline on every work request — no shortcuts, no severity scaling, no "this seems trivial" downgrades.

The idea is that most AI coding assistants make ad-hoc decisions about how much effort to put in. Autopilot removes that variable. Every bug, every feature, every refactor goes through the same pipeline: gather context, review the architecture, get your approval, implement, evaluate adversarially, ship. You know exactly what you're getting.

## The 6-phase pipeline

1. **Deep Context** — Haiku subagents read the codebase in parallel. Cheap and fast.
2. **Architecture Review** — A Sonnet agent asks the hard questions about state, concurrency, blast radius, and domain-specific risks before anyone touches code.
3. **Sprint Contract** — Claude presents a written plan: problem, root cause, files changing, risk assessment. **Full stop. You approve before anything is implemented.**
4. **Implementation** — Subagents do the actual work. Sonnet by default; Opus only when the task earns it (named trigger, logged in the sprint contract).
5. **Adversarial Evaluation** — A fresh Opus agent that has NOT seen the implementation tries to break it. Deliberate asymmetry: cheap implementation, rigorous review.
6. **Ship** — Tests, type checks, build, deploy (project-dependent), docs.

Phase 3 is the only user checkpoint. Everything before it is research; everything after it is execution.

## Install

Autopilot is a Claude Code [command](https://docs.anthropic.com/en/docs/claude-code/slash-commands). Drop the skill file into your commands directory:

```bash
# Global install (available in all projects):
cp commands/autopilot.md ~/.claude/commands/autopilot.md

# Project-local install (available in this project only):
mkdir -p .claude/commands
cp commands/autopilot.md .claude/commands/autopilot.md
```

Then in any Claude Code session, type `/autopilot` followed by your request. Or just describe the work — if you wire up the optional auto-trigger hook (see below), Claude will invoke autopilot automatically.

### Ask Claude to set this up

You can paste this into a Claude Code session and it will install autopilot for you:

```
Please install the autopilot skill from https://github.com/<org>/autopilot.
Clone the repo, copy commands/autopilot.md to ~/.claude/commands/autopilot.md,
and confirm the install.
```

## Optional companions

Autopilot works standalone. These companion tools make it better:

### codebaser — cheap code navigation
[codebaser](https://github.com/dominiclynchwoodlands-ui/codebaser) is a codebase-indexer MCP that builds an AST-precise index of your project using the TypeScript compiler API and tree-sitter. When it's installed, autopilot's subagents use symbol lookups and call-graph queries instead of Grep/Read fan-outs — dramatically cheaper in tokens and more accurate.

Without it, autopilot falls back to Grep/Read/Glob normally. It's an optimization, not a requirement.

```bash
claude mcp add --scope user codebaser node -- /absolute/path/to/codebaser/dist/index.js
```

### doc-template — living-state docs
[doc-template](https://github.com/dominiclynchwoodlands-ui/claude-doc-template) is a documentation standard that autopilot's Phase 6 hooks into: it updates `docs/handover.md` (current state) and creates `docs/sessions/session-N.md` (session record) after every run. If your project doesn't use this standard, autopilot skips the doc steps and summarizes changes in the conversation instead.

### LLM-Panel — independent model review
[LLM-Panel](https://github.com/dominiclynchwoodlands-ui/LLM-Panel) is an MCP that lets Claude call other providers — DeepSeek, Kimi, or any OpenAI-compatible endpoint — without you leaving Claude Code. Autopilot's optional Phase 5.5 uses it to get a second opinion from a structurally different model.

This is the most valuable step for catching blind spots: models disagree in useful ways. Where they all agree you're probably fine. Where they split, that's usually where the interesting problem is hiding.

Phase 5.5 is clearly marked in the skill file with `<!-- ===== OPTIONAL ===== -->` markers. Delete that section if you don't want it — it's completely self-contained.

```bash
claude mcp add llm-panel /path/to/llm-panel/launch.sh
```

You need your own API keys for whichever providers you want to use. The calls are billed to your account, and autopilot always asks for explicit approval before making any panel call.

### superpowers plugin — implementation skills
Phase 4 optionally invokes `/brainstorming`, `/writing-plans`, `/subagent-driven-development`, and `/executing-plans`. These come from the [Claude Code superpowers plugin](https://github.com/anthropics/claude-code-superpowers). If it's not installed, Phase 4 still works — Claude just implements directly without the structured skill scaffolding.

## Wiring the auto-trigger hook (optional)

The `hooks/autopilot-detector.js` hook fires on every `UserPromptSubmit` event and injects an autopilot instruction when your message looks like a work request. This means you can say "fix the login bug" and Claude routes to autopilot automatically — you don't have to remember to type `/autopilot`.

It's intentionally conservative: pure questions pass through untouched. Slash commands are never intercepted.

**Wire it up:**

Add to your `~/.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "matcher": "",
        "hooks": [
          {
            "type": "command",
            "command": "node /absolute/path/to/autopilot/hooks/autopilot-detector.js"
          }
        ]
      }
    ]
  }
}
```

Replace `/absolute/path/to/autopilot` with wherever you cloned this repo.

The hook requires Node.js (v18+). It reads from stdin and writes to stdout — no network calls, no side effects, exits 0 always.

To disable: remove the hook block from `settings.json`. The skill itself still works fine without it.

## Model ladder

Haiku → Sonnet → Opus (cheapest to most capable). Every step up is earned by task complexity or stakes, never reached for by default.

If your account has access to a more capable tier than Opus, you can substitute it for Opus in the apex roles (Phase 2 high-stakes reviews, escalations, Phase 5 adversarial review). The skill file notes this explicitly.

## License

MIT — see [LICENSE](LICENSE).
