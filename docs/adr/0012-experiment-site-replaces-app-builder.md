# 0012: Replace the AI App Builder with a static Experiment site

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-05
**Amended by:** [ADR-0019](0019-hands-on-format-replaces-steps.md): a press that calls no paid service and stores nothing has no quota or bot check

The project stops being an AI App Builder starter (Clerk, Prisma/Postgres, Inngest, E2B, Credits) and becomes a learning site of Experiments about Next.js, Turborepo, Vercel and AI. The builder needed auth, a database, sandboxes and paid AI just to be shown off. A content site can be almost entirely static, which is cheaper to run and a better showcase of Cache Components and PPR. There are no accounts and no database. Progress and bookmarks live in `localStorage`, comments go to GitHub Discussions, and new Experiments are announced through an RSS feed. The only server state is a small Redis store for the live Run quota. The old builder code stays in git history and gets no write-up.

## Considered Options

- **Keep the builder as one Experiment**: rejected, because it carries the full auth/DB/sandbox cost for a single page.
- **Builder and site side by side in the monorepo**: rejected, because it means maintaining two products.
- **Accounts for progress tracking**: deferred. If they are added later, `localStorage` progress migrates into them.

## Consequences

Supersedes [0005](archive/0005-database-selection-for-user-data.md) and [0006](archive/0006-authentication-flow-implementation.md). AI Demos protect their spend with an AI Gateway monthly budget ($20), 10 live Runs per visitor per day and BotID, and fall back to a Replay once the quota is reached.
