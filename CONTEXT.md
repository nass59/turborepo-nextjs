# Turborepo Next.js

A site where developers understand how modern software works, by trying it themselves. Each Experiment takes one question, such as "Why was the second build so fast?", and answers it with real code that runs and a view of what happens, so a visitor learns how it works, what it is for and when to use it. Topics come from Next.js, React, Turborepo, Vercel, AI and software engineering. A new release is one source of topics, not the reason the site exists. The Experiments are the product; the Factory, which reads the Sources and writes and retests the Experiments, is what keeps them correct as the tools change.

## Language

**Experiment**:
The single unit of content: one topic, taught through a Demo and a Visualization, with links to its Sources. It uses the Hands-on format or the Steps format.
_Avoid_: Post, article, lesson, tutorial

**Hands-on format**:
One page where a visitor uses the Demo first and reads after: try it, timeline, Prediction, code, Depth, Challenge (ADR 0019).
_Avoid_: New format, interactive format

**Steps format**:
The older format, where numbered Steps explain a Visualization. It is transitional: each Experiment that uses it is later converted or removed.
_Avoid_: Old format, classic format

**Live Experiment**:
An Experiment whose Demo a visitor can Run on the site.
_Avoid_: Interactive experiment, dynamic experiment

**Recorded Experiment**:
An Experiment that offers no Run and shows only its Reference Trace, labelled with the versions it was recorded on.
_Avoid_: Static experiment, offline experiment

**Step**:
One numbered stage of an Experiment in the Steps format, anchored to a kind of event in the Trace, viewed on its own.
_Avoid_: Slide, page, section

**Shipped**:
When and in which version an Experiment's feature first reached the public, taken from its Sources, such as "Next.js 16.5, November 2026"; for a Source that is not a release, the date it was posted. It is not when the Experiment went on the site.
_Avoid_: Released, published, since

**New**:
An Experiment whose feature Shipped in the last three months; every other Experiment stays on the site to explore, retested like the rest.
_Avoid_: Latest, recent, fresh

**Finished**:
An Experiment a visitor has gone through, in this browser: they reached its last Step or, in the Hands-on format, solved its Challenge or had the solution shown; there is no account, so it is not carried to another device.
_Avoid_: Completed, done, read

**Prediction**:
An optional question before an Experiment's surprising event, asking the visitor what will happen. The next Step reveals the answer or, in the Hands-on format, the visitor makes it happen. Skipping it never blocks moving on. An Experiment has at most one.
_Avoid_: Quiz, question, test

**Depth**:
How far the explanation on a Hands-on page goes, chosen by the visitor at any time: In plain words, Using it well, or Under the hood. Each one gives them something to do. It is not the Level, which is what to know before starting.
_Avoid_: Level, difficulty, tab

**Kit**:
The shared parts a Hands-on page is put together from, such as a question with its choices or the frame of the Challenge. An Experiment brings only its Demo, its events, its timeline and its words.
_Avoid_: Engine, framework, template

**X-ray**:
A switch on a Hands-on page that shows what the visitor's own Run did out of sight, such as a request leaving, the server working or React keeping an input box, and the code behind it. The page explains its topic fully without it. It never plays a Run again.
_Avoid_: Debugger, developer mode, Technical view (that one belongs to the Steps format)

**Challenge**:
A broken version of the Demo at the end of a Hands-on page, which the visitor repairs by choosing a change and testing it; a hint and the solution are always available.
_Avoid_: Exercise, quiz, puzzle

**Takeaway**:
Two lines under the last Step of the Steps format: when to use what it shows, and what to reach for instead when not; it belongs to no event in the Trace.
_Avoid_: Summary, conclusion, trade-offs

**Source**:
An official reference an Experiment is based on, such as a docs page, a blog post or a post on X. A topic that belongs to no framework, such as race conditions, uses the official docs of a tool its Demo runs on.
_Avoid_: Reference, citation, link

**Demo**:
The real code an Experiment is about, whose execution produces a Trace.
_Avoid_: Example, sandbox, playground

**Stand-in**:
A deliberate wait in a Demo that plays an outside service, such as an email provider; its duration is chosen, not measured, and the page marks it as such. Every other timing in a Trace is measured.
_Avoid_: Mock, fake delay, simulation

**Run**:
One execution of a Demo, started by a visitor, that produces a Trace.
_Avoid_: Execution, request, call

**Trace**:
The ordered, timed events a Run emits, such as shell sent, cache hit, task finished or token received.
_Avoid_: Log, events, telemetry

**Visualization**:
The part of an Experiment that draws a Trace, fed live by a Run: an animated scene that Steps walk through or, in the Hands-on format, a timeline.
_Avoid_: Animation, diagram, illustration

**Analogy**:
An everyday place and cast where each part of a concept has a real-world counterpart, such as the computer store for Partial Prerendering. In the Steps format, the Visualization is staged in it. In the Hands-on format, it is optional: one short paragraph.
_Avoid_: Metaphor, story, theme

**Technical view**:
An optional second drawing of a Visualization: the real mechanism in plain 2D, such as the request swimlane for Partial Prerendering, shown instead of the Analogy by a switch.
_Avoid_: Diagram mode, raw view

**Reference Trace**:
The Trace recorded when an Experiment is written, shown by default and stored with the Experiment.
_Avoid_: Fixture, sample, snapshot

**Replay**:
The Reference Trace played through the Visualization in place of a live Run when the visitor's daily quota or the AI budget is reached, always labelled as such.
_Avoid_: Mock, fake, cache

**Retest**:
Running an Experiment's Demo again on newer framework versions to refresh its Reference Trace and Tested On, or to reveal what broke.
_Avoid_: Upgrade, bump, regression test

**Topic**:
The one feature or idea an Experiment teaches, by its usual name, such as Partial Prerendering or `updateTag`; every card shows it beside the title, which is a question. An Experiment has exactly one.
_Avoid_: Subject, keyword, feature name

**Tag**:
A label naming a technology an Experiment covers (nextjs, react, turborepo, vercel or ai), or engineering for a topic that would be the same in any framework; an Experiment has at least one.
_Avoid_: Track, category

**Main activity**:
What a visitor mostly does in an Experiment: Change a setting and see the effect, Fix something broken, Measure two versions with real numbers, or Follow a real recorded run. An Experiment has exactly one.
_Avoid_: Activity alone (React has an `<Activity>`), exercise, game

**Level**:
How much a visitor needs to know before an Experiment, not how hard its topic is: Fundamentals, Intermediate or Advanced; an Experiment has exactly one.
_Avoid_: Difficulty, complexity, rank

**Prerequisite**:
What a visitor should already know before an Experiment, shown as "Before you start"; it may point to another Experiment.
_Avoid_: Requirement, dependency, prior knowledge

**Tested On**:
The exact framework versions an Experiment's Reference Trace was recorded with, stored in the Trace by `record`.
_Avoid_: Date, last updated, compatibility

**Factory**:
The automated loop that turns a Source into a merged Experiment and keeps every Experiment current through the Retest.
_Avoid_: Pipeline, automation, workflow

**Software Factory**:
The general pattern a Factory is built from: Stations, Gates, a Library the agents read and a Report; any project can have its own Factory, and this site's is one.
_Avoid_: Core factory, framework, platform

**Station**:
One step of the Factory, run by one job: Intake, Triage, Draft, CI, Ship, Retest and Report; the lessons flowing back from reviews are not a Station.
_Avoid_: Machine, stage, job

**Station skill**:
A project's own instructions that a Station runs, such as this site's Triage reading Sources; the Station is shared by every Factory, the Station skill is not.
_Avoid_: Prompt, machine, config

**Gate**:
A point where the maintainer decides and the Factory waits: confirming a Triage proposal, and merging a draft.
_Avoid_: Approval, checkpoint, review step
