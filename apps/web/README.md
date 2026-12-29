# web

The website of Next Airlines, on Next.js 16. See the [root README](../../README.md) for the project.

```bash
pnpm dev                 # from the repo root: localhost:3000 (and Storybook)
pnpm --filter web test   # after a build
```

- `app`: the pages.
- `components`: what several pages share. The building blocks are in `packages/design-system`.
- `tests/smoke.test.ts`: the one browser check (ADR 0016). A new page gets a line in it.

Agents: read [AGENTS.md](AGENTS.md) before changing Next.js or ui-sdk code.
