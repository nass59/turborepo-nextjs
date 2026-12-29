# 0016: Vitest for everything, one generic browser smoke check

**Status:** Accepted
**Date:** 2026-12-06
**Supersedes:** [ADR-0004](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/archive/0004-testing-strategy-proposal.md)
**Amended by:** [ADR-0022](0022-next-airlines-replaces-experiment-site.md): the check no longer builds its cases from Experiments

Logic is tested with Vitest (`vp test`). Browser behaviour is covered by **one** spec, `apps/web/tests/smoke.test.ts`. It drives Chromium with the `playwright` library inside the same Vitest suite, against `next start` on the production build. It builds its cases from the Experiment registry. On every Step page of every Experiment, it checks that the page returns 200 and shows the Step's title, that the Visualization renders, and that there are no console errors. The only allowed console error is the `/_vercel/insights/script.js` 404 that every local `next start` produces. For every Live Experiment, it presses **Run live** on Step 1 and waits for the stage to show "Your Run" with no "Run failed", then moves to the next Step and checks that the Run is still shown. Nothing visual or timed is asserted.

The registry is the only source of test cases, so adding an Experiment needs no test code (ADR 0015). The check is one of the machine checks in ADR 0014, so a human reviews the lesson instead of clicking through the page. Failing on any console error is deliberate: a Retest that brings in a hydration error has broken something, and ADR 0014 says it should open an issue rather than auto-merge.

Since 2026-12-28, a pull request opens every page but plays the `visits` and `finishes` (ADR 0019) of only the Hands-on Experiments it changes, plus the newest one when it changes shared code. Since 2026-12-29 the factory's own check does the same (`pnpm test:changed`), because its pull request plays them again in CI. Every other run plays them all: each merge to `main`, the Retest and `pnpm test`. Visits are the slow part, and each new Experiment adds more. The trade-off: shared code that breaks another Experiment's visit is caught just after the merge, not before.

## Considered Options

- **`@playwright/test` as a separate runner**: rejected. It adds a second runner, its own config, and a separate Turbo task and CI step, and the registry would have to be imported into its config. The trade-off: there's no Playwright trace viewer or HTML report. On failure, the spec saves a screenshot as a CI artifact.
- **React Testing Library, Storybook test runner or visual snapshots**: rejected. A Visualization is checked through its Trace (ADR 0013), and snapshots would break whenever an Experiment is restyled.
- **Timing assertions in the browser**: rejected because they're flaky on CI runners. Timing is asserted on the server in `apps/web/tests/run.test.ts`.
- **Checking the Vercel preview**: deferred. The agent's sandbox can't reach preview hosts. Deployment protection on the Run endpoint is a property of the platform, not of any one Experiment, so it's checked by hand until it breaks.
