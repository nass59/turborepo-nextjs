# 0019: A hands-on format replaces Steps

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-26
**Amended by:** [ADR-0021](0021-hands-on-kit-not-engine.md): the shared blocks become a Kit, and the list of events moves from Under the hood to X-ray

Visitors watch an Experiment instead of using it: they read numbered Steps beside a drawing, and can finish one without touching its Demo. A new format, the **Hands-on format**, puts the Demo first. A visitor can press something within seconds of opening the page, before reading.

A Hands-on Experiment is one page, in this order:

1. **Question:** the title, with the Topic beside it.
2. **Try it:** the Demo itself, running in the page, with its controls.
3. **Timeline:** the visitor's own Trace, with measured times. The Reference Trace shows until the first Run, labelled as recorded.
4. **Prediction:** the visitor guesses the surprising case, then makes it happen.
5. **Code:** before and after, read from the files that run.
6. **Depth:** In plain words, Using it well and Under the hood, each with something to do. Nothing is locked.
7. **Challenge:** something broken to repair.

`score-first-check-later` is the first to use it. The **Steps format** is transitional: each existing Experiment is later converted or removed, and the Steps code goes with the last one. Until then, both work side by side.

## How the site picks a format

`experiment.ts` declares `format`. Without it, an Experiment uses Steps, so existing ones don't change. A Hands-on package also exports its own page, which the site renders at `/<slug>`, with no code that names a slug (ADR 0015). While it is being built, a new version lives in the package's `preview/` folder and is shown only at an unlisted `/preview/<slug>`, so the live page stays static and unchanged. A new Experiment starts with only that folder: the site lists it once its files move up into the package.

Hands-on pages have no header, side menu or footer. They sit in their own route group, so the site's chrome is never sent to them. The alternative, hiding it by path in the browser, would need a list of slugs there and could flash on load.

An Experiment converted from Steps declares `formerSteps`, how many it had. Its old Step links then redirect to its page, and a visitor who had reached the last Step still has it Finished. The redirect is temporary (307): a browser keeps a permanent one forever, and it would loop if the Steps version ever came back.

## What changes in earlier decisions

- **ADR 0013** still holds: the page draws a real Trace, never an illustration. The Trace now comes from the visitor's own press, in the page, and there are no Steps to anchor.
- **ADR 0015** still holds: one package per Experiment. A Hands-on package holds its page instead of Steps and `visualization.tsx`.
- **ADR 0016** still holds: one generic browser check. A Hands-on page is used, not only opened, so its package can export `visits`, what a visitor does on it, from `visits.ts`. The check plays each one on the real build, Server Action included. It can also export `finishes`, each way to solve the Challenge or see its solution: the check plays them too, and reads that the site remembers the Experiment as Finished.
- **ADR 0017** applies only to the Steps format. A Hands-on Experiment has no isometric scene: its Visualization is the timeline.
- **The Analogy becomes optional.** It is used only when it makes the idea quicker to grasp, as one short paragraph.
- **ADR 0012's quota** and bot check don't cover a press that calls no paid service and stores nothing. Ten a day would be gone in a minute, and a check before each press could distort the times shown. The Demo's Server Action must then accept only listed values, and its wait must be short.

## Considered Options

- **Keep Steps and add more interaction to them:** rejected. The Demo would still come after the reading, and each Step shows one moment, so a visitor could not change a setting and compare.
- **Replace every Experiment at once:** rejected. The format is unproven, and one Experiment is enough to learn from.
- **Detect the format from the files in a package:** rejected. TypeScript and `check` could not tell the formats apart, so a missing file would look like the old format.
- **Show the unfinished page behind a query switch:** rejected. Reading the query makes the live page render on request instead of being prerendered.

## Consequences

- **Two formats to support for a while.** Steps-only code is kept apart, so that it can be deleted in one go. It gets fixes, but no new features beyond opening on the Technical view.
- **Shared blocks came with the second Experiment.** The page's frame, the Prediction, the code comparison, Depth, the list of events, the Challenge and the recording are now the Kit (ADR 0021). The Demo, its events, the timeline and the words stay in each Experiment.
- **Drafting changes.** An agent builds a page to use instead of a scene to watch. The `experiment-*` skills describe this only once the first Experiment is live; until then, new drafts wait.
- **Revisit** if visitors don't use the first Hands-on Experiment more than its Steps version, before converting the others.
