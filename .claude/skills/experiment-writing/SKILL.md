---
name: experiment-writing
description: Write or edit the words of an Experiment (title, topic, summary, intro, and every text on its Hands-on page, from the buttons to the Challenge) so a developer new to the topic understands it on one fluid read. Use when drafting a new Experiment, rewriting a part of one, or fixing a writing failure reported by `check`.
---

# Experiment writing

**The model** is `experiments/score-first-check-later`: read its page once, from top to bottom, before you write.

An existing Experiment in the Steps format also follows `references/steps-format.md`. A new Experiment never has Steps.

## The reader

A curious developer who is new to **this topic**. They know what a web page, a build and a package are, and read some JavaScript. They don't know the framework's vocabulary yet.

They came to press something. Words help them use the Demo and understand what it did; they never stand between the visitor and the first press.

Write in two layers:

1. **Anyone first.** Plain sentences carry someone who knows nothing about the topic. Up to the code, the visitor needs no name from it.
2. **Real terms second.** Bring in the real name after the plain idea, and explain it the first time it appears: "`useOptimistic` is the part of React that holds the guess."

## Each part of the page

| Part | What to write |
|---|---|
| Title | A question a developer would ask before knowing the feature's name, at most about 50 characters: "Why do some like buttons feel instant?". The page must really answer it. |
| Topic (beside the title, and on every card) | The feature's usual name, as the docs write it: "Partial Prerendering", "`useOptimistic`" without its backticks |
| Intro | 1 or 2 sentences: what is in front of the visitor and what to do. "The server needs the same time for both hearts. Press them and compare." |
| Before starting | One sentence, "You will learn…", then the real reading time and the versions. |
| Try it | Names that say what each version does ("Waits for the server"), not "Before" and "After". One short line per state: ready, waiting, yes, no, failed. Say which waits are a Stand-in. |
| Timeline | One sentence per lane, with its times. |
| Prediction | A plain question with 2 or 3 short choices, each a believable guess. The wrong ones are a newcomer's mistakes. Nothing above it gives the answer away. The answer comes after the visitor has seen it happen, and says why. |
| Code | What to look at in the files, and what each new name does. |
| Depth: In plain words | The idea, with no function name. The Analogy goes here if there is one (`experiment-analogy`). |
| Depth: Using it well | Real cases where the visitor decides, some where the feature is the wrong choice. Each answer says why. End with when to use it, and what to use instead. |
| Depth: Under the hood | What really happens, tied to the events of the visitor's own press. |
| Challenge | What is wrong, as the visitor sees it, then what to do. Every change they can try has a verdict and a reason, the wrong ones too. The hint asks a question; it doesn't give the answer. |
| Buttons and labels | Verb + object: "Press both hearts", "Show the solution" |

## Voice

- Plain and warm: "you", present tense, active voice. No jokes in explanations.
- A wrong guess is never a fault: "Not quite.", then what happened.
- Say each thing once. If the Demo or the timeline already shows it, don't repeat it in words.
- **Banned words:** blazing, magic, magically, simply, just, easy, obviously, of course. They hide the explanation or make a stuck reader feel slow.
- **Glossary terms:** use the terms in `CONTEXT.md`, never a word from a term's _Avoid_ list. Terms such as Trace, Depth or Stand-in are for us: on the page, say it in plain words ("your last press", "in place of a database").

## Limits

`pnpm check:experiments` enforces these, on `experiment.ts`:

| Limit | Value | Why |
|---|---|---|
| Intro | ≤ 240 characters | Read at a glance |
| Any sentence of the intro | ≤ 25 words | A sentence you can hold in your head on one read |
| Topic | ≤ 24 characters, never empty | It fits on one line of a card |

A backticked term counts as one word. To shorten a sentence, split it at its colon, semicolon or "which".

No tool reads the words inside the page, so keep to these yourself:

- A sentence has at most 25 words there too.
- A paragraph has at most about 60 words, and one idea.
- The model has about 670 words in all, for 4 minutes. Much longer than that, cut.

## Truth

Every claim must trace to one of the Experiment's Sources, or to its Trace. A rewrite changes the words, never the claim. If a simpler phrasing would stop being true, keep the precise one.

- Never type a measured time in the text: read it from the Trace. The visitor's own times differ, and a Retest records new ones.
- Text about code must match the files that run. When code is written out as text, as in the Challenge, a test compares it with its file.
- The site shows the Sources at the end of the page. List there the exact docs section behind each claim.

## Process

1. Read the Experiment's Sources, press everything in its Demo, and read its Reference Trace.
2. Write the plain version of each part first, then add the real terms.
3. Run `pnpm check:experiments` and fix every writing failure.
4. **Read aloud.** Read the page from top to bottom, out loud or in your head at speaking speed, answers and verdicts included. Rewrite any sentence you stumble on, have to reread, or would not say to a colleague.
