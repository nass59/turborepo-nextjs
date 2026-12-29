<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## ui-sdk

Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt` in `packages/design-system`, the only package that imports it (ADR 0022). To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## Design system components

Add a component to `packages/design-system` only when a feature needs it, with its Storybook story in `apps/storybook/stories/`. Follow [the design rules](../../docs/agents/design-rules.md).

`npx shadcn@latest add <name>`, run from this directory, writes to `packages/design-system/src/components/ui/`. Use the result as a draft: it names shadcn's colours, which don't exist here, so rename them, and add what it imports to `packages/design-system/package.json`. Never run `shadcn init`: it overwrites `lib/utils.ts` and the theme.
