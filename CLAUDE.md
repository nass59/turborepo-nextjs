## Code standards

Follow `docs/agents/code-standards.md` for every change: robustness, readability, tests, performance and architecture.

## Agent skills

### Experiment skills

When drafting or changing an Experiment, use the repo skills in this order:

1. `.claude/skills/experiment-analogy`: choose the Analogy (the scene's place and cast) before drawing or writing.
2. `.claude/skills/experiment-visualization`: draw the Visualization (a trimmed, pinned copy; Experiments import `@workspace/iso-kit`).
3. `.claude/skills/experiment-writing`: write or edit any words (title, intro, Steps, notices, speech bubbles, legend). `pnpm check:experiments` enforces its limits.

### UI work

Follow `docs/agents/design-rules.md`: named colours and short scales, checked by `pnpm lint`.

For the site's interface, build components with ui-sdk (`.claude/skills/ui-sdk`) and use the `emil:*` skills for motion and polish when they are installed (they are a local plugin, absent in CI and cloud sessions).

When an issue prescribes a visitor-facing UI and a simpler option exists, show both before building one out: a rough screenshot (`.claude/skills/experiment-visualization/scripts/capture.mjs`), or both variants behind an unlisted query switch. Once the choice is made, delete the loser in the same PR.

### Visual changes

Before each pull request that changes what a visitor sees, run `.claude/skills/verify`: it uses the changed pages like a visitor and ends with a report. Put the report in the pull request description.

### Issue tracker

Issues live in GitHub Issues on nass59/turborepo-nextjs (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Pull requests and learnings

Every pull request description has, besides what changed and the checks: a Mermaid diagram of the flow it touches, a design decisions table (chosen, rejected and why), and a `## Learnings` section about the change only. Local tooling or environment trouble goes to `docs/agents/agent-learnings.md` instead, with no secrets or personal data. A weekly scheduled task turns both into a "Weekly learnings" issue.
