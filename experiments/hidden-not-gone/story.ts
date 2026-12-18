import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const FLY = 900; // a backdrop's trip up or down the fly tower, which the Trace doesn't time
export const ms = (t: number) => `${Math.round(t)} ms`;

const text = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");
const count = (e: TraceEvent | undefined) => Number(e?.data.seconds ?? 0);

/**
 * The theatre at one Step, read from the Trace: every drawing of the stage tells this.
 * The notes backdrop (the page) comes down lit (its Effect running) and gets a chalk note (its
 * state). A scene change flies it up out of sight (<Activity> hidden) and switches its spotlight
 * off (the Effect's cleanup); it comes back down with the note and the clock reading still on it.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const typed = find("typed");
	const hidden = find("hidden");
	const restored = find("restored");
	const ticked = find("ticked");
	const current = trace.events[step.at];
	const stage = step.index;
	// The notes page is off stage between the scene change and coming back: the hidden event's Steps.
	const away = current?.type === "hidden";
	// The note and the clock as the notes page holds them at this Step, visible or hidden.
	const note = stage >= stepAt("typed") ? text(current, "note") : "";
	const seconds = count(current);
	const hiddenT = hidden?.t ?? 0;
	const restoredT = restored?.t ?? 0;
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{
			scene: "The notes backdrop",
			real: "the notes page, a route",
			value: "",
			from: stepAt("shown"),
		},
		{
			scene: "The chalk note",
			real: "the note state",
			value: text(typed, "note"),
			from: stepAt("typed"),
		},
		{
			scene: "Flown up out of sight",
			real: "<Activity> hidden, display: none",
			value: ms(hiddenT),
			from: stepAt("hidden"),
		},
		{
			scene: "Spotlight off",
			real: "the Effect's cleanup",
			value: `clock stopped at ${count(hidden)} s`,
			from: stepAt("lights-out"),
		},
		{
			scene: "Back down, lit again",
			real: "<Activity> visible, Effect set up",
			value: ms(restoredT),
			from: stepAt("restored"),
		},
		{
			scene: "The clock goes on",
			real: "the seconds state, kept",
			value: `${count(ticked)} s at ${ms(ticked?.t ?? 0)}`,
			from: stepAt("ticked"),
		},
	];

	return {
		stage,
		away,
		note,
		seconds,
		behind,
		...words({ stage, away, note, hiddenT, restoredT }),
		readout: `${vocabulary[current?.type ?? ""] ?? ""} · ${ms(current?.t ?? 0)} · clock ${seconds} s`,
	};
}

/**
 * The legend and the scene's description at one Step. Each time appears only once its Step is
 * reached, so the first Steps don't give away how long the page stayed hidden.
 */
function words({
	stage,
	away,
	note,
	hiddenT,
	restoredT,
}: {
	stage: number;
	away: boolean;
	note: string;
	hiddenT: number;
	restoredT: number;
}) {
	const chalked = note ? ` The note “${note}” is chalked on it.` : "";

	if (stage >= stepAt("restored")) {
		return {
			keptKey: `State: the note and the clock, kept while hidden for ${ms(restoredT - hiddenT)}`,
			effectKey: `Effect: the spotlight and its timer, off from ${ms(hiddenT)} to ${ms(restoredT)}`,
			scene: `The rehearsal notes backdrop is back on stage under its spotlight.${chalked}`,
		};
	}

	if (away) {
		return {
			keptKey: "State: the note and the clock, kept on the hidden page",
			effectKey: `Effect: the spotlight and its timer, off since ${ms(hiddenT)}`,
			scene: `The cast list is on stage. The rehearsal notes backdrop is flown up out of sight, its spotlight off.${chalked}`,
		};
	}

	return {
		keptKey: "State: the note and the clock on the notes page",
		effectKey: "Effect: the spotlight and its timer, on since 0 ms",
		scene: `The rehearsal notes backdrop hangs on stage under its spotlight.${chalked}`,
	};
}
