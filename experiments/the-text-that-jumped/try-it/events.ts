import type { TraceEvent } from "@workspace/trace";

/** What the list can use as the key of a row. */
export const KEYS = ["index", "random", "id"] as const;
export type KeyChoice = (typeof KEYS)[number];

/** Each key, as the visitor chooses it. */
export const KEY_NAMES: Record<KeyChoice, string> = {
	index: "The index",
	random: "A random number",
	id: "The row's id",
};

/** What a visitor sees of an input box: the name beside it, and the note in it. */
export type Shown = { name: string; note: string };

/** An input box on the page. `node` is the box itself: two boxes that look the same are still two. */
export type Box = Shown & { node: unknown };

type Timed<Type, Data> = { type: Type; t: number; data: Data };

type PressedEvent = Timed<"pressed", { key: KeyChoice }>;
export type BoxEvent =
	| Timed<"removed", { before: Shown }>
	| Timed<"kept", { before: Shown; after: Shown }>
	| Timed<"created", { after: Shown }>;

/** One press on "Add a row on top", then one event for each box that was or is on the page. `t` is in ms since it. */
export type PressTrace = [PressedEvent, ...BoxEvent[]];

const shown = ({ name, note }: Shown): Shown => ({ name, note });

/**
 * What React did with each box, `t` ms after the press: the removed ones, then the others from top to bottom. Only the
 * boxes themselves are compared, never what the chosen key should do.
 */
export function compareBoxes(before: Box[], after: Box[], t: number): BoxEvent[] {
	const old = new Map(before.map((box) => [box.node, box]));
	const current = new Set(after.map((box) => box.node));

	const removed = before
		.filter((box) => !current.has(box.node))
		.map((box): BoxEvent => ({ type: "removed", t, data: { before: shown(box) } }));

	const present = after.map((box): BoxEvent => {
		const same = old.get(box.node);

		return same
			? { type: "kept", t, data: { before: shown(same), after: shown(box) } }
			: { type: "created", t, data: { after: shown(box) } };
	});

	return [...removed, ...present];
}

/** What a stored Trace says of a box, or undefined if it says something else. */
function readShown(value: unknown): Shown | undefined {
	if (typeof value !== "object" || value === null || !("name" in value) || !("note" in value)) {
		return undefined;
	}

	const { name, note } = value;

	return typeof name === "string" && typeof note === "string" ? { name, note } : undefined;
}

function readEvent({ type, t, data }: TraceEvent): PressedEvent | BoxEvent {
	const key = KEYS.find((choice) => choice === data.key);
	const before = readShown(data.before);
	const after = readShown(data.after);

	if (type === "pressed" && key) {
		return { type, t, data: { key } };
	}

	if (type === "removed" && before) {
		return { type, t, data: { before } };
	}

	if (type === "kept" && before && after) {
		return { type, t, data: { before, after } };
	}

	if (type === "created" && after) {
		return { type, t, data: { after } };
	}

	throw new Error(`Not an event of this list: ${JSON.stringify({ type, t, data })}`);
}

/** Reads a stored Trace, and throws on one the timeline couldn't draw. */
export function boxEvents(events: TraceEvent[]): PressTrace {
	const [press, ...rest] = events.map(readEvent);
	const boxes = rest.filter((event) => event.type !== "pressed");

	if (press?.type !== "pressed" || boxes.length !== rest.length) {
		throw new Error("A Trace of this list has one press, at its start");
	}

	return [press, ...boxes];
}
