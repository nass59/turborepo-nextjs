# Turborepo Next.js

A learning site where each topic from Next.js, Turborepo, Vercel and AI has an Experiment: a page where you use the real code, see what it did and when, then read why.

**[turborepo-nextjs.vercel.app](https://turborepo-nextjs.vercel.app/)** · watch the Factory work at **[/factory](https://turborepo-nextjs.vercel.app/factory)**

The plan lives in [#126](https://github.com/nass59/turborepo-nextjs/issues/126), the vocabulary in [CONTEXT.md](CONTEXT.md) and the decisions in [docs/adr](docs/adr/).

## How it works

Every Experiment is built on a **Demo**, the real code it is about, and a **Visualization**, which draws a **Trace**: the ordered, timed events the Demo emits when it runs, such as heart pressed, cache hit or token received. An Experiment uses one of two formats ([ADR 0019](docs/adr/0019-hands-on-format-replaces-steps.md)).

### Hands-on format

One page where a visitor uses the Demo first and reads after. [Why do some like buttons feel instant?](https://turborepo-nextjs.vercel.app/score-first-check-later) is the first one. From top to bottom:

1. **Try it.** The Demo runs in the page: press something, change a setting, compare.
2. **Timeline.** The visitor's own press, with the times their browser measured. Until the first press, it shows a recorded one, and says so.
3. **Prediction.** Guess what happens in the surprising case, then make it happen.
4. **Code.** Before and after, read from the files that run.
5. **Depth.** In plain words, Using it well, or Under the hood. Each has something to do, and none is locked.
6. **Challenge.** Something broken to repair. Repairing it, or seeing the solution, marks the Experiment as Finished.

A bar at the bottom slows time down, shows where each part runs and the events of the last press (**X-ray**), and finds every other question.

The package exports its own `page.tsx`, and `visits.ts` lists what a visitor does on it: the browser check plays each visit on the real build. A version that isn't live yet sits in the package's `preview/` folder and shows at `/preview/<slug>`.

### Steps format

The older format, which the other Experiments use until each is converted or removed: numbered **Steps** explain an animated Visualization.

- **Run.** On a **Live Experiment**, a visitor can press Run. The site then executes the real Demo and streams each Trace event to the Visualization as it happens.
- **Replay.** Past 10 Runs a day per visitor, or when the AI budget is used up, the Visualization replays the Reference Trace instead, and labels it as a Replay.
- **Steps.** Each Step is anchored to a kind of event in the Trace, so the Steps stay correct when the Trace is re-recorded.

<img src="docs/images/architecture.svg" alt="A package in the Steps format (Steps, Visualization, Demo, Reference Trace) feeds the site through registry.ts; a visitor reads the Steps on apps/web and starts a Run on /api/run, which runs the Demo and streams Trace events back, or a Replay past the quota." width="100%">

### In both formats

When an Experiment is written, `record` runs its Demo and stores the Trace with the exact framework versions it ran on (**Tested On**). This **Reference Trace** is what the page shows until the visitor runs the Demo.

When you add an Experiment, you don't edit the web app. `registry.ts` finds every package under `experiments/` and generates the site's list of Experiments ([ADR 0015](docs/adr/0015-one-package-per-experiment.md)).

## The Factory

The **Factory** is the automated loop that turns an official Source (a blog post, a changelog entry or a post on X) into a merged Experiment, then keeps every Experiment current. It is a chain of **Stations**, each run by one GitHub Actions workflow. Two **Gates** are where the maintainer decides and the Factory waits: agents draft, a human merges ([ADR 0014](docs/adr/0014-ai-drafted-human-merged.md), [ADR 0018](docs/adr/archive/0018-shared-software-factory-with-upgrade-prs.md)).

<img src="docs/images/factory.svg" alt="The Factory: Sources go to Intake, Triage, Gate: confirm, Draft, Publish, CI and Code review, Gate: merge and Ship. Retest opens a PR that merges itself once CI passes when only versions and Traces changed, and a needs-triage issue otherwise. Report posts the weekly numbers." width="100%">

| Station | Workflow | When (UTC) | What it may do |
| --- | --- | --- | --- |
| Intake | [`source-intake.yml`](.github/workflows/source-intake.yml) | daily 06:00 | Open one `needs-triage` issue per new feed item |
| Triage | [`source-triage.yml`](.github/workflows/source-triage.yml) | daily 06:30 | Comment its proposal; never touch a label or close |
| Draft | [`experiment-draft.yml`](.github/workflows/experiment-draft.yml) | daily 07:00 | Commit with a read-only token; a second job opens the PR. Never merge |
| CI | [`ci.yml`](.github/workflows/ci.yml), [`code-review.yml`](.github/workflows/code-review.yml) | every PR | Block the merge on a failed check, or on a bug or security issue found by Claude's review (`pr-review` skill; nits only comment, Retest PRs skip it) |
| Ship | Vercel | on merge | Deploy `main` |
| Retest | [`retest.yml`](.github/workflows/retest.yml) | daily 05:00 | Merge itself once CI passes, only if it changed nothing but versions and Reference Traces |
| Report | [`factory-report.yml`](.github/workflows/factory-report.yml) | Mondays 08:00 | Post the week's numbers on the pinned issue |

The agents follow the **Station skills** in [`.claude/skills`](.claude/skills): `source-triage`, `experiment-draft`, `pr-review`, and the writing skills a draft uses (`experiment-analogy`, `experiment-visualization`, `experiment-writing`). `pnpm check:experiments` enforces the writing limits, so the merge Gate never has to.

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
pnpm lint                 # Lint and format check with Vite+ (vp check), then the skills CLAUDE.md names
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
experiments/*               One package per Experiment: Demo, Reference Trace, and its page or its Steps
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
