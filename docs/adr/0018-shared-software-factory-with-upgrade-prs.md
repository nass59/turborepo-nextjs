# 0018: Every Factory runs shared Stations, pinned and upgraded through a Gate

**Status:** Superseded by [factory ADR 0012](https://github.com/nass59/factory/blob/main/docs/adr/0012-repo-split-and-turborepo-nextjs-as-project-one.md) (private repo for now): the Software Factory moves to its own `factory` repo, where the Engine is a plain process on the Maintainer's laptop ([factory ADR 0022](https://github.com/nass59/factory/blob/main/docs/adr/0022-the-engine-is-a-plain-process.md)), and this site becomes its first project. Reusable Actions workflows were dropped because they cannot run locally, wait at a Gate or serve GitLab and Jira projects.
**Date:** 2026-12-12

Other projects (Luna, Pulse, later francetv) should get a Factory without repeating the days of decisions this one took. A separate repo, `software-factory`, will hold the Software Factory: the shared Stations as reusable GitHub Actions workflows, the generic skills (a Claude Code plugin) and a builder skill that sets up a new project's Factory. Each project keeps only its own config, `CONTEXT.md` and Station skills. A project pins a version (`@v1`), and each new version reaches it as an upgrade pull request (Dependabot) that a human merges. A change to the Factory goes through a Gate, like every other change to the line.

## Considered Options

- **Projects track `@main`**: rejected, because one bad change would break every line at once with no human in the loop.
- **The builder copies full workflows into each repo**: rejected, because copies drift and upgrades could not reach them.
- **GitLab support from the start**: deferred until a francetv project needs it and its policy allows an outside dependency.

## Consequences

This site moves onto `software-factory@v1` first, with no visible change, before the builder is written or run on another project. Extraction waits until two weekly Reports (about 2026-12-24) show which Stations work: only those go into v1. Intake and Retest stay project-only Stations.
