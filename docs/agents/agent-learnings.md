# Agent learnings

Lessons from local work in this repo: tooling, git, the dev server, the agent's environment. They stay out of pull request descriptions, whose `## Learnings` section covers only the change itself. A weekly scheduled task reads both and opens a "Weekly learnings" issue.

Append one dated line per lesson, newest first, with the workaround. Never write secrets, tokens, email addresses, personal names, machine names or absolute paths from a home folder here: this file is public.

- 2026-12-19: `turbo setup` refuses to run in a copy of a Demo nested inside this repo ("ambiguous setup roots"). Copy the Demo to a temp folder, `git init` it, and run `turbo setup` there, then copy `turbo.lock` back.
- 2026-12-19: downloads from nodejs.org and the npm registry were throttled for a few minutes in the CI sandbox, and `turbo setup` failed with "download time limit exceeded". A retry a minute later took 2 s. Test a download with `curl --max-time` before blaming the code.
- 2026-12-19: a Playwright script outside `apps/web` can load it with `createRequire("<repo>/apps/web/package.json")("playwright")`, so nothing has to be written into `apps/web/scripts/`.
- 2026-12-17: `apps/web/generated/experiments.ts` is gitignored and rebuilt only when `pnpm dev` or `pnpm build` starts. After editing a Demo, run `node scripts/registry.ts` in `apps/web`, or a running dev server keeps showing the old code.
- 2026-12-17: auto mode blocks `git reset --hard`. Undo a local commit with `git revert --no-commit <sha>`, then commit.
- 2026-12-17: after a session resumed, the job temp folder variable was empty, so a path built from it pointed at `/tmp`. Use the session's scratchpad folder for temp files.
- 2026-12-17: a Playwright script must run from inside `apps/web` to resolve `playwright`. Put it in `apps/web/scripts/` and delete it afterwards.
