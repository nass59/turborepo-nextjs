# storybook

The component playground for `packages/design-system`, on Storybook with Vite.

```bash
pnpm dev     # from the repo root, with the site: localhost:6006
pnpm --filter storybook build   # static build in storybook-static/
pnpm --filter storybook test    # opens every story in Chromium, plays it and checks its accessibility
```

Stories live in `stories/`. The design system starts empty: add a component only when a feature needs it, with its story here. How to add one (the shadcn CLI with the `ui-sdk-nova` style, written to `packages/design-system/src/components/ui/`) is in [apps/web/AGENTS.md](../web/AGENTS.md#design-system-components).
