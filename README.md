# Turborepo Next.js

A learning site where each topic from Next.js, Turborepo, Vercel and AI is explored step by step in an Experiment and demonstrated live on the site itself.

**[turborepo-nextjs.vercel.app](https://turborepo-nextjs.vercel.app/)**

The plan lives in [#126](https://github.com/nass59/turborepo-nextjs/issues/126), the vocabulary in [CONTEXT.md](CONTEXT.md) and the decisions in [docs/adr](docs/adr/).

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
pnpm test                 # Run the Vitest suites (vp test)
pnpm check:experiments    # Check every Experiment: Trace, anchors, Sources
pnpm --filter @experiments/<slug> record   # Re-record an Experiment's Reference Trace
```

## Structure

```
apps/web                    Next.js site
apps/storybook              Component playground
experiments/*               One package per Experiment: Steps, Demo, Visualization, Reference Trace
packages/design-system      Shared UI (shadcn components, ui-sdk styles)
packages/trace              Trace contract: schema, Step resolution, the shared check
packages/source-intake      Daily job: opens a needs-triage issue for each new item in the official feeds
packages/typescript-config  Shared TypeScript configs
```

## History

Until December 2026 this repository was an AI App Builder starter: users chatted with an agent that generated Next.js apps in E2B sandboxes, with Clerk auth, Prisma on Postgres, Inngest jobs, tRPC and a credit system. [ADR 0012](docs/adr/0012-experiment-site-replaces-app-builder.md) records why it became an Experiment site. The old code is in the git history before [#127](https://github.com/nass59/turborepo-nextjs/issues/127).

## License

MIT, see [license.md](license.md).
