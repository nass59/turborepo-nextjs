import type { BoxEvent, KeyChoice, PressTrace, Shown } from "../try-it/events";

/** One input box. Without `before`, it starts at the press; without `after`, it ends there. */
export type Lane = {
	title: string;
	state: "Kept" | "New" | "Removed";
	before?: Shown;
	after?: Shown;
	/** The box stayed, and another name is beside it now. */
	renamed: boolean;
	words: string;
};

export type Timeline = {
	/** The key of the list, as it reads in a sentence. */
	key: string;
	/** How long React took to change the page, to read. */
	done: string;
	lanes: Lane[];
};

/** Each key, as it reads in a sentence. */
export const KEY_WORDS: Record<KeyChoice, string> = {
	index: "the index",
	random: "a random number",
	id: "the row's id",
};

/** A time to read. A browser that rounds its clock can measure 0, which would say that no time passed. */
export function duration(t: number): string {
	if (t === 0) {
		return "less than 1 ms";
	}

	return `${t < 1 ? t.toFixed(1) : Math.round(t)} ms`;
}

export const quoted = (note: string) => `“${note}”`;

function keptLane(before: Shown, after: Shown): Omit<Lane, "title"> {
	const renamed = before.name !== after.name;
	const place = renamed
		? `Kept, but the name beside it changed from ${before.name} to ${after.name}.`
		: `Kept beside ${after.name}.`;
	const content = after.note ? `still says ${quoted(after.note)}` : "is still empty";

	return { state: "Kept", before, after, renamed, words: `${place} The box ${content}.` };
}

function laneOf(event: BoxEvent): Omit<Lane, "title"> {
	if (event.type === "kept") {
		return keptLane(event.data.before, event.data.after);
	}

	if (event.type === "created") {
		const { after } = event.data;
		const content = after.note ? `with ${quoted(after.note)}` : "and empty";

		return { state: "New", after, renamed: false, words: `New, beside ${after.name}, ${content}.` };
	}

	const { before } = event.data;
	const content = before.note ? `${quoted(before.note)} went with it` : "empty";

	return {
		state: "Removed",
		before,
		renamed: false,
		words: `Removed. It was beside ${before.name}, and ${content}.`,
	};
}

/** Reads a Trace into what the timeline draws. O(n) in boxes; a press has at most 11. */
export function readTimeline([press, ...boxes]: PressTrace): Timeline {
	return {
		key: KEY_WORDS[press.data.key],
		// React changes every box at once, so each event has the same time.
		done: duration(boxes[0]?.t ?? 0),
		lanes: boxes.map((event, i) => ({ title: `Box ${i + 1}`, ...laneOf(event) })),
	};
}
