# 0014: AI drafts Experiments, a human merges them

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-05

A daily scheduled agent reads the Next.js blog, Turborepo blog and Vercel changelog feeds and opens a GitHub issue (`needs-triage`) for each new Source. Posts on X are added as issues by hand, because the X API is paid and scraping breaks its terms. From issues marked `ready-for-agent`, the agent drafts **at most one** new Experiment a day as a pull request. New Experiments are always merged by a human. Only Retest pull requests auto-merge: refreshed Reference Trace and Tested On after a framework bump. These are checked by machine and aren't editorial. A wrong, unreviewed lesson on the site's own domain costs more than a slower pace.

## Considered Options

- **Fully automatic merge**: rejected, because a learning site can't publish unreviewed explanations.
- **Generated on request at runtime**: rejected, because of unreviewed quality and an AI bill on every visit.
- **Handwritten only**: rejected, because it's too slow to keep up with the frameworks.

## Consequences

Every pull request must pass these machine checks: the build passes, the Demo runs, the Reference Trace is recorded, every Step's anchor exists in the Trace, every Step page renders in a browser without console errors, a Live Experiment's Run reaches the Visualization (ADR 0016), and the Sources return 200. A Retest that breaks opens an issue instead of a pull request, and that issue is often a new Experiment in itself.
