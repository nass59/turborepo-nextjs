# Next Airlines

A Next.js and Turborepo starter built around one concrete app: the website of a fictional airline that flies small turboprops between invented islands. It grows one feature at a time, and explains the practices behind each one.

The plan and its rules are in [ADR 0022](docs/adr/0022-next-airlines-replaces-experiment-site.md), the vocabulary in [CONTEXT.md](CONTEXT.md). Next Airlines is not affiliated with Next.js or Vercel.

## Getting started

Requires Node.js 26+ and pnpm. No account, environment variable or database is needed.

```bash
pnpm install
pnpm dev   # web on localhost:3000, Storybook on localhost:6006
```

## Commands

```bash
pnpm build                # Build every app
pnpm typecheck            # Type check the workspace
pnpm lint                 # Lint and format check with Vite+ (vp check)
pnpm format               # Fix formatting
pnpm test                 # Vitest, the browser check and the stories
pnpm boundaries           # Check that packages import only what they declare
pnpm check-dependencies   # Validate the workspace with Sherif
```

## Structure

```
apps/web                    The airline's website
apps/storybook              Component playground
packages/design-system      Shared components and colours, on ui-sdk
packages/learning           The Story and "Behind this page", which can be removed
packages/lint-rules         The repo's own lint rules
packages/typescript-config  Shared TypeScript configs
```

## History

Until December 2026 this repository was a site of Experiments about Next.js, Turborepo and AI. Its last version is at the [`experiments-final`](https://github.com/nass59/turborepo-nextjs/tree/experiments-final) tag.

## License

MIT, see [license.md](license.md).
