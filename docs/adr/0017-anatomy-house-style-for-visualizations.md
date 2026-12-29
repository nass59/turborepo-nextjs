# 0017: Visualizations are drawn in the anatomy house style

**Status:** Superseded by [ADR-0022](0022-next-airlines-replaces-experiment-site.md)
**Date:** 2026-12-08
**Amended by:** [ADR-0019](0019-hands-on-format-replaces-steps.md): this style applies only to the Steps format

Every Experiment draws its Visualization (ADR 0013) the same way.
- **The scene:** an isometric "anatomy" scene in plain SVG, built with the shared `iso-kit` (`packages/iso-kit`). It shows a relatable place with characters, speech bubbles and one colour per kind of content, so the scene's working *is* the concept. The Static Shell's computer store is the model.
- **The story:** it is read from the Trace once, in a small pure module (`story.ts`), and the drawing only renders it. The same Trace therefore drives the scene, the readout and the caption.

## Considered Options

Four prototypes of The Static Shell were compared behind an unlisted `?viz=` switch (#150–#154):

- **2D swimlane:** rejected. It is the cheapest to build, but it is too abstract to make people want to learn.
- **3D diorama (three.js / react-three-fiber):** rejected.
  - It adds about 256 KB gzipped.
  - Each new scene must be modelled from scratch.
  - The camera, orbit limits, HTML bubbles and lighting each took several rounds to get right, which made it the most expensive for an agent to draft and change (ADR 0014).
- **Anatomy plus WebGL shaders:** rejected as a default. The glow is good-looking, but shaders are the hardest part to debug and add little to what the scene already teaches.

## Consequences

- **Cost:** a Visualization adds no runtime dependency, renders on the server and can be checked from its code plus a screenshot.
- **Drafting:** an agent drafting a new Experiment writes a new scene and its `story.ts`, not new tooling.
- **Exceptions:** a shader layer or 3D needs its own ADR that justifies the extra cost.

## Amendment (2026-12-18): a Technical view beside the Analogy

Three ways to tie the Analogy to the real mechanism were compared on The Static Shell behind an unlisted `?viz=` switch (#260):

- **Technical-first Step text** under today's scene: rejected. It puts the mapping back in words, which the Behind the scene panel already does.
- **Both views side by side**, where pointing at a part lights its counterpart: rejected. The figure's column is too narrow: the views stack, and with the legend the reader scrolls inside the figure.
- **A toggle between the Analogy and a Technical view**: chosen.

So a Visualization may add a **Technical view**: a plain 2D drawing of the real mechanism (for The Static Shell, a swimlane of the request), drawn from the same Step and Trace. An Analogy / Technical switch above the figure shows one at a time, with the Analogy first, so the prerendered page draws the scene.

This doesn't bring back the rejected swimlane as the main drawing: the scene stays the house style, and the Technical view is the second look for readers who want the real thing.
