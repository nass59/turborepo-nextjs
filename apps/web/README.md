# web

The Next.js 16 site: every Experiment's Steps and Visualization, the Run API and the `/factory` page. See the [root README](../../README.md) for how it fits together.

```bash
pnpm dev          # from the repo root: localhost:3000 (and Storybook)
pnpm --filter web test
```

`pnpm dev`, `build` and `typecheck` first run `scripts/registry.ts`, which finds every package under `experiments/` and writes `generated/experiments.ts` (ADR 0015) and `generated/redirects.ts`. Never edit those files.

## Where things are

- `app/(site)`: every page with the header, side menu and footer. The two folders in brackets add nothing to a URL.
- `app/(site)/[experiment]/[step]`: an Experiment's Step pages.
- `app/(hands-on)`: Hands-on Experiments, which fill the screen alone (ADR 0019). `/<slug>` shows a live one, or leads to Step 1 of one with Steps; `/preview/<slug>` shows one that isn't live yet, and no page links to it.
- `app/api/run/[experiment]`: starts a Run and streams its Trace. `lib/run-handler.ts` holds the guards: BotID, then the daily quota in `lib/run-quota.ts`.
- `app/(site)/demos/[experiment]`: the Demo pages a Run requests.
- `app/(site)/factory` and `lib/factory*.ts`: the `/factory` page.
- `tests/smoke.test.ts`: the one browser check of every Step and every Hands-on page (ADR 0016). It plays every visit, except on a pull request and in the factory (`pnpm test:changed`): `scripts/smoke-visits.ts` chooses there.

## Environment

Nothing is required locally. On Vercel:

- `KV_REST_API_URL` or `UPSTASH_REDIS_REST_URL` (with its token): a Redis store for the Run quota. Without one, the quota is counted per server instance.
- BotID runs only on Vercel; elsewhere every request passes.

Agents: read [AGENTS.md](AGENTS.md) before changing Next.js or ui-sdk code.
