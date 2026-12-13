# Turborepo Next.js

A learning site where each topic from Next.js, Turborepo, Vercel and AI is explored step by step in an Experiment and demonstrated live on the site itself.

**[turborepo-nextjs.vercel.app](https://turborepo-nextjs.vercel.app/)** · watch the Factory work at **[/factory](https://turborepo-nextjs.vercel.app/factory)**

The plan lives in [#126](https://github.com/nass59/turborepo-nextjs/issues/126), the vocabulary in [CONTEXT.md](CONTEXT.md) and the decisions in [docs/adr](docs/adr/).

## How it works

Every Experiment explains one topic in numbered **Steps** over an animated **Visualization**. The Visualization draws a **Trace**: the ordered, timed events that a **Demo** emits when it runs, such as shell sent, cache hit or token received. The Demo is the real code the Experiment is about.

- **Reference Trace.** When an Experiment is written, `record` runs its Demo and stores the Trace together with the exact framework versions it ran on (**Tested On**). The page shows this Trace by default.
- **Run.** On a **Live Experiment**, a visitor can press Run. The site then executes the real Demo and streams each Trace event to the Visualization as it happens.
- **Replay.** Past 10 Runs a day per visitor, or when the AI budget is used up, the Visualization replays the Reference Trace instead, and labels it as a Replay.
- **Steps.** Each Step is anchored to a kind of event in the Trace, so the Steps stay correct when the Trace is re-recorded.

```mermaid
flowchart LR
    subgraph pkg["experiments/[slug]: one package per Experiment"]
        direction TB
        story["experiment.ts · story.ts<br/>title, Steps, Sources"]
        demo["run.ts · app/page.tsx<br/>the Demo"]
        viz["visualization.tsx<br/>built on iso-kit"]
        ref[("reference-trace.json<br/>Trace + Tested On")]
        demo -- "pnpm record" --> ref
    end

    trace["packages/trace<br/>schema · Step resolution · check"]
    registry["apps/web/scripts/registry.ts<br/>finds every Experiment"]
    web["apps/web<br/>Next.js 16 on Vercel"]
    api["/api/run/[slug]<br/>BotID · 10 Runs a day"]
    visitor(("Visitor"))

    trace -. validates .-> ref
    pkg --> registry --> web
    visitor <-- "Steps over the Visualization" --> web
    web -- "Run" --> api
    api -- "runs" --> demo
    api -. "Trace events as they happen,<br/>or a Replay signal" .-> web
```

When you add an Experiment, you don't edit the web app. `registry.ts` finds every package under `experiments/` and generates the site's list of Experiments ([ADR 0015](docs/adr/0015-one-package-per-experiment.md)).

## The Factory

The **Factory** is the automated loop that turns an official Source (a blog post, a changelog entry or a post on X) into a merged Experiment, then keeps every Experiment current. It is a chain of **Stations**, each run by one GitHub Actions workflow. Two **Gates** are where the maintainer decides and the Factory waits: agents draft, a human merges ([ADR 0014](docs/adr/0014-ai-drafted-human-merged.md), [ADR 0018](docs/adr/0018-shared-software-factory-with-upgrade-prs.md)).

```mermaid
flowchart TD
    feeds[/"Official feeds<br/>Next.js · Turborepo · React · Vercel · Claude"/]
    manual[/"Post on X<br/>New Source issue template"/]

    intake["<b>Intake</b> · 06:00<br/>opens a needs-triage issue per new item"]
    triage["<b>Triage</b> · 06:30 · Sonnet<br/>comments a proposal;<br/>the workflow adds triage-proposed"]
    gate1{{"<b>Gate: confirm</b><br/>maintainer labels ready-for-agent"}}
    draft["<b>Draft</b> · 07:00 · Opus<br/>read-only token: writes the Experiment<br/>and records its Reference Trace"]
    publish["publish job<br/>refuses .github/ changes,<br/>pushes draft/ branch, opens PR"]
    ci["<b>CI</b><br/>lint · typecheck · build · sherif ·<br/>tests · check:experiments · boundaries"]
    gate2{{"<b>Gate: merge</b><br/>maintainer reviews and merges"}}
    ship["<b>Ship</b><br/>Vercel deploys main"]
    retest["<b>Retest</b> · 05:00 daily<br/>bumps framework versions,<br/>re-records every Reference Trace"]
    report["<b>Report</b> · Mondays 08:00<br/>weekly numbers on pinned issue #211"]
    wontfix(["wontfix / needs-info"])

    feeds --> intake
    manual --> triage
    intake --> triage --> gate1
    gate1 -- "no" --> wontfix
    gate1 -- "yes" --> draft --> publish --> ci --> gate2 --> ship
    ship --> retest
    retest -- "only versions and Traces changed:<br/>auto-merge once CI passes" --> ci
    retest -- "anything else changed:<br/>opens a needs-triage issue" --> triage
    ship -.-> report
    retest -.-> report
```

| Station | Workflow | When (UTC) | What it may do |
| --- | --- | --- | --- |
| Intake | [`source-intake.yml`](.github/workflows/source-intake.yml) | daily 06:00 | Open one `needs-triage` issue per new feed item |
| Triage | [`source-triage.yml`](.github/workflows/source-triage.yml) | daily 06:30 | Comment its proposal; never touch a label or close |
| Draft | [`experiment-draft.yml`](.github/workflows/experiment-draft.yml) | daily 07:00 | Commit with a read-only token; a second job opens the PR. Never merge |
| CI | [`ci.yml`](.github/workflows/ci.yml) | every PR | Block the merge on any failed check |
| Ship | Vercel | on merge | Deploy `main` |
| Retest | [`retest.yml`](.github/workflows/retest.yml) | daily 05:00 | Merge itself once CI passes, only if it changed nothing but versions and Reference Traces |
| Report | [`factory-report.yml`](.github/workflows/factory-report.yml) | Mondays 08:00 | Post the week's numbers on the pinned issue |

The agents follow the **Station skills** in [`.claude/skills`](.claude/skills): `source-triage`, `experiment-draft`, and the writing skills a draft uses (`experiment-analogy`, `anatomy`, `experiment-writing`). `pnpm check:experiments` enforces the writing limits, so the merge Gate never has to.

## Getting started

Requires Node.js 26+ and pnpm. No environment variables, database or Docker are needed.

```bash
pnpm install
pnpm dev   # web on localhost:3000, Storybook on localhost:6006
```

## Commands

```bash
pnpm dev                  # Start the web app and Storybook
pnpm build                # Build every app and package
pnpm typecheck            # Type check the workspace
pnpm lint                 # Lint and format check with Vite+ (vp check)
pnpm format               # Fix formatting with Vite+
pnpm check-dependencies   # Validate the workspace with Sherif
pnpm boundaries           # Check that packages import only what they declare
pnpm test                 # Run the Vitest suites (vp test)
pnpm check:experiments    # Check every Experiment: Trace, anchors, Sources, writing limits
pnpm --filter @experiments/<slug> record   # Re-record an Experiment's Reference Trace
```

## Structure

```
apps/web                    Next.js site: Experiments, the Run API, /factory
apps/storybook              Component playground
experiments/*               One package per Experiment: Steps, Demo, Visualization, Reference Trace
packages/trace              Trace contract: schema, Step resolution, the shared check
packages/iso-kit            Isometric drawing kit the Visualizations are built on
packages/design-system      Shared UI (shadcn components, ui-sdk styles)
packages/source-intake      Intake Station: reads the official feeds, opens needs-triage issues
packages/factory-report     Report Station: the weekly numbers on the pinned issue
packages/lint-rules         The repo's own lint rules
packages/typescript-config  Shared TypeScript configs
.github/workflows           One workflow per Station, plus CI
.claude/skills              Station skills and the Experiment writing skills
```

## History

Until December 2026 this repository was an AI App Builder starter: users chatted with an agent that generated Next.js apps in E2B sandboxes, with Clerk auth, Prisma on Postgres, Inngest jobs, tRPC and a credit system. [ADR 0012](docs/adr/0012-experiment-site-replaces-app-builder.md) records why it became an Experiment site. The old code is in the git history before [#127](https://github.com/nass59/turborepo-nextjs/issues/127).

## License

MIT, see [license.md](license.md).
