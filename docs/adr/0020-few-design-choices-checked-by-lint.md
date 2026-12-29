# 0020: Few design choices, checked by lint

**Status:** Accepted
**Date:** 2026-12-26
**Amended by:** [ADR-0022](0022-next-airlines-replaces-experiment-site.md): the X-ray theme goes away

Agents write most of this site's interface. With all of Tailwind available, each page can invent its own look: the current code has 109 values written by hand, such as `p-[13px]`, and names colours by where shadcn uses them. The Hands-on format ([ADR 0019](https://github.com/nass59/turborepo-nextjs/blob/experiments-final/docs/adr/0019-hands-on-format-replaces-steps.md)) starts with a new look, and it adds a third theme beside light and dark: X-ray, which shows where each part runs.

We stay on Tailwind v4 and `ui-sdk`, and we make the choices few enough for `pnpm lint` to check them all:

- **Colours are named by purpose** (`surface`, `quiet`, `waiting`, `confirmed`, `refused`), each with one value for light, dark and X-ray. A component never needs `dark:`. Yellow means one thing: you can press this.
- **Only our colours exist.** Tailwind's own palette is removed.
- **Spacing, text sizes, corners and motion come from short lists.**
- **`@shadcn/lint` checks them, with three small rules of our own** in `packages/lint-rules`. `@shadcn/lint` rejects values written by hand, but accepts everything Tailwind does: `dark:`, and `p-3.25`, which it even suggests.
- **Exceptions are visible.** A drawing or a Demo that needs its own values is listed with its reason. Files written for the old look are on a second list, and lint fails if it grows.

`docs/agents/design-rules.md` is the page to follow when writing interface code.

## Considered Options

- **Stay as we are, with written guidelines:** rejected. Nothing stops a page from ignoring them, and each review has to catch it again.
- **StyleX:** rejected. Its types can forbid a value, but every component would be rewritten, and `ui-sdk` and shadcn give us Tailwind classes. Two styling systems would live side by side for as long as the old pages do.
- **Panda CSS:** rejected. Its strict tokens do what we want, for the same rewrite, plus a code generation step in each package.
- **Close Tailwind's scales in the theme instead of in lint:** rejected for now. Old and new pages share one stylesheet, so a missing step would silently break an old page.

## Consequences

- **An agent gets the answer with the error:** each message names the allowed values, or the name that replaces the old one.
- **Two vocabularies for a while.** The old names (`background`, `muted-foreground`) stay until the last old page is converted or removed. They have no X-ray value, so lint rejects them in new code.
- **Raw colours are forbidden in old code too**, since `bg-emerald-500` would now draw nothing, without an error.
- **`@shadcn/lint` and `ui-sdk` are pinned to exact versions.** One is new, the other is in beta: an update is a change to review.
- **Revisit** if the list of exceptions grows with each new Experiment: the lists would then be too short, or the wrong ones. Close the scales in the theme once the old look is gone.
