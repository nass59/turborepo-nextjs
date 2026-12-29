# 0021: Hands-on pages are built from a kit, not run by an engine

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-28

A new Hands-on Experiment must be quick to write, and hold only what is about its subject. Today each one copies the page around it: about 1,340 of the 2,960 lines of `the-text-that-jumped` are the same as in `score-first-check-later`.

We build a **Kit**: small shared parts that a page puts together. An Experiment keeps four things: its Demo, the events it records, the drawing of its timeline, and its words. No shared code runs, pauses or steps through a Demo.

- **A part takes its content as `children` or a prop.** It never names an Experiment or knows its subject.
- **Parts are made of smaller parts,** down to the design system and ui-sdk. One question with its choices and its reply serves the Prediction, each case of Using it well, and the Challenge.
- **A part joins the Kit when a second Experiment needs it,** with its story and its tests. The timeline's drawing stays in each Experiment until two of them draw the same thing.
- **Visual parts live in `packages/design-system`, recording in `packages/trace`.** No new package.

## X-ray

X-ray was only a look: other colours, and where each card runs. It now also shows what the visitor's own Run did out of sight: a request leaving, the server working, React keeping an input box. It is one part of the Kit: a list of events from the Trace, each with its time, its plain words and the code behind it.

- **The page explains its topic fully without X-ray.** Every explanation stays on the page. The list of events leaves Under the hood, which keeps something to try and the reasons.
- **Each Experiment names its own events.** There is no network panel or state panel: one Experiment has requests, the next has none.
- **Everything shown is measured** (ADR 0013). What a browser can't measure reliably is left out.
- **An event quotes its line of code,** and `check` fails when the file no longer has it. A line number would point at the wrong line after an edit.

## Considered Options

- **An engine that runs each Experiment from a definition** (`execute`, `wait`, scenarios, state snapshots, playback): rejected. A Demo is real code, such as `useOptimistic` with a Server Action, that an engine can't pause or step through, so it would play a simulation beside it, against ADR 0013. It would share little too: one Experiment records a server's answers over time, the other compares input boxes before and after a press.
- **Playback of a recorded press:** not now. It can be added over the Trace, without an engine.
- **Move all of Under the hood into X-ray:** rejected. The reasons are for every visitor, and a switch is easier to miss than a tab.
- **Generate a package from a template:** rejected. It writes the copies faster, and each one is still tested, reviewed and maintained.

## Consequences

- **The order is:** the Kit (#442), X-ray, the page's design (#440), then the conversions (#426 to #434), so that no page is converted twice.
- **A change to a part reaches every Hands-on page.** Its story and each Experiment's `visits` guard it.
- **Revisit** if a third Experiment has to work around a part, or if visitors use X-ray and ask to play a press again.
