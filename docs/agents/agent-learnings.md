# Agent learnings

Lessons from local work in this repo: tooling, git, the dev server, the agent's environment. They stay out of pull request descriptions, whose `## Learnings` section covers only the change itself. A weekly scheduled task reads both and opens a "Weekly learnings" issue.

Append one dated line per lesson, newest first, with the workaround. Never write secrets, tokens, email addresses, personal names, machine names or absolute paths from a home folder here: this file is public.

- 2026-12-28: a Storybook test that follows a link to `#something` ends with "Browser connection was closed while running tests", with no word about the link. Stop the link's own move in the story's `beforeEach` (`event.preventDefault()` on `document`), and leave the real link to a check of the built site.
- 2026-12-27: a global gitignore can hide `.claude/`: `git add -A` then skips new skill files without a word, while changes to tracked ones still show. After adding a file there, look for it in `git status`, and add it with `git add -f <file>`.
- 2026-12-27: in a concurrent test, `expect.poll()` from the global `expect` can fail with "must be called inside a test". Take `expect` from the test's own context: `it("…", async ({ expect }) => …)`.
- 2026-12-27: `pnpm install --prefer-offline` moved an unrelated package back a version in the lockfile. Restore `pnpm-lock.yaml`, run `pnpm install`, and read the lockfile's diff before committing.
- 2026-12-27: a hydration error whose diff shows only your latest edit, old code on the browser's side (`+`), can come from `next dev`'s saved cache: a new browser gets the old bundle too, and saving the file again doesn't help. The same code ran without the error from an empty cache. Stop the dev server, delete `apps/web/.next/dev`, and start it again.
- 2026-12-27: Playwright counts `aria-disabled` as disabled, so `click()` waits until the button works again, then presses it: a test of a hurried press passes or fails for the wrong reason. Use `click({ force: true })` there.
- 2026-12-27: after a story imports a package for the first time, the Storybook tests can fail once with "Cannot read properties of null (reading 'useState')": Vite's cache predates the package, so it loads React twice. Run them again. An empty cache, as in CI, is not affected (5 runs out of 5).
- 2026-12-26: `vp check --fix` follows symlinks: run in a trial folder that linked to this repo's `node_modules`, it reformatted thousands of installed files. Try a tool in a copy (`git archive HEAD`, then `pnpm install --offline`), name the files to check, and leave `--fix` out.
- 2026-12-26: `next start` keeps rendered pages in `apps/web/.next/server/route-cache`, and a build restored from Turbo's cache doesn't clear them. The tests, the thumbnails script and the `verify` skill delete them first. If you run `next start` by hand after a cached build, delete that folder, or you can see the pages of an earlier build.
- 2026-12-22: TypeScript 7 ships no `tsserver`, which `typescript-language-server` relies on. Its own server, `tsc --lsp --stdio`, works for code navigation. Open a file in `apps/web` before asking for references, or uses in unloaded packages are missing.
- 2026-12-17: `apps/web/generated/experiments.ts` is gitignored and rebuilt only when `pnpm dev` or `pnpm build` starts. After editing a Demo, run `node scripts/registry.ts` in `apps/web`, or a running dev server keeps showing the old code.
- 2026-12-17: auto mode blocks `git reset --hard`. Undo a local commit with `git revert --no-commit <sha>`, then commit.
- 2026-12-17: after a session resumed, the job temp folder variable was empty, so a path built from it pointed at `/tmp`. Use the session's scratchpad folder for temp files.
- 2026-12-17: a Playwright script must run from inside `apps/web` to resolve `playwright`. Put it in `apps/web/scripts/` and delete it afterwards.
