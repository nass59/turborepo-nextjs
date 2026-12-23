import type { TraceEvent, Vocabulary } from "@workspace/trace";

export const vocabulary: Vocabulary = {
	shown: "Gallery shown",
	captured: "Old view captured",
	rendered: "New page rendered",
	started: "Animation started",
	finished: "Animation finished",
	back: "Back on the gallery",
};

/** The Demo file the Trace is about, relative to this package. */
export const code = "demo/app/page.tsx";

/** A time on the page's clock (`performance.now()`) and the path in the address bar then. */
export type Moment = { t: number; path: string };

/** One `document.startViewTransition` call. A stage it never reached is missing, and `error` says why. */
export type Transition = {
	called: number;
	captured?: Moment;
	rendered?: Moment;
	started?: Moment;
	finished?: Moment;
	/** Whether the photo had an animation of its own when the transition was ready. */
	photoAnimated: boolean;
	error?: string;
};

/** One visit: the gallery, a click on the photo, then the browser's Back button. */
export type Visit = {
	shown: Moment;
	/** Just before the click, on the page's clock. */
	clicked: number;
	/** Just before going Back, on the page's clock. */
	left: number;
	back: Moment;
	/** Every transition of the visit, in the order they were called. */
	transitions: Transition[];
};

const round = (ms: number) => Math.round(ms * 10) / 10;

function clickTransition({ clicked, left, transitions }: Visit): Transition {
	const started = transitions.filter((t) => t.called >= clicked && t.called < left);
	const [transition] = started;

	if (!transition || started.length > 1) {
		throw new Error(`the click started ${started.length} transitions, expected 1`);
	}

	return transition;
}

/**
 * Turns one visit into Trace events, timed from the gallery being shown. Throws unless the click
 * started exactly one transition that reached every stage.
 */
export function visitEvents(visit: Visit): TraceEvent[] {
	const transition = clickTransition(visit);
	const backTransitions = visit.transitions.filter((t) => t.called >= visit.left);

	const event = (type: string, { t, path }: Moment, data = {}): TraceEvent => ({
		type,
		t: round(t - visit.shown.t),
		data: { path, ...data },
	});

	const stage = (type: "captured" | "rendered" | "started" | "finished", data = {}) => {
		const moment = transition[type];

		if (!moment) {
			throw new Error(`the transition never reached "${type}": ${transition.error ?? "no error"}`);
		}

		return event(type, moment, data);
	};

	return [
		event("shown", visit.shown),
		stage("captured"),
		stage("rendered"),
		stage("started", { photoAnimated: transition.photoAnimated }),
		stage("finished"),
		event("back", visit.back, {
			transition: backTransitions.length > 0,
			photoAnimated: backTransitions.some((t) => t.photoAnimated),
		}),
	];
}
