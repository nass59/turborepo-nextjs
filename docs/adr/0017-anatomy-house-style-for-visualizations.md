# 0017: Visualizations are drawn in the anatomy house style

**Status:** Accepted
**Date:** 2026-12-08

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
