#!/usr/bin/env node

/**
 * UserPromptSubmit hook — detects work requests and injects an autopilot instruction.
 *
 * Reads the user's prompt from stdin (JSON with transcript_suffix),
 * checks for work-related keywords, and returns additionalContext
 * telling Claude to invoke /autopilot.
 *
 * OPTIONAL: This hook is not required for autopilot to work. It just means
 * you don't have to remember to type `/autopilot` — Claude gets reminded
 * automatically when your message looks like a work request.
 *
 * Install: see README.md → "Wiring the auto-trigger hook"
 */

const WORK_SIGNALS = [
  // Direct action words
  /\b(fix|build|add|implement|create|refactor|update|change|modify|remove|delete|replace|rewrite|rework|migrate|upgrade)\b/i,
  // Bug/issue language
  /\b(bug|broken|error|crash|fail|wrong|issue|problem|doesn'?t work|not working|stopped working)\b/i,
  // Feature language
  /\b(feature|need to|should be|want to|make it|add support|new functionality)\b/i,
  // Imperative tone
  /\b(can you|please|go ahead|do this|handle this|take care of|sort out|deal with)\b/i,
  // Debugging/investigation that implies a fix
  /\b(debug|investigate|figure out why|find out why|look into|diagnose)\b/i,
  // Deployment/shipping
  /\b(deploy|ship|push|release|merge)\b/i,
];

// Things that should NOT trigger autopilot
const QUESTION_SIGNALS = [
  /^(what|how|why|when|where|who|which|can|does|is|are|do|did|has|have|will|would|could|should)\b.*\?$/im,
  /\b(explain|tell me about|what does|how does|describe|show me)\b/i,
];

// Skill invocations — don't interfere
const SKILL_SIGNALS = [
  /^\//,  // Starts with / (slash command)
];

async function main() {
  let input = '';
  for await (const chunk of process.stdin) {
    input += chunk;
  }

  let data;
  try {
    data = JSON.parse(input);
  } catch {
    // Can't parse input, don't interfere
    process.exit(0);
  }

  const prompt = data.transcript_suffix || '';

  // Don't interfere with slash commands
  if (SKILL_SIGNALS.some(r => r.test(prompt.trim()))) {
    process.exit(0);
  }

  // Check if this looks like a pure question (no work implied)
  const isQuestion = QUESTION_SIGNALS.some(r => r.test(prompt.trim()));
  const isWork = WORK_SIGNALS.some(r => r.test(prompt));

  // If it's clearly a question with no work signals, don't trigger
  if (isQuestion && !isWork) {
    process.exit(0);
  }

  // If work signals detected, inject autopilot instruction
  if (isWork) {
    const result = {
      hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: [
          "AUTOPILOT REQUIRED: The user's message describes work (bug fix, feature, refactor, or task).",
          "You MUST invoke /autopilot before responding. Do not skip this.",
          "Do not ask clarifying questions first — autopilot handles triage internally.",
          "The full pipeline runs every time — no severity scaling, no shortcuts."
        ].join(" ")
      }
    };
    process.stdout.write(JSON.stringify(result));
  }

  process.exit(0);
}

main().catch(() => process.exit(0));
