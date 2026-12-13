# Turborepo Next.js

A learning site where each topic from Next.js, Turborepo, Vercel and AI is explored step by step and demonstrated live on the site itself.

## Language

**Experiment**:
The single unit of content: one topic explained in numbered Steps over a Visualization, with a Demo and links to its Sources.
_Avoid_: Post, article, lesson, tutorial

**Live Experiment**:
An Experiment whose Demo a visitor can Run on the site.
_Avoid_: Interactive experiment, dynamic experiment

**Recorded Experiment**:
An Experiment that offers no Run and shows only its Reference Trace, labelled with the versions it was recorded on.
_Avoid_: Static experiment, offline experiment

**Step**:
One numbered stage of an Experiment, anchored to a kind of event in the Trace, viewed on its own.
_Avoid_: Slide, page, section

**Source**:
An official reference an Experiment is based on, such as a docs page, a blog post or a post on X.
_Avoid_: Reference, citation, link

**Demo**:
The real code an Experiment is about, whose execution produces a Trace.
_Avoid_: Example, sandbox, playground

**Run**:
One execution of a Demo, started by a visitor, that produces a Trace.
_Avoid_: Execution, request, call

**Trace**:
The ordered, timed events a Run emits, such as shell sent, cache hit, task finished or token received.
_Avoid_: Log, events, telemetry

**Visualization**:
The animated stage of an Experiment that draws a Trace; Steps walk through it and a Run feeds it live.
_Avoid_: Animation, diagram, illustration

**Analogy**:
The everyday place and cast a Visualization stages its concept in, where each part of the concept has a real-world counterpart, such as the computer store for The Static Shell or the workshop for The 0.2 s build.
_Avoid_: Metaphor, story, theme

**Reference Trace**:
The Trace recorded when an Experiment is written, shown by default and stored with the Experiment.
_Avoid_: Fixture, sample, snapshot

**Replay**:
The Reference Trace played through the Visualization in place of a live Run when the visitor's daily quota or the AI budget is reached, always labelled as such.
_Avoid_: Mock, fake, cache

**Retest**:
Running an Experiment's Demo again on newer framework versions to refresh its Reference Trace and Tested On, or to reveal what broke.
_Avoid_: Upgrade, bump, regression test

**Tag**:
A label naming a technology an Experiment covers, such as nextjs, turborepo, vercel or ai; an Experiment has several.
_Avoid_: Track, category, topic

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
