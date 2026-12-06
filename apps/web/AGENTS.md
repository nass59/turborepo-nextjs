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

Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt` (resolved from this file's directory). To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## Design system components

`packages/design-system` starts empty: add a component only when a feature needs it, with its Storybook story in `apps/storybook/stories/`.

- Add from this directory: `npx shadcn@latest add <name>`. `components.json` uses the `ui-sdk-nova` style, so the component is built on `@ui-sdk/react` and is written to `packages/design-system/src/components/ui/`.
- The CLI does not install the component's dependencies in the monorepo: add what its imports need (e.g. `@ui-sdk/react`, `class-variance-authority`, `lucide-react`) to `packages/design-system/package.json` yourself.
- Never run `shadcn init` again: in this monorepo it overwrites `lib/utils.ts`, points the aliases at `apps/web`, adds a second font and replaces the theme tokens.
