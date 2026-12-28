import type { ReactNode } from "react";
import { z } from "zod";
import type { Experiment } from "./steps.ts";

// The Steps format, in one file so it can go in one piece (ADR 0019).
export * from "./steps.ts";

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

/** A question with 2 or 3 choices; `answer` is one of them, word for word; `why` explains it in a sentence. */
export type Prediction = { question: string; choices: string[]; answer: string; why: string };

export type Source = { title: string; url: string };

/** The release that first shipped the feature, and its ISO date; a post's date alone when no release did. */
export type Shipped = { release?: string; date: string };

/** CONTEXT.md: Level. What a visitor needs to know first, not how hard the topic is; easiest first. */
export const LEVELS = ["Fundamentals", "Intermediate", "Advanced"] as const;
export type Level = (typeof LEVELS)[number];

/** CONTEXT.md: Tag. Every Tag an Experiment may have; the site lists only the ones in use. */
export type Tag = "ai" | "engineering" | "nextjs" | "react" | "turborepo" | "vercel";

/** CONTEXT.md: Prerequisite, shown as "Before you start". `experiment` is the slug of one to play first. */
export type Prerequisite = { text: string; experiment?: string };

/** What an Experiment says about itself, whatever its format. */
export type ExperimentBase = {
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
	/**
	 * The Demo's files and folders, relative to the Experiment, when they are more than the folder its
	 * code lives in: a Next app at the package root also has its `next.config.ts`.
	 */
	demo?: string[];
};

/** Two versions of the Demo's code, shown side by side: file paths relative to the Experiment. */
export type CodeComparison = { before: string; after: string };

/** CONTEXT.md: Hands-on format. The rest of its content lives in the page its package exports (ADR 0019). */
export type HandsOnExperiment = ExperimentBase & {
	format: "hands-on";
	code: CodeComparison;
	/**
	 * How many Steps it had before it was converted, if it was. Links to them then lead to its page, and a
	 * visitor who had reached the last one still has it Finished.
	 */
	formerSteps?: number;
	/**
	 * The line of the Demo behind each event, shown with X-ray on (ADR 0021). The Experiment chooses the names. Each
	 * value is one whole line, without its indentation: `check` fails unless the Demo has it exactly once.
	 */
	quotes?: Record<string, string>;
	/** Never here: it belongs to the Steps format, so TypeScript rejects a mix of both. */
	steps?: never;
};

/** An Experiment in either format: `format` tells them apart. */
export type AnyExperiment = Experiment | HandsOnExperiment;

/** What a Hands-on Experiment's page receives. A page still in preview may have no Reference Trace yet. */
export type HandsOnPageProps = {
	experiment: HandsOnExperiment;
	trace?: Trace;
	/** The text of the two files, read from the ones that run. */
	code: CodeComparison;
	testedOn: Record<string, string>;
	/** Render it once the visitor has solved the Challenge or seen its solution: the site then records it as Finished. */
	finished: ReactNode;
};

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
