## Code standards

Follow `docs/agents/code-standards.md` for every change: robustness, readability, tests, performance and architecture.

## Agent skills

### Experiment skills

A new Experiment is one page in the Hands-on format (ADR 0019), with `experiments/score-first-check-later` as the model. `.claude/skills/experiment-draft` lists its parts and the order to build them. For each part, use:

1. `.claude/skills/experiment-visualization`: build the timeline from the visitor's own Trace.
2. `.claude/skills/experiment-analogy`: decide whether the page needs an Analogy, and write it as one short paragraph if it does.
3. `.claude/skills/experiment-writing`: write or edit any words on the page. `pnpm check:experiments` enforces the limits it lists.

The Steps format is only for existing Experiments: the visualization and writing skills keep its rules in their `references/`.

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
