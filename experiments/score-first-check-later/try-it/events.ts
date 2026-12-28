import type { TraceEvent } from "@workspace/trace";

/** The two like buttons: one waits for the server, one shows a guess first. */
export const SIDES = ["waits", "guesses"] as const;
export type Side = (typeof SIDES)[number];

export const NAMES: Record<Side, string> = {
	waits: "Waits for the server",
	guesses: "Shows a guess first",
};

/** How a request ended: the server said yes, said no, or never answered. */
const ANSWERS = ["confirmed", "refused", "failed"] as const;
export type Answer = (typeof ANSWERS)[number];

type Timed<Type, Data> = { type: Type; t: number; data: Data };

/** `liked`: what the heart showed before the press. */
export type PressedEvent = Timed<"pressed", { side: Side; liked: boolean }>;
/**
 * One request can answer both hearts. `slower`: the Slow time it was sent with. `exact`: whether the wait added by
 * Slow time could be left out of `t`.
 */
export type AnswerEvent = Timed<Answer, { sides: Side[]; slower: number; exact: boolean }>;
/** `guess-shown`: the heart changed before the answer. `settled`: it shows what the server decided. */
export type ScreenEvent = Timed<"guess-shown" | "settled", { side: Side }>;
/** The heart was pressed again while it waited, and did nothing. Written once, however many times it was pressed. */
export type IgnoredEvent = Timed<"ignored", { side: Side }>;
/** `left`: the browser sent the request. `waited`: it was asked for while another one had no answer yet. */
export type RequestEvent = Timed<"left" | "waited", { sides: Side[] }>;
/** `took`: how long the server worked for this request, by its own clock and without Slow time. `t`: its answer's. */
export type WorkedEvent = Timed<"worked", { sides: Side[]; took: number }>;

/** One event of a press. `t` is in ms since the first press of the Trace, at real speed. */
export type LikeEvent =
	| PressedEvent
	| AnswerEvent
	| ScreenEvent
	| IgnoredEvent
	| RequestEvent
	| WorkedEvent;

export const isAnswer = (event: LikeEvent): event is AnswerEvent =>
	ANSWERS.some((answer) => answer === event.type);

/** Whether a heart that was pressed doesn't show the server's decision yet. O(n²) in events; a Trace has at most 14. */
export const isRunning = (events: LikeEvent[]) =>
	events.some(
		({ type, data }) =>
			type === "pressed" && !events.some((e) => e.type === "settled" && e.data.side === data.side),
	);

const isSide = (value: unknown): value is Side => SIDES.some((side) => side === value);

/** A time in ms that can be shown. */
export const isDuration = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value) && value >= 0;

/** Reads a stored Trace, and throws on an event the timeline couldn't draw. */
export function likeEvents(events: TraceEvent[]): LikeEvent[] {
	return events.map(({ type, t, data }) => {
		const { side, sides, liked, slower, exact, took } = data;

		if (type === "pressed" && isSide(side) && typeof liked === "boolean") {
			return { type, t, data: { side, liked } };
		}

		if ((type === "guess-shown" || type === "settled" || type === "ignored") && isSide(side)) {
			return { type, t, data: { side } };
		}

		if ((type === "left" || type === "waited") && Array.isArray(sides) && sides.every(isSide)) {
			return { type, t, data: { sides } };
		}

		if (type === "worked" && Array.isArray(sides) && sides.every(isSide) && isDuration(took)) {
			return { type, t, data: { sides, took } };
		}

		const answer = ANSWERS.find((listed) => listed === type);

		const timed = typeof slower === "number" && typeof exact === "boolean";

		if (answer && Array.isArray(sides) && sides.every(isSide) && timed) {
			return { type: answer, t, data: { sides, slower, exact } };
		}

		throw new Error(`Not an event of a like: ${JSON.stringify({ type, t, data })}`);
	});
}
