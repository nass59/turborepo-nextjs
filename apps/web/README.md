# web

The Next.js 16 site: every Experiment's Steps and Visualization, the Run API and the `/factory` page. See the [root README](../../README.md) for how it fits together.

```bash
pnpm dev          # from the repo root: localhost:3000 (and Storybook)
pnpm --filter web test
```

`pnpm dev`, `build` and `typecheck` first run `scripts/registry.ts`, which finds every package under `experiments/` and writes `generated/experiments.ts` (ADR 0015). Never edit that file.

## Where things are

- `app/[experiment]/[step]`: an Experiment's Step pages.
- `app/api/run/[experiment]`: starts a Run and streams its Trace. `lib/run-handler.ts` holds the guards: BotID, then the daily quota in `lib/run-quota.ts`.
- `app/demos/[experiment]`: the Demo pages a Run requests.
- `app/factory` and `lib/factory*.ts`: the `/factory` page.
- `tests/smoke.test.ts`: the one browser check of every Step (ADR 0016).

## Environment

Nothing is required locally. On Vercel:

- `KV_REST_API_URL` or `UPSTASH_REDIS_REST_URL` (with its token): a Redis store for the Run quota. Without one, the quota is counted per server instance.
- BotID runs only on Vercel; elsewhere every request passes.

Agents: read [AGENTS.md](AGENTS.md) before changing Next.js or ui-sdk code.
