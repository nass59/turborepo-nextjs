# Vendored copy of anatomy

- **Source:** github.com/wheresryan22/anatomy, tag `v1.1.0` (commit `be2fa9b`), MIT, see `LICENSE`.
- **Why it's here:** the drafting agent runs in the cloud and can only use skills in the repo.

## Kept

`SKILL.md`, as `references/steps-scene.md` (edited, see below), `LICENSE`, the references `craft`, `kit`, `motion`, `react`, `verify` and `walkthrough`, the kit's SVG core (`iso-kit.ts`, `iso-kit.mjs`, `iso.css`, `lathe.mjs`, `tube.mjs`, `audit.mjs`, `react/`), the browser checks (`capture`, `drive`, `lines`, `line-ends`, `chrome-port`, `inline-kit`), and the two smallest examples, `dial-indicator` and `desk-computer`.

## Left out

- WebGL shaders: `kit/gl.mjs`, `kit/gl-shared.mjs`, `kit/canvas-painter.mjs`, `references/webgl.md`. ADR 0017 keeps Visualizations plain SVG.
- The 3D mode: `kit/turn*.mjs`, `references/3d.md`, its scripts.
- Gallery publishing and printing: `scripts/publish.mjs`, `references/publish.md`.
- The other six examples (about 10 MB), the upstream tests, evals and repo files.

## Edits to upstream's `SKILL.md`

- It is now `references/steps-scene.md`, without its frontmatter and with a note on when to use it. This repo's own `SKILL.md` describes the timeline of the Hands-on format.
- A note at the top: Experiments import `@workspace/iso-kit`, never `kit/`; plain SVG only; The Static Shell is the model scene; every scene shows its Topic on a sign; the Behind the scene panel and the cropped `viewBox`.
- The example list, setup table and reference list drop what was left out. The WebGL and 3D sections are removed.

## Updating

Download the new tag, copy the same files over, reapply the edits above, and update this note. `packages/iso-kit` is updated separately (see its README).
