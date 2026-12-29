# 0015: One Turborepo package per Experiment

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-05
**Amended by:** [ADR-0019](0019-hands-on-format-replaces-steps.md): a Hands-on package declares `format` and exports its own page, instead of Steps and a Visualization file

Each Experiment is a workspace package, `experiments/<slug>/`, holding its definition and Steps (`experiment.ts`), its Demo code, its Visualization (`visualization.tsx`, imported by `apps/web`), its `reference-trace.json`, and a `package.json` with two tasks: `record` (run the Demo, write the Trace) and `check` (anchors present, Sources reachable). Tested On is the installed `next` / `turbo` / `ai` versions, written into the Reference Trace by `record`; `check` fails when they differ from those installed now, so it can't drift. One folder = one Experiment = one pull request, the easiest unit for an agent to draft and a human to review. The site also uses Turborepo the way it teaches it: CI runs `turbo run check --affected`, and the daily Retest is a cached `turbo run record`.

## Considered Options

- **MDX files plus routes inside `apps/web`**: rejected, because one Experiment would be spread across several folders, and Tested On would be a hand-maintained field.
- **Headless CMS**: rejected, because agent-written pull requests need the content in git.

## Consequences

`apps/web` discovers Experiment packages at build time: a script writes a generated registry from `experiments/*`, so adding an Experiment needs no edit to the web app. Steps are typed data rather than MDX, so `check` can validate them; MDX can come back if a Step needs rich components.
