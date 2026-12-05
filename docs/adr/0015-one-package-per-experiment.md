# 0015: One Turborepo package per Experiment

**Status:** Accepted
**Date:** 2026-12-05

Each Experiment is a workspace package, `experiments/<slug>/`, holding its Steps (`steps.mdx`), its Demo code (imported by `apps/web`), its `reference-trace.json`, and a `package.json` with two tasks: `record` (run the Demo, write the Trace) and `check` (anchors present, Sources reachable). Tested On is read from that `package.json`'s `next` / `turbo` / `ai` versions, so it can't drift. One folder = one Experiment = one pull request, the easiest unit for an agent to draft and a human to review. The site also uses Turborepo the way it teaches it: CI runs `turbo run check --affected`, and the daily Retest is a cached `turbo run record`.

## Considered Options

- **MDX files plus routes inside `apps/web`**: rejected, because one Experiment would be spread across several folders, and Tested On would be a hand-maintained field.
- **Headless CMS**: rejected, because agent-written pull requests need the content in git.

## Consequences

`apps/web` must discover Experiment packages at build time (a generated registry or a workspace glob).
