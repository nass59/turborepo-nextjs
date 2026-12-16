import type { TraceEvent } from "@workspace/trace";

/** What the browser showed at one moment: `note` and `seconds` are null when the notes page is gone. */
export type Look = {
	/** ms on the page's clock (`performance.now()`). */
	t: number;
	path: string;
	note: string | null;
	seconds: number | null;
	/** The computed `display` of the notes page: "none" while <Activity> hides it. */
	display: string | null;
};

/** When the notes page's Effect ran its setup and its cleanup, on the page's clock. */
export type Marks = { started: number[]; stopped: number[] };

export type Looks = { shown: Look; typed: Look; hidden: Look; restored: Look; ticked: Look };

const round = (ms: number) => Math.round(ms * 10) / 10;

/**
 * Turns one rehearsal (open the notes, type, go to the cast list, come back, wait a tick) into
 * Trace events, timed from the Effect's first setup. Throws unless the Effect started twice and
 * stopped once: any other count means the page mounted or hid more often than the rehearsal did.
 */
export function rehearsalEvents(looks: Looks, marks: Marks): TraceEvent[] {
	const [first, second, ...extraStarts] = marks.started;
	const [stop, ...extraStops] = marks.stopped;

	if (first === undefined || second === undefined || stop === undefined) {
		throw new Error(`the Effect ran too few times: ${JSON.stringify(marks)}`);
	}

	if (extraStarts.length || extraStops.length) {
		throw new Error(`the Effect ran too many times: ${JSON.stringify(marks)}`);
	}

	const event = (type: string, t: number, look: Look): TraceEvent => ({
		type,
		t: round(t - first),
		data: { path: look.path, note: look.note, seconds: look.seconds, display: look.display },
	});

	return [
		event("shown", first, looks.shown),
		event("typed", looks.typed.t, looks.typed),
		event("hidden", stop, looks.hidden),
		event("restored", second, looks.restored),
		event("ticked", looks.ticked.t, looks.ticked),
	];
}
