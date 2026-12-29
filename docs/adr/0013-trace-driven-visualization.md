# 0013: Visualizations are driven by real Traces

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-05
**Amended by:** [ADR-0019](0019-hands-on-format-replaces-steps.md): in the Hands-on format, the visitor's own press gives the Trace, and there are no Steps to anchor

An Experiment's animated stage (the Visualization) draws a Trace: the ordered, timed events emitted by a real run of its Demo. It does not draw a hand-made illustration. Every Experiment ships a Reference Trace, recorded when it is written. Steps walk through that Trace by default, so pages stay static and indexable. A live Run swaps in the visitor's own Trace, and a Replay is just the Reference Trace played back. Steps anchor on **event types** ("first `shell-sent`"), never on timestamps, so the same Steps fit any Trace of that Demo.

## Considered Options

- **Explanatory animation only** (like Algo Lab): rejected. It makes the site an illustration, not an instrument reading a real request.
- **Live Demo only, explained in text**: rejected. The interesting parts (shell timing, cache hits, tokens, the task graph) are invisible on a normal page.

## Consequences

Each Demo must emit structured events. A live Trace must contain the same event types as the Reference Trace, or its Steps won't anchor. Demos that can't run safely on the site (for example real `turbo` builds) become Recorded Experiments: Reference Trace only, labelled with the versions they were recorded on.
