import { z } from "zod";

/** One timed event of a Trace. `t` is milliseconds since the Run started. */
export const traceEventSchema = z.object({
	type: z.string().min(1),
	t: z.number().nonnegative(),
	data: z.record(z.string(), z.unknown()).default({}),
});

export const traceSchema = z.object({
	/** The framework versions the Trace was recorded with, written by `record`: the Tested On badge. */
	testedOn: z.record(z.string(), z.string()).optional(),
	/** A hash of the Demo's files when the Trace was recorded, written by `record`: `check` fails when they change. */
	demoHash: z.string().optional(),
	events: z
		.array(traceEventSchema)
		.min(1)
		.refine((events) => events.every((e, i) => i === 0 || e.t >= (events[i - 1]?.t ?? 0)), {
			message: "events must be ordered by t",
		}),
});

export type TraceEvent = z.infer<typeof traceEventSchema>;
export type Trace = z.infer<typeof traceSchema>;

/** The event types an Experiment's Demo emits, mapped to their display label. */
export type Vocabulary = Record<string, string>;

export type Step = {
	/** A short name, unique in the Experiment, that a Visualization tells its Steps apart by. */
	id: string;
	title: string;
	text: string;
	notice?: string;
	/** Event type the Step anchors on: its first occurrence in the Trace. */
	anchor: string;
	/** 1-based lines of the Demo code to highlight. */
	lines: number[];
	/** Unused since the "So far" panel left the page (#258); kept until a follow-up removes it. */
	soFar: string[];
	/** Documentation sections that explain this Step's idea, linked as "Read more". */
	docs?: Source[];
	/** CONTEXT.md: Prediction. Asked on this Step, answered on the next. At most one per Experiment. */
	predict?: Prediction;
};

/** A question with 2 or 3 choices; `answer` is one of them, word for word; `why` explains it in a sentence. */
export type Prediction = { question: string; choices: string[]; answer: string; why: string };

export type Source = { title: string; url: string };

/** The release that first shipped the feature, and its ISO date; a post's date alone when no release did. */
export type Shipped = { release?: string; date: string };

/** The everyday place and cast a Visualization stages its concept in. Each place is used once. */
export type Analogy = {
	place: string;
	cast: string[];
	/** Each part of the concept → its real-world counterpart in the place. */
	mapping: Record<string, string>;
};

/** CONTEXT.md: Level. What a visitor needs to know first, not how hard the topic is; easiest first. */
export const LEVELS = ["Fundamentals", "Intermediate", "Advanced"] as const;
export type Level = (typeof LEVELS)[number];

/** CONTEXT.md: Tag. Every Tag an Experiment may have; the site lists only the ones in use. */
export type Tag = "ai" | "engineering" | "nextjs" | "react" | "turborepo" | "vercel";

/** CONTEXT.md: Prerequisite, shown as "Before you start". `experiment` is the slug of one to play first. */
export type Prerequisite = { text: string; experiment?: string };

/** One Takeaway line, ending with the Source that backs it. */
export type TakeawayLine = { text: string; source: Source };

/**
 * CONTEXT.md: Takeaway. Two lines under the last Step: when to use what it shows, and what to reach for
 * instead when not. `notWhen` names the alternative, not only a warning. It belongs to no Trace event.
 */
export type Takeaway = { useWhen: TakeawayLine; notWhen: TakeawayLine };

export type Experiment = {
	/** A question a developer would ask, such as "Why was the second build so fast?". */
	title: string;
	/** The one feature or idea it teaches, by its usual name (CONTEXT.md: Topic). */
	topic: string;
	/** Its title before titles became questions: still painted in its scene, and search finds it. */
	formerTitle?: string;
	summary: string;
	/** The intention in one or two plain sentences, shown under the title: readable at a glance. */
	intro: string;
	/** ISO date, used to order Experiments newest first. */
	published: string;
	/** When the feature first reached the public (CONTEXT.md: Shipped), taken from the Sources. */
	shipped: Shipped;
	tags: Tag[];
	level: Level;
	prerequisite?: Prerequisite;
	sources: Source[];
	vocabulary: Vocabulary;
	/** Path of the Demo file shown in the code panel, relative to the Experiment package. */
	code: string;
	/**
	 * The Demo's files and folders, relative to the Experiment package, when they are more than the
	 * folder `code` lives in: a Next app at the package root also has its `next.config.ts`.
	 */
	demo?: string[];
	analogy: Analogy;
	steps: Step[];
	takeaway: Takeaway;
	/**
	 * The event type that starts a run, when one Trace holds several runs: "So far" times then count
	 * from the start of each value's own run instead of from the start of the recording.
	 */
	runStart?: string;
};

export type SoFarValue = { type: string; label: string; t: number };

export type ResolvedStep = Step & {
	/** Position of the Step in the Experiment, from 0. */
	index: number;
	/** Index of the anchor event in the Trace. */
	at: number;
	values: SoFarValue[];
};

/**
 * The position of the Step with this id, from 0. Throws on an id no Step has, so a typo in a
 * Visualization fails its tests instead of silently never matching. O(n) in Steps.
 */
export function stepIndex(steps: Pick<Step, "id">[], id: string): number {
	const index = steps.findIndex((s) => s.id === id);

	if (index === -1) {
		throw new Error(`no Step has the id "${id}"`);
	}

	return index;
}

/** Parse a Trace and check every event type belongs to the vocabulary. Throws on failure. */
export function parseTrace(input: unknown, vocabulary: Vocabulary): Trace {
	const trace = traceSchema.parse(input);
	const unknown = trace.events.find((e) => !(e.type in vocabulary));

	if (unknown) {
		throw new Error(`Trace event type "${unknown.type}" is not in the vocabulary`);
	}

	return trace;
}

/**
 * Anchor every Step on the first event of its type, and read its "So far" values
 * from the events up to that anchor. Throws if an anchor or value is missing.
 * With `runStart`, each value is timed from the latest event of that type before it.
 * O(s × v × e) for s Steps, v "So far" values each and e events; all stay small (a few hundred events).
 */
export function resolveSteps(
	steps: Step[],
	trace: Trace,
	vocabulary: Vocabulary,
	runStart?: string,
): ResolvedStep[] {
	const firstAt = (type: string, until = trace.events.length - 1) =>
		trace.events.findIndex((e, i) => i <= until && e.type === type);
	// When the run holding event `i` started: the latest `runStart` event at or before it, else 0.
	const runStartedAt = (i: number) =>
		trace.events
			.slice(0, i + 1)
			.reverse()
			.find((e) => e.type === runStart)?.t ?? 0;

	return steps.map((step, n) => {
		const at = firstAt(step.anchor);

		if (at === -1) {
			throw new Error(`Step ${n + 1} "${step.title}": anchor "${step.anchor}" is not in the Trace`);
		}

		const values = step.soFar.map((type) => {
			const i = firstAt(type, at);
			const event = trace.events[i];

			if (!event) {
				throw new Error(`Step ${n + 1} "${step.title}": "${type}" has not happened by its anchor`);
			}

			return { type, label: vocabulary[type] ?? type, t: event.t - runStartedAt(i) };
		});

		return { ...step, index: n, at, values };
	});
}

/** What every Experiment's Visualization receives: the whole Trace and the current Step. */
export type VisualizationProps = { trace: Trace; step: ResolvedStep; vocabulary: Vocabulary };

/**
 * How a Live Experiment runs its Demo: request the Demo at `url` and yield its Trace events
 * as they happen. A Live Experiment package exports it as `run` from `run.ts`.
 */
export type RunDemo = (url: URL, headers?: HeadersInit) => AsyncIterable<TraceEvent>;

/**
 * Thrown by a Live Experiment's `run` when its Demo can't run live right now, such as an AI Demo
 * whose Gateway budget is used up or that has no credentials. The site plays a Replay instead.
 */
export class LiveUnavailable extends Error {
	override name = "LiveUnavailable";
}
