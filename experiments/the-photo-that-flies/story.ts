import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

// From the Demo's pages, which the Trace doesn't record.
export const NAME = "photo-1";
export const ALT = "A hill at sunset";
const HEADINGS: Record<string, string> = { "/": "Gallery", "/photo": ALT };

/** A duration: to a tenth of a ms under 10 ms, where rounding would hide the difference. */
export const ms = (t: number) => `${t < 10 ? Math.round(t * 10) / 10 : Math.round(t)} ms`;

type Place = "board" | "easel" | "away";

/**
 * The studio at one Step, read from the Trace. The board is the browser tab. The small drawing (the
 * gallery's photo) starts on it and the large one (the photo page's) waits on the easel. The browser
 * copies the small one, the large one goes up, the photo flies between them and lands. Back puts
 * the small one straight up again.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const find = (type: string) => trace.events.find((e) => e.type === type);
	const since = (from: string, to: string) => ms((find(to)?.t ?? 0) - (find(from)?.t ?? 0));
	const current = trace.events[step.at];
	const type = current?.type ?? "";
	const stage = step.index;

	const flying = current?.data.photoAnimated === true;
	const landed = type === "finished";
	const swapped = type === "rendered" || type === "started" || landed;
	const drawings: { small: Place; large: Place } = {
		small: landed ? "away" : "board",
		large: swapped ? "board" : "easel",
	};

	const times = {
		rendered: since("captured", "rendered"),
		started: since("captured", "started"),
		flight: since("started", "finished"),
	};
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{
			scene: "The label under both drawings",
			real: "<ViewTransition name>",
			value: NAME,
			from: stepAt("shown"),
		},
		{
			scene: "The assistant's copy",
			real: "the browser's snapshot of the old page",
			value: "",
			from: stepAt("captured"),
		},
		{
			scene: "The large drawing goes up",
			real: "the photo page, rendered",
			value: `+${times.rendered}`,
			from: stepAt("rendered"),
		},
		{
			scene: "The in-betweens begin",
			real: "the animation starts",
			value: `+${times.started}`,
			from: stepAt("started"),
		},
		{
			scene: "The last in-between",
			real: "the animation ends",
			value: `${times.flight} later`,
			from: stepAt("finished"),
		},
		{
			scene: "The small drawing, up again",
			real: "the browser's Back button",
			value: find("back")?.data.photoAnimated ? "animated" : "no animation",
			from: stepAt("back"),
		},
	];
	const details: Record<string, string> = {
		rendered: `+${times.rendered}`,
		started: `+${times.started}`,
		finished: `${times.flight} flight`,
		back: flying ? "animated" : "no flight",
	};
	const path = String(current?.data.path ?? "");

	return {
		stage,
		path,
		// While the swap is hidden, the visitor still sees the old page's heading.
		heading: type === "rendered" ? HEADINGS["/"] : HEADINGS[path],
		drawings,
		/** Whether the browser holds a snapshot of the old page. */
		copied: type === "captured" || type === "rendered" || type === "started",
		flying,
		/** Where the photo the visitor sees is: 0 at the small drawing, 1 at the large one. */
		photo: photoAt(flying, landed),
		/** Whether the photo travels to its place at this Step; on Back it jumps. */
		moves: type !== "back" || flying,
		behind,
		words: words(stage, times),
		readout: [vocabulary[type], details[type] ?? path].join(" · "),
	};
}

function photoAt(flying: boolean, landed: boolean) {
	if (flying) {
		return 0.5;
	}

	return landed ? 1 : 0;
}

/** The legend and the scene's description at one Step. Each time appears only once its Step is reached. */
function words(stage: number, times: { rendered: string; started: string; flight: string }) {
	const reached = (id: string) => stage >= stepAt(id);
	const name = `The name both photos share, ${NAME}`;

	if (reached("back")) {
		return {
			name,
			snapshot: "Snapshot: none taken on Back",
			inBetweens: `In-betweens: none on Back, ${times.flight} of them on the click`,
			scene: `The small drawing of “${ALT}” is on the board again, and the large one is on the easel. There are no in-betweens.`,
		};
	}

	if (reached("finished")) {
		return {
			name,
			snapshot: "Snapshot: thrown away, the real page is showing",
			inBetweens: `In-betweens: all played, in ${times.flight}`,
			scene: `The large drawing of “${ALT}” is alone on the board.`,
		};
	}

	if (reached("started")) {
		return {
			name,
			snapshot: "Snapshot: where the flight starts from",
			inBetweens: `In-betweens: the flight, starting ${times.started} after the snapshot`,
			scene: `Between the small and the large drawing of “${ALT}”, in-between drawings show the photo moving and growing.`,
		};
	}

	const waiting = "In-betweens: the frames of the flight, none yet";

	if (reached("rendered")) {
		return {
			name,
			snapshot: `Snapshot: still showing, ${times.rendered} after it was taken`,
			inBetweens: waiting,
			scene: `The large drawing of “${ALT}” is pinned up faintly beside the small one. Both have the label ${NAME}.`,
		};
	}

	if (reached("captured")) {
		return {
			name,
			snapshot: "Snapshot: the old page, as the browser copied it",
			inBetweens: waiting,
			scene: `The assistant copies the small drawing of “${ALT}” on the board.`,
		};
	}

	return {
		name,
		snapshot: "Snapshot: the browser's copy of the old page, none yet",
		inBetweens: waiting,
		scene: `A small drawing of “${ALT}” is on the board and a large one waits on the easel. Both have the label ${NAME}.`,
	};
}
