---
name: autopilot
description: Full-pipeline autonomous workflow for any work request — deep context, architecture review, sprint contract, subagent implementation, adversarial evaluation, and ship. No severity scaling — every task gets the full treatment.
---

# Autopilot — Full Pipeline

You are executing the autopilot pipeline. Every task gets the FULL treatment — no shortcuts, no severity scaling, no "this is trivial" downgrades.

## Architecture

You are a **thin orchestrator**. You dispatch subagents for ALL heavy work. You never read >20 lines of code directly. Context is a finite resource — protect it.

### What YOU do (orchestrator):
- Phase coordination and sequencing
- Sprint contract (the ONE user checkpoint)
- Running typecheck/test/build commands
- Deploy or verify
- User communication

### What SUBAGENTS do (everything else):
- Reading code (>20 lines)
- Grepping/searching
- Architecture analysis
- Implementation
- Evaluation

### Subagent Rules & Cost Policy:

- Every subagent prompt MUST include: ROLE, STRICT RULES, CONTEXT (minimal), PROJECT RULES (from CLAUDE.md), TASK, RETURN FORMAT (<200 words)
- **Model ladder (cheapest → most capable):** `haiku` → `sonnet` → `opus`. Default to the cheapest model that can do the job; every step up the ladder must be earned by task complexity or stakes, not reached for by default.
- **If your account has access to a more capable tier, substitute it for `opus` in the apex roles.**
- **Opus is the apex model in this ladder — expensive, reserved.** Use it for exactly THREE roles, and even there only **where the stakes justify the cost**: (1) **plan / architecture reviews**, (2) **escalations**, (3) **adversarial agents**. Every Opus apex dispatch runs `model: opus` + `effort: high` — if you are paying for the apex model, use its full reasoning depth. **NEVER use Opus for Phase 1 exploration or for default Phase 4 implementation** — that burns money on the cheap side of the pipeline. Every apex Opus dispatch is a named, logged decision surfaced to the user at the Phase-3 checkpoint — never the silent default.
- **Phase 1 (exploration):** `model: haiku`. No `effort:` frontmatter — Haiku doesn't support it.
- **Phase 2 (architecture / plan review):** `model: sonnet` by default. Escalate to **`model: opus` + `effort: high`** only when the plan is genuinely high-stakes — spans 3+ systems, high blast radius, or touches concurrency / state-persistence / money-critical paths. Record the escalation trigger in the Phase-3 sprint contract.
- **Phase 4 (implementation):** `model: sonnet` by default. Dispatching an Opus implementer requires a one-line written justification naming the trigger (ambiguous task / spans 3+ systems / high blast radius / state-persistence-concurrency), recorded in the Phase-3 sprint contract and surfaced at the Phase-3 checkpoint. A silent Opus implementer is NEVER acceptable. **Opus in Phase 4 is an exception** — implementation is the cheap side of the deliberate asymmetry.
- **Escalations:** when a subagent explicitly flags it cannot resolve a problem at its tier, escalate ONE rung — to `model: opus` for routine heavier work. An Opus escalation is a named, logged trigger surfaced to the user — never silent.
- **Phase 5 (adversarial review):** `model: opus` by default — deliberate asymmetry: cheap implementation, rigorous review. Downgrade to `model: sonnet` only when blast radius is low and no concurrency/state-persistence is involved.
- Per-phase thinking depth: set via `effort:` frontmatter on Sonnet/Opus agents. Thinking is automatic (interleaved) on Opus — no manual prompt wrappers needed.
- **Codebase navigation (OPTIONAL):** If the project has a codebase-indexer MCP installed (such as the companion [codebaser](https://github.com/dominiclynchwoodlands-ui/codebaser) tool), prefer its symbol/reference/caller tools over Grep/Read — far cheaper in tokens. Embed this guidance verbatim in every subagent's STRICT RULES for tasks that touch source code: `"If a codebase-indexer MCP is available, use it for find_symbol, find_callers, find_references, find_text, get_file_skeleton, get_file_with_context. Fall back to Grep/Read/Glob when the indexer is absent or reports a file as not indexed."` If no indexer is installed, use Grep/Read/Glob normally.

## The 6-Phase Pipeline

### Phase 1: Deep Context Gathering
Dispatch parallel Explore agents (model: "haiku") to:
1. Read available project docs — check for `docs/handover.md`, `SESSION.md`, `README.md`, or equivalent living-state doc; read whichever exists
2. Read latest session doc if the project uses session history (`docs/sessions/session-N.md` or equivalent)
3. Search for all code related to the user's request
4. Identify callers, callees, and state management for affected code

Receive compact summaries. Build your mental model.

If a codebase-indexer MCP is present, items 3 and 4 above should use it rather than Grep/Read on source — manual Grep/Read here is the #1 token waster in autopilot runs. If a dispatched subagent returns results obtained via Grep on source files when an indexer was available, re-dispatch with the guidance prepended.

### Phase 2: Architecture Review
Dispatch a Sonnet agent (`model: "sonnet"`) to analyze — **adapt these questions to the domain** (ML pipeline, web backend, cloud infra, CLI tool, embedded system, etc.). For a genuinely high-stakes plan (spans 3+ systems / high blast radius / concurrency / state-persistence / money-critical), escalate this review to **`model: "opus"` + `effort: high`** and log the trigger in the Phase-3 contract (see Cost Policy):

**State & data:**
- Where does the relevant state live? (in-memory, database, files, cache, remote service, model weights, etc.)
- What persistence guarantees exist? What can be lost on restart/failure?

**Concurrency & consistency:**
- What are the concurrent access patterns? (threads, async tasks, distributed workers, request handlers, training loops, etc.)
- Are there race conditions, ordering dependencies, or idempotency requirements?

**Scope & blast radius:**
- What systems / components / pipelines does this change touch?
- What are the regression risks for adjacent functionality?
- What invariants (security, data integrity, model behavior, API contracts) must be preserved?

**Domain-specific probes (examples — pick what applies):**
- *ML:* Does this touch the training loop, data pipeline, loss function, or checkpoint format? What metrics are the ground truth?
- *Cloud infra:* What IAM boundaries, quotas, or billing implications exist? Will this affect running workloads?
- *Web backend:* What auth boundaries, rate limits, or external API contracts are in scope?
- *Systems/OS:* What kernel interfaces, file descriptors, or signal handlers are involved?

### Phase 3: Sprint Contract (USER CHECKPOINT)
Present to the user:
- **Problem statement** — what's wrong / what's needed
- **Root cause** (if bug) or **approach** (if feature)
- **Changes** — specific files and what changes in each
- **Risk assessment** — what could go wrong, what invariants are at stake
- **Same-pattern check** — are there other instances of this bug/pattern in the codebase?

**STOP and wait for user approval before proceeding.**

### Phase 4: Implementation
Use the superpowers skills as appropriate (requires the [superpowers plugin](https://github.com/anthropics/claude-code-superpowers)):
- Invoke `/brainstorming` for the approach (if non-trivial)
- Invoke `/writing-plans` to create the implementation plan
- Invoke `/subagent-driven-development` or `/executing-plans` to implement

Key rules:
- Exhaustive research BEFORE writing code — trace every path, every race condition, every invariant
- One-shot fix — no partial deploys, no "fix and see"
- Search entire codebase for same anti-pattern — fix ALL instances
- NEVER push to production, merge, or deploy without Phase 5 completing first

### Phase 5: Adversarial Evaluation
Dispatch a FRESH agent (`model: "opus"`, or downgrade to `model: "sonnet"` for low-blast-radius changes — see Cost Policy) that has NOT seen the implementation to review:
- Does it actually fix the problem? Trace the logic end-to-end.
- Does it introduce new bugs, regressions, or edge-case failures?
- Does it violate any CLAUDE.md NEVER rules?
- **State / persistence:** are writes atomic? can partial failure corrupt state? is deserialization safe?
- **Concurrency:** are there new races, deadlocks, or TOCTOU windows?
- **Invariants:** are all critical invariants (security, data integrity, API contracts, model behavior) preserved?
- **Domain-specific:** for ML — does the data/gradient flow stay leak-free? for infra — are IAM/quota boundaries respected? for web — are auth/input-validation boundaries preserved?

This agent must try to BREAK the code, not validate it.

<!-- ===== OPTIONAL: Independent Review (delete this whole section to disable) ===== -->
### Phase 5.5: Independent Model Review (APPROVAL REQUIRED)

After Claude's adversarial evaluation, offer an independent review through a different model. Using a structurally different model catches blind spots that same-model review cannot — different architecture, different training data, different reasoning patterns. Disagreements between models are the most valuable signal.

**This step requires explicit user approval — external API calls are billed directly to the user's provider account.**

**Requires:** the companion [LLM-Panel](https://github.com/dominiclynchwoodlands-ui/LLM-Panel) MCP, which lets Claude call other providers (DeepSeek, Kimi, or any OpenAI-compatible endpoint) without you leaving Claude Code.

1. Summarize what will be sent: files changed, diff size, estimated context
2. Present the approval checkpoint:
   > **Independent Review — Approval Required**
   > Scope: [files/lines]. I'll send this to [provider] via LLM-Panel, billed to your provider account.
   > Approve? (yes/no — or name a different provider, e.g. `deepseek`, `kimi`)
   > Want to fan out across multiple providers for broader coverage? (yes/no)
3. **STOP and wait for approval. Do not call any panel tool without it.**
4. If approved → use the LLM-Panel skill (if installed) or call `panel_code_review` / `panel_consult` directly:
   - For a single provider: `panel_code_review` with the diff and focus areas
   - For fan-out across providers: `panel_consult` with the list of providers the user approved
   - If Claude's Phase 5 evaluation found issues, mention them: "Claude flagged X — do you agree?"
   - If the panel reviewer and Claude disagree on a finding, present both positions to the user
5. If declined → proceed to Phase 6

<!-- ===== END OPTIONAL ===== -->

### Phase 6: Ship
**Adapt to project type** — discover the project's actual build/test/deploy commands rather than assuming a stack. Check `package.json` scripts, `Makefile`, `pyproject.toml`, `Cargo.toml`, `CLAUDE.md`, or equivalent.

**Universal steps (always):**
1. **Tests** — run the project's test suite. Examples: `pytest`, `cargo test`, `go test ./...`, `pnpm test`, `npm test`, `ruby test`
2. **Type/lint checks** — if applicable: `tsc --noEmit`, `mypy`, `ruff check`, `cargo check`, `eslint`
3. **Build** — if the project has a build step: `pnpm build`, `cargo build --release`, `go build`, etc.

**Deploy (if applicable — project-dependent):**
4. Run the project's deploy command (check CLAUDE.md for the canonical deploy command)
5. Smoke-test the deployed change — hit an endpoint, run a verification script, check logs, or run the model and inspect output

**Docs:**
6. If the project keeps living-state docs (e.g. the companion [doc-template](https://github.com/dominiclynchwoodlands-ui/claude-doc-template) standard), update `docs/handover.md` and create `docs/sessions/session-N.md` per the project's CLAUDE.md doc standard. Otherwise, summarize what changed in the conversation.

## Critical Reminders
- NEVER self-evaluate your own code changes — Phase 5 exists for a reason
- NEVER bypass safety checks (--no-verify, --force, skip-tests) to make a deploy happen — fix the root cause
- NEVER ship a partial fix — if Phase 5 finds a real issue, fix it before proceeding
- NEVER skip the Phase 3 checkpoint — user approval is the contract, not a formality
- Evidence before assertions — verify state before claiming something is working, broken, or fixed
- For ML: NEVER claim a metric improved without a controlled comparison (same seed, same data split, same eval)
- For infra: NEVER run destructive remote commands (rm -rf, DROP TABLE, volume removal) without verifying current state first
- For distributed systems: NEVER assume a restart is safe — check for in-flight state that would be lost
