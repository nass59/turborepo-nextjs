import {
	type Answer,
	type AnswerEvent,
	isAnswer,
	type LikeEvent,
	type Side,
} from "../try-it/events";
import { SERVER_WAIT } from "../try-it/server-wait";

/** What the screen showed for a while. `from` and `to` go from 0 to 1, along the axis both lanes share. */
export type Bar = {
	kind: "nothing" | "guess" | Answer;
	label: string;
	liked: boolean;
	from: number;
	to: number;
};

/** One heart: what it showed, drawn and in words. No bars if it wasn't pressed. */
type Lane = { bars: Bar[]; words: string };

/** A line through both lanes. */
type AnswerLine = { at: number; label: string };

export type Timeline = {
	lanes: Record<Side, Lane>;
	answers: AnswerLine[];
	ticks: { at: number; label: string }[];
	/** A request failed in Slow time: these times may still hold some of the wait it added. */
	slowTimeLeftIn: boolean;
};

/** A time to read: "405 ms", or "0.4 ms" when rounding would say that no time passed. */
export const ms = (t: number) => `${t > 0 && t < 1 ? t.toFixed(1) : Math.round(t)} ms`;

const RESULTS: Record<Side, Record<Answer, string>> = {
	waits: { confirmed: "Saved", refused: "Refused", failed: "Not saved" },
	guesses: { confirmed: "Saved", refused: "Went back", failed: "Went back" },
};

/** The times of one heart, or undefined if it wasn't pressed. O(n) in events; a Trace has at most 10. */
function timesOf(events: LikeEvent[], side: Side) {
	const pressed = events.find((e) => e.type === "pressed" && e.data.side === side);
	const at = (type: "guess-shown" | "settled") =>
		events.find((e) => e.type === type && e.data.side === side)?.t;

	if (pressed?.type !== "pressed") {
		return undefined;
	}

	return {
		pressed: pressed.t,
		likedBefore: pressed.data.liked,
		guessShown: at("guess-shown"),
		answer: events.find((e): e is AnswerEvent => isAnswer(e) && e.data.sides.includes(side)),
		settled: at("settled"),
	};
}

type Times = NonNullable<ReturnType<typeof timesOf>>;

/** What the heart showed, one bar after the other, up to the end of the axis. */
function barsOf(side: Side, times: Times, end: number): Bar[] {
	const { pressed, likedBefore, guessShown, answer, settled } = times;
	const decided = settled ?? end;
	const bar = (kind: Bar["kind"], label: string, liked: boolean, from: number, to: number) => ({
		kind,
		label,
		liked,
		from: from / end,
		to: to / end,
	});

	const bars = [bar("nothing", "Nothing changes", likedBefore, pressed, guessShown ?? decided)];

	if (guessShown !== undefined) {
		bars.push(bar("guess", "Shows the guess", !likedBefore, guessShown, decided));
	}

	if (answer && settled !== undefined) {
		const liked = answer.type === "confirmed" ? !likedBefore : likedBefore;
		bars.push(bar(answer.type, RESULTS[side][answer.type], liked, settled, end));
	}

	return bars;
}

/** What the server did, as the end of a lane's words. */
function answerWords({ type, t }: AnswerEvent): string {
	const words: Record<Answer, string> = {
		confirmed: `The server said yes at ${ms(t)}.`,
		refused: `The server said no at ${ms(t)}.`,
		failed: `The request failed at ${ms(t)}.`,
	};

	return words[type];
}

/** What the page showed once it knew the answer. */
function resultWords(confirmed: boolean, guessed: boolean, settled: number): string {
	if (confirmed) {
		return guessed
			? `The page showed it as saved at ${ms(settled)}.`
			: `Only then did the heart change, at ${ms(settled)}.`;
	}

	return guessed ? `The heart went back at ${ms(settled)}.` : "The heart never changed.";
}

/** The lane in words, with every time of the drawing. `slowed`: Slow time added a wait to this Trace. */
function wordsOf({ pressed, guessShown, answer, settled }: Times, slowed: boolean): string {
	const isLate = pressed >= 1;
	// Pressed while the other heart waited: the recorder can't place it exactly in a wait that Slow time stretched.
	const at = isLate && slowed ? "at about" : "at";
	const late = isLate ? [`Pressed ${at} ${ms(pressed)}.`] : [];
	const guess = guessShown === undefined ? [] : [`The heart changed ${at} ${ms(guessShown)}.`];

	if (!answer) {
		const waiting = guess.length > 0 ? "The server is still checking." : "Nothing has changed yet.";

		return [...late, ...guess, waiting].join(" ");
	}

	const parts = [...late, ...guess, answerWords(answer)];

	if (settled !== undefined) {
		parts.push(resultWords(answer.type === "confirmed", guess.length > 0, settled));
	}

	return parts.join(" ");
}

/** The step between two marks of the axis: 1, 2 or 5 times a power of ten, for 2 to 5 marks. */
function tickStep(end: number): number {
	const power = 10 ** Math.floor(Math.log10(end / 2));

	return power * ([5, 2].find((times) => power * times <= end / 2) ?? 1);
}

function ticksOf(end: number) {
	const step = tickStep(end);
	const times = Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step);

	// A mark at the very end would write its time outside the card.
	return times.filter((t) => t <= end * 0.9).map((t) => ({ at: t / end, label: ms(t) }));
}

/** The label of an answer's line, numbered when there are several. */
function answerLabel({ type, t }: AnswerEvent, index: number, count: number): string {
	const failed = type === "failed";

	if (count === 1) {
		return `${failed ? "Request failed" : "Server answered"}: ${ms(t)}`;
	}

	return `${failed ? "Failure" : "Answer"} ${index + 1}: ${ms(t)}`;
}

/** Reads a Trace into what the timeline draws. */
export function readTimeline(events: LikeEvent[]): Timeline {
	const answers = events.filter(isAnswer);
	// Room after the last event for its result. While the server is silent, the axis already has its usual length.
	const end = Math.max(SERVER_WAIT, ...events.map((e) => e.t)) * 1.6;

	const slowed = answers.some((e) => e.data.slower > 1);

	const lane = (side: Side): Lane => {
		const times = timesOf(events, side);

		return times
			? { bars: barsOf(side, times, end), words: wordsOf(times, slowed) }
			: { bars: [], words: "Not pressed this time." };
	};

	return {
		lanes: { waits: lane("waits"), guesses: lane("guesses") },
		answers: answers.map((answer, i) => ({
			at: answer.t / end,
			label: answerLabel(answer, i, answers.length),
		})),
		ticks: ticksOf(end),
		slowTimeLeftIn: answers.some((e) => !e.data.exact),
	};
}
