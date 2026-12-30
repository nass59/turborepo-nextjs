# Design rules

For any interface code: pages and components. `pnpm lint` checks these rules and says what to use instead. The reasons are in [ADR 0020](../adr/0020-few-design-choices-checked-by-lint.md).

## Colours

They come from the map on the home page: its sea, sand, sun and night. No page brings a palette of its own.

An Island is the one exception: it has a colour of its own, for its card on the map and the top of its page only. They are in `apps/web/components/island-colours.module.css`, and a test checks that their text is readable. Buttons stay yellow there too.

The land of an Island's drawing also has colours of its own, in `apps/web/components/island-model/land.module.css`. When the land changes on the map, change the drawing too. It is served as an SVG file, which only gets the page's variables: in the drawings of the land, use only `fill-`, `stroke-` and `opacity-` classes.

Named by what they are for, never by how they look. Each has one value for light and one for dark, so never write `dark:`.

| Name | For |
|---|---|
| `page`, `surface`, `soft` | The page, a panel on it, a quiet area inside a panel |
| `text`, `quiet` | Text, and text that matters less |
| `line` | Borders and separators |
| `action`, `on-action` | Something you can press, and the text on it. Nothing else is yellow |
| `float`, `on-float` | What floats over the map, and the text on it. The same by day and by night |
| `stamp` | The red print on a ticket, on `float`: as text, only from 24 px, or 19 px in bold. The same by day and by night |
| `focus` | The keyboard focus ring |
| `waiting`, `confirmed`, `refused` | The server hasn't answered, said yes, said no |
| `field`, `on-field`, `disc` | The sea at the top of a page, the text on it, and the shallow water behind an Island's model |
| `sea`, `sand`, `wall` and the others under them in `purpose.css` | Drawings only, never text or controls |

A colour never says something alone: add a word or a shape. Waiting is drawn with hatching: the `hatched` class.

The values are in `packages/design-system/src/styles/purpose.css`. A test checks that every text colour is readable on every background.

## Scales

| Scale | Values |
|---|---|
| Spacing (padding, margin, gap, position) | `0` `1` `2` `3` `4` `6` `8` `12` `16` `24` |
| Text size | `sm` `base` `lg` `xl` `2xl` `4xl` `5xl` (a card over the map) `6xl` `8xl` (a poster title). The title over the pool of a missing page grows with the screen: the `hero-title` class |
| Corners | `none` `control` (a button or a field) `panel` (a card) `float` (a card over the map) `full` |
| Duration | `150` (feedback) `300` (something moves) |
| Easing | `out` `in-out` `spring` (something the visitor just caused) |

Bricolage Grotesque for text, Beranda for titles, loaded in `apps/web/config/fonts.ts`. On a ticket, B612 for what is printed (`font-ticket`) and B612 Mono for what is filled in (`font-typed`): a page that needs them loads `apps/web/config/ticket-fonts.ts`.

Widths and heights are free, from Tailwind's scale. For a value that comes from data, such as a position on a timeline, set a CSS variable: `style={{ "--at": at }}`.

**A value is missing?** Add it to `SCALES` in `packages/lint-rules/src/design.ts`, and explain why in the pull request. Don't write it by hand, and don't turn a rule off with a comment.

## Logos

The Logos are drawings with their own colours, the same by day and by night. They are in `packages/design-system/src/logos`: `TitleLogo`, `AirlineLogo` and `IslandLogo`. Each is hidden from screen readers, so write the name as text beside it, with `sr-only`.

`spare-logos.tsx` keeps the ones that were liked but not chosen. Look at them in Storybook, under Logos, before drawing a new one.

The logos on the boats are the makers' own, in `apps/web/public/marks`. Never change or redraw them, and never use them as the airline's.

## Pages assemble components

Build by composition: a page is made of components, and a component of smaller ones. Before writing markup, stop at the first that fits:

1. **A component below**, or several nested in one another.
2. **A change to one of them**, when every page that uses it gains from it.
3. **A new one beside the page**, when only that page needs it.
4. **A new one in the design system**, once a second page needs the same thing. Move it there, never copy it.

A new one is built on the [ui-sdk](../../.claude/skills/ui-sdk/SKILL.md) component that has the behaviour, wherever it lives. Never write a `role`, a focus or a keyboard rule that ui-sdk already ships, nor a bare `<button>`.

What changes from page to page comes in as `children` or a prop. Prefer `children` to a list of options: a component that needs a prop for each page that uses it is two components.

Storybook shows each component with its props and its states: `pnpm --filter storybook dev`. The components, in `packages/design-system/src/components`:

| Component | For |
|---|---|
| `Card` | A panel on the page |
| `Stack` | The same space between things, in a column or a `row`. `narrow` keeps it as wide as a column of text |
| `Text` | Every title and paragraph: a `size`, a `tone`, and `as` when the heading level differs |
| `ActionButton` | What someone presses next, in yellow; `quiet` for what they don't need, `floating` for the same over the map. `disabled` keeps the focus and ignores presses |
| `DaySlider` | The time of day, over the map |
| `SidePanel`, `SidePanelButton` | More about a page, over it from the right, and the small tab that opens it. Load the panel only when it is wanted: it is 60 kB |
| `TicketText`, `TicketChoice` | A box to fill in on a ticket: write in it, or choose from a list |
| `WindowSwitch` | Day or night, as a plane's window with a shade. The header has the only one |

The Experiments had more, such as tabs and a view that compares two files. Look at the `experiments-final` tag before writing one of those again.

They take no `className`: if one doesn't fit, follow the steps above.

A new component here needs a story in `apps/storybook/stories`, with the `inEveryLook` decorator: it draws light and dark at once. `pnpm test` opens each story in a browser and fails on an accessibility error, contrast included.
