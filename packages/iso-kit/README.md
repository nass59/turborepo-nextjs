# @workspace/iso-kit

The isometric drawing kit every Experiment's Visualization uses (ADR 0017).

- **Source:** `kit/iso-kit.ts` from the anatomy skill, release v1.1.0 (github.com/wheresryan22/anatomy).
- **Site change:** the light theme selector is `:root:not(.dark) .iso` instead of `.iso[data-theme="light"]`, so the scene follows the site's `.dark` class.
- **Site change:** on screens of 560px or less, a long figure title wraps beside "Fig 1" instead of printing over it (the `.iso-plate-corners` and `[data-corner="title"]` rules in the `max-width:560px` block of `ISO_CSS`).
- **Formatting:** reformatted by the repo's linter (tabs, braces, blank lines). The logic is unchanged.

To update it, copy the new upstream file over `src/index.ts`, keep the two header lines, apply both site changes again, and run `pnpm format` twice.
