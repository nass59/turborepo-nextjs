---
name: experiment-visualization
description: "Build the Visualization of an Experiment: the timeline of a Hands-on page, drawn from the visitor's own Trace. Use when drafting a new Experiment, once its Demo emits a Trace, or when changing an Experiment's timeline or scene. Also holds the anatomy house style for the scenes of existing Steps Experiments. Not for figures outside Experiments (use `anatomy`)."
license: MIT
compatibility: The scripts need Node.js 20.10+, and Chrome or Chromium.
---

# Experiment visualization

In the Hands-on format (ADR 0019), the Visualization is a **timeline**: what the visitor's last press did, and when. It sits right under the Demo, so a press and its effect are read together.

**The model** is `experiments/score-first-check-later/timeline/`. Read it before you start.

An existing Experiment in the Steps format has a scene instead: to change one, follow `references/steps-scene.md`. A new Experiment never has a scene.

## 1. Decide what to compare

Write down, before any code:

- **The lanes:** the things the visitor compares, two if possible, under the same names as in the Demo ("Waits for the server", "Shows a guess first").
- **The bars:** what each lane showed, one after the other: nothing, a guess, the result.
- **The lines** through every lane: the moments they share, such as the server's answer.
- **The surprise:** the one difference a visitor must see without reading. If the drawing doesn't show it at a glance, change the lanes, not the text.

If time is not what sets the versions apart, a timeline can't show the idea. Say so in the pull request and propose what would; don't invent a new kind of drawing in a draft.

## 2. Record real events

- The page measures the Trace itself, in the visitor's browser (`try-it/recorder.ts`). Never draw a time that wasn't measured.
- Slow time adds a wait. The recorder leaves it out, and the timeline says so. Never divide a measured time.
- Until the first press, the timeline shows the Reference Trace and says it was recorded, and on which version.

## 3. Read the Trace once, then draw

- A pure function, like `readTimeline` in `read-timeline.ts`, turns the events into lanes, bars, lines, ticks and words. Test it on the Reference Trace and on the second recording in `fixtures/`.
- The component only draws what that function returns. It is plain HTML and CSS: no drawing library, no isometric scene.
- Keep the timeline in its own folder, outside the Demo's. Any change to a Demo file makes `check` ask for a new recording.

## 4. Make it readable by everyone

- **In words too.** Under the drawing, one sentence per lane gives every time it shows. The drawing itself is `aria-hidden`.
- **Not by colour alone.** Each state also differs by its label or its hatching.
- **On a phone 360 px wide,** a label that doesn't fit its bar is left out, and the words still say it. Two labels never overlap.
- **Unfinished, failed and hurried presses** draw correctly: no answer yet, a failed request, a second press during the first.
- Use the design system's components and named colours (`docs/agents/design-rules.md`).

## 5. Look at it

Use the `verify` skill on the page: a phone and a desktop, light and dark. Then ask: with the words covered, does the drawing still show the surprise?
