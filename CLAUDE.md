## Code standards

Follow `docs/agents/code-standards.md` for every change: robustness, readability, tests, performance and architecture.

## Agent skills

### Experiment writing

Use `.claude/skills/experiment-writing` whenever you write or edit an Experiment's words: title, summary, intro, Steps, notices, speech bubbles. `pnpm check:experiments` enforces its limits.

### Issue tracker

Issues live in GitHub Issues on nass59/turborepo-nextjs (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
