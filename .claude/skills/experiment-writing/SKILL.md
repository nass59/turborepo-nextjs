---
name: experiment-writing
description: Write or edit the words of an Experiment (title, topic, summary, intro, Step titles, Step text, notices, speech bubbles, interface strings) so a developer new to the topic understands it on one fluid read. Use when drafting a new Experiment, rewriting a Step, or fixing a writing failure reported by `check`.
---

# Experiment writing

## The reader

A curious developer who is new to **this topic**. They know what a web page, a build and a package are, and read some JavaScript. They don't know the framework's vocabulary yet.

Write in two layers:

1. **Anyone first.** The Analogy and plain sentences carry someone who knows nothing about the topic. If the reader skipped every backticked word, the Step should still make sense.
2. **Real terms second.** Bring in the real name after the plain idea, and explain it the first time it appears: "`Product` starts with `use cache`. That tells Next.js its output can be reused…"

## Voice

| Where | Voice |
|---|---|
| Speech bubbles in the scene | Playful, in character, short |
| Title | A question a developer would ask before knowing the feature's name, at most about 50 characters: "Why was the second build so fast?". The Experiment must really answer it. |
| Topic (on every card, beside the title) | The feature's usual name, as the docs write it: "Partial Prerendering", "`updateTag`" without its backticks |
| Step titles | Playful or vivid, at most 6 words: "The shell arrives", "FULL TURBO" |
| Intro (under the title on every Step) | 1–2 sentences: what the Experiment shows and what to do. A visitor grasps the intention at a glance; detail belongs in the Steps. |
| Step text, intro, summary | Plain and warm: "you", present tense, active voice. No jokes. |
| Notice | The one takeaway of the Step, in 1 or 2 sentences |
| Legend (under the scene) | One key per colour: a swatch in the scene's colour, then what it is in the concept's words and its time from the Trace. Never name a colour in words ("teal", "olive"): readers can't match a name to a shade. A short caption follows the keys. |
| Takeaway (under the last Step) | Two lines, each ending with the Source that backs it. `useWhen`: when to use what the Experiment shows. `notWhen`: when not, and what to use instead. Name the alternative, don't only warn: "When the work must complete, use a background job." |
| Prediction (optional, at most one) | On the Step before the surprising event: a plain question with 2 or 3 short choices, each a believable guess. The wrong ones are the mistakes a newcomer would make ("After about 900 ms, once both chores are done"). The asking Step must not give the answer away. `why` says in one sentence why the answer is right, shown with it on the next Step; that Step's text goes deeper without repeating it. |
| Buttons and labels | Verb + object: "Run live", "Copy code" |

- **Banned words:** blazing, magic, magically, simply, just, easy, obviously, of course. They hide the explanation or make a stuck reader feel slow.
- **Glossary terms:** use the terms in `CONTEXT.md` with their capitals (Experiment, Step, Demo, Run, Trace, Reference Trace, Visualization, Analogy, Tested On). Never use a word from a term's _Avoid_ list.

## One story, not a list

Each Step picks up where the previous one ended. Its first sentence should follow from the last thing the reader saw: "This is the first run, so…", "When a task finishes…", "The same command runs again…". Read the Steps one after the other: if one could be moved without anyone noticing, link it to its neighbours.

## Limits (`check` enforces them)

| Limit | Value | Why |
|---|---|---|
| Intro | ≤ 240 characters | Read at a glance, on every Step |
| Topic | ≤ 24 characters, never empty | It fits on one line of a card |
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

## Truth

Every claim must trace to one of the Experiment's Sources, or to a Step's docs, or to the Reference Trace. A rewrite changes the words, never the claim. Numbers in the text (ms, sizes, counts) must match the Reference Trace. If a simpler phrasing would stop being true, keep the precise one.

Every Step lists in `docs` the exact docs sections it explains, shown as "Read more". The Experiment-level Sources are not enough: a reader who wants more on one Step lands on that Step's topic.

## Process

1. Read the Experiment's Sources and its Reference Trace.
2. Write the plain-layer version of each Step first, then add the real terms.
3. Run `pnpm check:experiments` and fix every writing failure.
4. **Read aloud.** Read the intro and every Step in order, out loud or in your head at speaking speed. Rewrite any sentence you stumble on, have to reread, or would not say to a colleague.
