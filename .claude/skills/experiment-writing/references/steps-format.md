# Writing an existing Steps Experiment

For the words of an **existing** Experiment in the Steps format only. A new Experiment uses the Hands-on format: see `../SKILL.md`, whose reader, voice, banned words and truth rules apply here too. This file goes with the last Steps Experiment (ADR 0019).

## Voice

| Where | Voice |
|---|---|
| Speech bubbles in the scene | Playful, in character, short |
| Step titles | Playful or vivid, at most 6 words: "The shell arrives", "FULL TURBO" |
| Step text, intro, summary | Plain and warm: "you", present tense, active voice. No jokes. |
| Notice | The one takeaway of the Step, in 1 or 2 sentences |
| Legend (under the scene) | One key per colour: a swatch in the scene's colour, then what it is in the concept's words and its time from the Trace. Never name a colour in words ("teal", "olive"): readers can't match a name to a shade. A short caption follows the keys. |
| Takeaway (under the last Step) | Two lines, each ending with the Source that backs it. `useWhen`: when to use what the Experiment shows. `notWhen`: when not, and what to use instead. Name the alternative, don't only warn: "When the work must complete, use a background job." |
| Prediction (optional, at most one) | On the Step before the surprising event: a plain question with 2 or 3 short choices, each a believable guess. The wrong ones are the mistakes a newcomer would make ("After about 900 ms, once both chores are done"). The asking Step must not give the answer away. `why` says in one sentence why the answer is right, shown with it on the next Step; that Step's text goes deeper without repeating it. |

## One story, not a list

Each Step picks up where the previous one ended. Its first sentence should follow from the last thing the reader saw: "This is the first run, so…", "When a task finishes…", "The same command runs again…". Read the Steps one after the other: if one could be moved without anyone noticing, link it to its neighbours.

## Limits (`check` enforces them)

These come on top of the limits in `../SKILL.md`.

| Limit | Value | Why |
|---|---|---|
| Step text | ≤ 60 words | One Step is one idea; more is two Steps |
| Any sentence (intro, text, notice, caption) | ≤ 25 words | A sentence you can hold in your head on one read |
| Notice | 1–2 sentences | It is the takeaway, not more explanation |
| Step title | ≤ 6 words | It labels the Step in the stepper |
| Caption | ≤ 60 words | A legend, read beside the scene, not a second Step |
| Takeaway line | ≤ 30 words, both lines present, each with a Source | Read in one go, after the story is told |
| Prediction | At most 1 per Experiment, never on the last Step, 2–3 choices, the answer one of them word for word, a `why` | The next Step reveals it; more than one turns the Experiment into a quiz |
| New backticked terms per Step | ≤ 3 | Not counting terms an earlier Step introduced; more than 3 is a vocabulary list |

`check` enforces every limit except the caption's. The caption is drawn from the Trace, so the smoke test (`pnpm test`) checks it on the rendered page. A backticked term counts as one word. Fixing a failure:

- **Long sentence:** split it at its colon, semicolon or "which". Asides in brackets become their own sentence.
- **Too many new terms:** write the minor ones in plain words ("a web app that uses a UI package"), and introduce a term in the Step whose code it highlights.
- **Long Step:** cut what the Visualization already shows, or split the Step.

## Sources

Every Step lists in `docs` the exact docs sections it explains, shown as "Read more". The Experiment-level Sources are not enough: a reader who wants more on one Step lands on that Step's topic.
