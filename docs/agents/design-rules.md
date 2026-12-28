# Design rules

For any interface code: pages, components and Hands-on Experiments. `pnpm lint` checks these rules and says what to use instead. The reasons are in [ADR 0020](../adr/0020-few-design-choices-checked-by-lint.md).

## Colours

Named by what they are for, never by how they look. Each has one value for light, dark and X-ray, so never write `dark:`.

| Name | For |
|---|---|
| `page`, `surface`, `soft` | The page, a panel on it, a quiet area inside a panel |
| `text`, `quiet` | Text, and text that matters less |
| `line` | Borders and separators |
| `action`, `on-action` | Something you can press, and the text on it. Nothing else is yellow |
| `focus` | The keyboard focus ring |
| `waiting`, `confirmed`, `refused` | The server hasn't answered, said yes, said no |

A colour never says something alone: add a word or a shape. Waiting is drawn with hatching: the `hatched` class.

The values are in `packages/design-system/src/styles/purpose.css`. A test checks that every text colour is readable on every background.

## Scales

| Scale | Values |
|---|---|
| Spacing (padding, margin, gap, position) | `0` `1` `2` `3` `4` `6` `8` `12` `16` `24` |
| Text size | `sm` `base` `lg` `xl` `2xl` `4xl` `6xl` |
| Corners | `none` `control` (a button or a field) `panel` (a card) `full` |
| Duration | `150` (feedback) `300` (something moves) `explain` (something is explained: 0.7 s, longer in Slow time) |
| Easing | `out` `in-out` `spring` (something the visitor just caused) |

Widths and heights are free, from Tailwind's scale. For a value that comes from data, such as a position on a timeline, set a CSS variable: `style={{ "--at": at }}`.

**A value is missing?** Add it to `SCALES` in `packages/lint-rules/src/design.ts`, and explain why in the pull request. Don't write it by hand, and don't turn a rule off with a comment.

## Pages assemble components

Build by composition: a page is made of components, and a component of smaller ones. Before writing markup, stop at the first that fits:

1. **A component below**, or several nested in one another.
2. **A change to one of them**, when every page that uses it gains from it.
3. **A new one beside the page**, when only that page needs it, such as an Experiment's own timeline.
4. **A new one in the design system**, once a second page needs the same thing. Move it there, never copy it.

A new one is built on the [ui-sdk](../../.claude/skills/ui-sdk/SKILL.md) component that has the behaviour, wherever it lives. Never write a `role`, a focus or a keyboard rule that ui-sdk already ships, nor a bare `<button>`.

What changes from page to page comes in as `children` or a prop. Prefer `children` to a list of options: a component that needs a prop for each page that uses it is two components.

A Demo may write its own markup when that markup is what the visitor is there to read.

Storybook shows each component with its props and its states: `pnpm --filter storybook dev`. The components, in `packages/design-system/src/components`:

| Component | For |
|---|---|
| `Card` | A panel on the page. `runs` says where it runs, such as "In your browser": X-ray shows it |
| `Stack` | The same space between things, in a column or a `row`. `narrow` keeps it as wide as a column of text |
| `HandsOnPage` | A Hands-on page's frame: its question, what the visitor will learn, and the links to skip to a part |
| `Text` | Every title and paragraph: a `size`, a `tone`, and `as` when the heading level differs |
| `ChoiceGroup`, `ChoiceButton` | A question with a few answers, one of which can be chosen |
| `Question`, `Reply`, `Verdict` | A question with its choices, what the page answers with room kept for it, and the first words that judge the choice |
| `Prediction`, `usePrediction` | The Prediction's card. The hook says when the visitor has seen the answer happen |
| `UsingItWell` | Real cases to decide, from a list |
| `Challenge`, `useChallenge` | The Challenge's frame, around the broken thing. The hook counts the attempts and says when it is Finished |
| `Depth`, `DepthPart` | The Depth card with its three contents, which `#under-the-hood` opens, and one idea of a Depth under its title |
| `EventList` | The X-ray part under the timeline: the events of a Trace, each with its time and its meaning. With `codeOf`, an event opens to show the line of code behind it. It shows only with X-ray on |
| `ActionButton` | What the visitor presses next, in yellow; `quiet` for what they don't need. `disabled` keeps the focus and ignores presses |
| `JumpLink` | A link to another part of the page |
| `Code` | A name from the code, inside a sentence |
| `CodeLines` | Code, line by line. `changedFrom` marks the new lines |
| `CompareFiles` | A page's code part: two files, side by side, the new lines marked |
| `Tabs` | Two or three views of one thing, one shown at a time |
| `SwitchField` | A setting that is on or off, with its label |
| `WithBottomBar`, `Find` | Already around every Hands-on page: Slow time, X-ray and the list of questions. A Stand-in waits `useSlowTime()` times longer |

The story `hands-on/Example page` puts them together as a small Experiment: start a new one from it.

They take no `className`: if one doesn't fit, follow the steps above.

A new component here needs a story in `apps/storybook/stories/hands-on`, with the `inEveryLook` decorator: it draws light, dark and X-ray at once. `pnpm test` opens each story in a browser and fails on an accessibility error, contrast included.

The components in the `ui/` folder belong to the old look: they have no X-ray colours.

## Files that don't follow the rules

Both lists are in `packages/lint-rules/src/old-look.ts`:

- `FREE_VALUES`: drawings and Demos, each with its reason.
- `OLD_LOOK`: files written before these rules. It only gets shorter. When you convert or delete one, remove it and lower the count.
