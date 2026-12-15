---
name: experiment-analogy
description: Choose the Analogy for a new Experiment (the everyday place and cast its Visualization is staged in) by mapping the concept, scoring 5 candidates from different worlds, and picking the one that is faithful, familiar, drawable, unique and fun. Use when drafting a new Experiment, before drawing its Visualization or writing its Steps, or when an Experiment's scene needs replacing.
---

# Experiment analogy

An **Analogy** (see `CONTEXT.md`) is the everyday place and cast a Visualization stages its concept in, where each part of the concept has a real-world counterpart. The Static Shell is a computer store; The 0.2 s build is a workshop. A good Analogy lets someone who knows nothing about the topic follow every Step, and makes each Experiment a new place to discover.

Run the steps in order. Write each one down: steps 2, 3 and 5 go into the PR description.

## 1. Map the concept

List the parts the Analogy must have. Take them from:

- every event type in the Experiment's vocabulary (what happens),
- every Step (what the reader must see),
- every actor and store: who asks, who makes, who waits, where things are kept,
- every timing the readout shows: what is fast, what is slow, and why.

Each line is one part: `first token → ?`. The Analogy must fill every `?`.

## 2. Generate 5 candidates from different worlds

Pick each from a different world: a trade, a shop or public place, a sport, nature, travel, home, school, a festival. Five shops are one idea five times.

For each candidate write:

- **Place** and **cast**,
- the full **mapping**: every part from step 1 → its counterpart,
- the **moment**: the one beat a reader remembers (the clerk saying "one moment", the robot taking a box off the shelf).

## 3. Score every candidate

Read the `analogy` field of every existing Experiment (`experiments/*/experiment.ts`) first.

Score each criterion from 1 to 5:

| Criterion | 5 means | A 1 looks like |
|---|---|---|
| **Faithful** | Every part has a counterpart, and nothing in the scene implies behaviour the real thing doesn't have | A conveyor belt for a stream sent to one person (a belt suggests everyone sees every item) |
| **Familiar** | A 12-year-old has been there or seen it | A telegraph office |
| **Drawable** | An isometric anatomy scene with characters and speech bubbles (ADR 0017): one room or yard, a few props, room for the speech bubbles | A whole city, or something mostly invisible like air |
| **Unique** | No place, cast or core moment reused from an existing Experiment | Another shop with a customer at a counter |
| **Fun** | A natural moment of surprise or wit the Steps can land on | A correct scene with nothing to smile at |

`check` rejects a reused place, but the score must also catch a reused cast or moment.

## 4. Say where it breaks

Every Analogy breaks somewhere. Name where for the winner, in one sentence, and put that sentence in the Step text where the break matters, not in a footnote. A reader who finds the break alone stops trusting the scene; a reader told where it breaks learns the real behaviour.

## 5. Pick and show the table

Pick the highest total. On a tie, take the more faithful one. Put the scoring table in the PR description with all 5 candidates, the winner first, so the reviewer can swap:

```md
| Candidate | Faithful | Familiar | Drawable | Unique | Fun | Total | Moment |
|---|---|---|---|---|---|---|---|
| **Computer store** (winner) | 5 | 5 | 5 | 5 | 4 | 24 | The clerk: "One moment, I'll check." |
```

Below the table, give the winner's mapping and its break sentence.

## 6. Draw and write it

- Declare it in `experiment.ts` as `analogy: { place, cast, mapping }`, the mapping from step 2.
- Draw it with the `experiment-visualization` skill, with The Static Shell's computer store as the model: one place, its cast, speech bubbles, one colour per kind of content, and a legend of swatches.
- Write the Step text, speech bubbles and legend with the `experiment-writing` skill.
