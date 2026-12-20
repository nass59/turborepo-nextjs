# Agent learnings

Lessons from local work in this repo: tooling, git, the dev server, the agent's environment. They stay out of pull request descriptions, whose `## Learnings` section covers only the change itself. A weekly scheduled task reads both and opens a "Weekly learnings" issue.

Append one dated line per lesson, newest first, with the workaround. Never write secrets, tokens, email addresses, personal names, machine names or absolute paths from a home folder here: this file is public.

- 2026-12-20: in a factory worktree, `pnpm install` picks a store inside the worktree and aborts, asking to purge `node_modules` with no TTY. Pass the store the modules were installed from: `pnpm install --offline --store-dir=<path from storeDir in node_modules/.modules.yaml>`. Warning: when the lockfile needs resolving, the offline install rewrites it without the optional native binaries of other platforms (`@next/swc-*`, `@turbo/*`), which breaks builds on CI and Vercel. When adding a dependency, edit only the importer entry in `pnpm-lock.yaml` by hand (copy the version already locked elsewhere), then check it with `pnpm install --frozen-lockfile --offline --store-dir=<same path>`, which must print "Lockfile is up to date".
- 2026-12-20: React escapes an apostrophe as `&#x27;` in `renderToStaticMarkup`, so a "no digit in the text" test fails on it. Decode the entities before matching.
- 2026-12-17: `apps/web/generated/experiments.ts` is gitignored and rebuilt only when `pnpm dev` or `pnpm build` starts. After editing a Demo, run `node scripts/registry.ts` in `apps/web`, or a running dev server keeps showing the old code.
- 2026-12-17: auto mode blocks `git reset --hard`. Undo a local commit with `git revert --no-commit <sha>`, then commit.
- 2026-12-17: after a session resumed, the job temp folder variable was empty, so a path built from it pointed at `/tmp`. Use the session's scratchpad folder for temp files.
- 2026-12-17: a Playwright script must run from inside `apps/web` to resolve `playwright`. Put it in `apps/web/scripts/` and delete it afterwards.
