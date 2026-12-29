# 0022: Next Airlines, a concrete starter, replaces the Experiment site

**Status:** Accepted
**Date:** 2026-12-29
**Supersedes:** [0012](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0012-experiment-site-replaces-app-builder.md), [0013](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0013-trace-driven-visualization.md), [0014](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0014-ai-drafted-human-merged.md), [0015](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0015-one-package-per-experiment.md), [0017](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0017-anatomy-house-style-for-visualizations.md), [0019](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0019-hands-on-format-replaces-steps.md), [0021](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0021-hands-on-kit-not-engine.md)
**Amends:** [0016](0016-vitest-and-one-generic-smoke-check.md) and [0020](0020-few-design-choices-checked-by-lint.md)

Each Experiment is a small product of its own, with its Demo, timeline, Prediction and Challenge. Little of that work serves the next one, and none of it is code a developer would reuse in a real project.

The project becomes a Next.js and Turborepo starter built around one concrete app: the website of **Next Airlines**, a fictional airline that flies small turboprops between invented islands. It grows one feature at a time, and each feature uses the practices it really needs.

Three goals, in this order when they conflict:

1. **A starter:** clean code that a developer can clone and keep.
2. **A lab:** a realistic app on which to try each new release.
3. **A showcase:** a site that explains its own practices.

The test for every feature: "would I keep this in a real project?"

## Rules

- **Start simple, and add something only when a feature needs it.** This covers the database, the second app, packages and libraries. Why it arrived is part of the Story.
- **One version of the code.** A Chapter shows before and after with pictures and a few lines of code. A git tag marks the end of each Chapter, and old tags are never upgraded.
- **The learning layer can be removed.** The Chapters, the "Behind this page" panel and `/story` live in one package, linked to pages by their address. The airline's code never refers to it.
- **`main` uses stable features only.** Canary and experimental features are tried on a branch. `@ui-sdk` is the one exception, chosen because it is promising: its version is pinned exactly, and only `design-system` imports it.
- **The app runs locally without an account.**
- **Comments explain a decision, never a line,** in three lines at most.

## First version

Home, about, baggage rules, a page per island, the map of air routes, the panel and `/story` with two Chapters. It is built on the `next-airlines` branch, and the Experiments stay online until it is ready.

Flights and their database, booking, seats, the operations app, live departures and boarding passes come later, one Chapter at a time. The database is chosen when flights need it; SQLite is the default candidate, because it needs nothing installed.

Real payment, passports, connecting flights and loyalty points stay out: they are a lot of work and teach little about the stack.

## Considered Options

- **Keep the Experiments beside the airline:** rejected. It means maintaining two products, and a starter shouldn't carry 11 unrelated packages.
- **A bookshop, a photography print shop or a karting centre:** good subjects, but the airline was preferred. Direct flights, one time zone and small planes keep it simple.
- **A switch that shows each page before a feature:** rejected. Old and new code would live side by side.
- **A branch or a folder per stage:** rejected. Every upgrade would have to be repeated on each one.
- **shadcn/ui on Base UI,** which is stable: rejected in favour of `@ui-sdk`, knowing that a beta can break.

## Consequences

- The Experiments, the Factory, their packages, workflows and skills are removed on the `next-airlines` branch. The `experiments-final` tag keeps their last version.
- ADR 0016 still sets the tools (Vitest and one browser check), but no longer builds its cases from Experiments. ADR 0020 still sets named colours and short scales, without X-ray.
- The superseded ADRs and the whole `archive/` folder are removed with the code they describe: a starter shouldn't explain code it no longer has. They stay at the `experiments-final` tag, and the remaining ADRs keep their numbers.
- **Revisit** if a Chapter regularly needs more than two pull requests, or if the learning layer costs more than the features it explains.
