---
name: experiment-analogy
description: Decide whether a new Experiment needs an Analogy, and write it if it does - one short paragraph that maps the concept to an everyday place, following four rules (optional, small, predictive, honest). Use when drafting a new Experiment, before writing its "In plain words" part, or when an Experiment's Analogy confuses more than it helps.
---

# Experiment analogy

An **Analogy** (see `CONTEXT.md`) is an everyday place and cast where each part of a concept has a real-world counterpart. In the Hands-on format it is one short paragraph in "In plain words". The visitor learns from the Demo; the Analogy only helps them keep the idea.

## The four rules

1. **Optional.** Use one only when it makes the idea quicker to grasp than the plain sentence does. No Analogy is a good result, and needs no apology.
2. **Small.** One paragraph of at most about 60 words, under a title that names the place. No drawing, no characters who speak, and no trace of it in the Demo, the timeline or the code.
3. **Predictive.** Someone who knows the place can guess what the software does, the surprising case included. If it only describes what they already saw, leave it out.
4. **Honest.** Every part has a true counterpart, and the paragraph itself says where the comparison breaks.

## The model

From `experiments/score-first-check-later/depth/plain-words.tsx`:

> **Picture a football scoreboard**
>
> The striker scores, and the board shows 1–0 at once. The referee then checks the replay, and can take the goal back. The goal is your like, the board is your screen, and the referee is the server. But a whole stadium sees the board, and only you see the guess.

- **Predictive:** a goal can be taken back, so the reader expects the heart to go back when the server refuses.
- **Honest:** the last sentence says where it breaks.

## How to choose

1. **Write the plain idea first,** in 2 or 3 sentences with no function name. If it is already clear to someone new, stop here: no Analogy.
2. **List the parts** the Analogy must have: who asks, who decides, what is shown, what is kept, and the surprising case. Usually 3 to 5.
3. **Try 3 places from different worlds,** such as a sport, a shop, travel or home. A 12-year-old should know each one. Match every part, the surprising case first: that is where most places fail.
4. **Drop** any place where a part has no counterpart, or that suggests something false. A conveyor belt for a stream sent to one person suggests that everyone sees every item.
5. **Compare what is left with the plain idea.** If none is quicker to grasp, use none.
6. **Write the paragraph** with the `experiment-writing` skill: what happens in the place, what each part stands for, where it breaks.

Avoid a place another Experiment already uses: search `experiments/*/experiment.ts` for `place:` and the `depth/` folders.

Put the choice in the pull request: the paragraph and why it beats the plain idea, or "None", with the reason in one sentence.
