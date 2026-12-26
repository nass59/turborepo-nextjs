import type { ExperimentBase, Prediction, Source, Trace, Vocabulary } from "./index.ts";

// CONTEXT.md: Steps format. Transitional: this file goes with the last Experiment that uses it (ADR 0019).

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

/** The everyday place and cast a Visualization stages its concept in. Each place is used once. */
export type Analogy = {
	place: string;
	cast: string[];
	/** Each part of the concept → its real-world counterpart in the place. */
	mapping: Record<string, string>;
};

/** One Takeaway line, ending with the Source that backs it. */
export type TakeawayLine = { text: string; source: Source };

/**
 * CONTEXT.md: Takeaway. Two lines under the last Step: when to use what it shows, and what to reach for
 * instead when not. `notWhen` names the alternative, not only a warning. It belongs to no Trace event.
 */
export type Takeaway = { useWhen: TakeawayLine; notWhen: TakeawayLine };

/** An Experiment in the Steps format, the default: `format` is left out. */
export type Experiment = ExperimentBase & {
	format?: undefined;
	/** Path of the Demo file shown in the code panel, relative to the Experiment package. */
	code: string;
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
