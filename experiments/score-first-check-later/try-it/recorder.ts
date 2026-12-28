import { useState } from "react";
import {
	type Answer,
	type AnswerEvent,
	type IgnoredEvent,
	isAnswer,
	isDuration,
	isRunning,
	type LikeEvent,
	type PressedEvent,
	type ScreenEvent,
	type Side,
} from "./events";
import { SERVER_WAIT } from "./server-wait";

/**
 * A stretch of the Trace that Slow time added, in ms since its first press. The browser only knows when the answer
 * arrived, so the stretch ends there: a heart pressed meanwhile is placed late by the answer's trip back, at most.
 */
type Pause = { from: number; to: number };

/** An event a heart can have only once in a Trace. */
type OnceEvent = ScreenEvent | IgnoredEvent;

/** What a heart shows, each time React changes the page. */
export type Shown = { liked: boolean; waiting: boolean };

export type Recorder = ReturnType<typeof createRecorder>;

const round = (t: number) => Math.round(t * 10) / 10;

/**
 * Leaves out the wait Slow time added, as if the clock had stopped meanwhile. A measured time is never divided.
 * Every time goes through here, so the events stay in order.
 */
function atRealSpeed(t: number, pauses: Pause[]): number {
	const paused = pauses.map(({ from, to }) => Math.max(0, Math.min(t, to) - from));

	return round(t - paused.reduce((sum, wait) => sum + wait, 0));
}

/**
 * Turns presses into a Trace, and publishes it after each event. A press made while the other heart still waits
 * joins the same Trace: Next.js sends one Server Action at a time, and the shared axis shows the second one queue.
 * `onRefusal`: the server refused, and the heart that shows a guess first has gone back.
 */
export function createRecorder(
	publish: (events: LikeEvent[]) => void,
	onRefusal: () => void,
	now = () => performance.now(),
) {
	let start = 0;
	// Measured times: Slow time is left out only when publishing, once the answer says how long the pause was.
	let events: LikeEvent[] = [];
	let pauses: Pause[] = [];
	// Every request waits for the one before it, even one whose heart isn't in this Trace.
	let exact = true;
	// The guess the server hasn't settled yet. Apart from the events: a new Trace can start before it is.
	let guess: { likedBefore: boolean; refused: boolean } | undefined;

	const pressOf = (side: Side) =>
		events.find((e): e is PressedEvent => e.type === "pressed" && e.data.side === side);
	const answerTo = (side: Side) =>
		events.find((e): e is AnswerEvent => isAnswer(e) && e.data.sides.includes(side));
	const has = (type: OnceEvent["type"], side: Side) =>
		events.some((e) => e.type === type && e.data.side === side);

	function add(...added: LikeEvent[]) {
		events = [...events, ...added];
		publish(events.map((e) => ({ ...e, t: atRealSpeed(e.t, pauses) })));
	}

	function addOnce(type: OnceEvent["type"], side: Side) {
		if (!has(type, side)) {
			add({ type, t: now() - start, data: { side } });
		}
	}

	return {
		/** `liked`: what the heart shows before this press. */
		pressed(side: Side, liked: boolean) {
			if (!isRunning(events) || pressOf(side)) {
				start = now();
				events = [];
				pauses = [];
				exact = true;
			}

			if (side === "guesses") {
				guess = { likedBefore: liked, refused: false };
			}

			add({ type: "pressed", t: now() - start, data: { side, liked } });
		},

		/** A press on a heart that still waits for the server. */
		ignored(side: Side) {
			// The heart also ignores a press just before the page presses it: that one is part of no Trace.
			if (pressOf(side) && !has("settled", side)) {
				addOnce("ignored", side);
			}
		},

		/** `worked`: how long the server says it worked. Another version of it, during a deployment, may not say. */
		answered(sides: Side[], answer: Answer, slower: number, worked?: number) {
			const t = now() - start;
			const added = SERVER_WAIT * (slower - 1);

			if (guess && sides.includes("guesses")) {
				guess.refused = answer === "refused";
			}

			// A request that failed may never have reached the server, so nothing says how long Slow time held it.
			if (answer === "failed") {
				exact = exact && slower === 1;
			} else {
				pauses = [...pauses, { from: Math.max(0, t - added), to: t }];
			}

			// The Trace may have started again since this request was sent, without the heart that sent it.
			const drawn = sides.filter(pressOf);

			if (drawn.length === 0) {
				return;
			}

			const answerEvent: AnswerEvent = { type: answer, t, data: { sides: drawn, slower, exact } };

			if (isDuration(worked)) {
				const took = round(Math.max(0, worked - added));
				add({ type: "worked", t, data: { sides: drawn, took } }, answerEvent);
			} else {
				add(answerEvent);
			}
		},

		/** Call it each time the page changes: it keeps only the changes that mean something. */
		shown(side: Side, { liked, waiting }: Shown) {
			if (side === "guesses" && guess?.refused && !waiting && liked === guess.likedBefore) {
				guess = undefined;
				onRefusal();
			}

			const press = pressOf(side);
			const answer = answerTo(side);

			if (!press) {
				return;
			}

			const changed = liked !== press.data.liked;

			if (!answer && changed) {
				addOnce("guess-shown", side);
			}

			// React drops the guess a moment after the answer: until then, the heart isn't right yet.
			if (answer && !waiting && changed === (answer.type === "confirmed")) {
				addOnce("settled", side);
			}
		},
	};
}

/** A recorder for the two like buttons, the Trace of the last press, if any, and how many guesses were refused. */
export function useRecorder() {
	const [events, setEvents] = useState<LikeEvent[]>();
	const [refusals, setRefusals] = useState(0);
	const [recorder] = useState(() =>
		createRecorder(setEvents, () => setRefusals((count) => count + 1)),
	);

	return { recorder, events, refusals };
}
