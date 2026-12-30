## Code standards

Follow `docs/agents/code-standards.md` for every change: robustness, readability, tests, performance and architecture.

## Agent skills

### UI work

Follow `docs/agents/design-rules.md`: named colours and short scales, checked by `pnpm lint`.

For the site's interface, build components with ui-sdk (`.claude/skills/ui-sdk`) and use the `emil:*` skills for motion and polish when they are installed (they are a local plugin, absent in CI and cloud sessions).

Show a rough version of a new page before polishing it.

### Visual changes

Before each pull request that changes what a visitor sees, run `.claude/skills/verify`: it uses the changed pages like a visitor and ends with a report. Put the report in the pull request description.

### Issue tracker

Issues live in GitHub Issues on nass59/turborepo-nextjs (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Pull requests

One or two pull requests per Chapter (ADR 0022). A description says what changed and how it was checked, nothing more. Add a `## Learnings` section only when the change taught something worth reusing. Decisions that are costly to reverse go to `docs/adr/`. Local tooling or environment trouble goes to `docs/agents/agent-learnings.md`, with no secrets or personal data.
