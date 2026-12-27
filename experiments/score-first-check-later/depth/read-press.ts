import { ms } from "../timeline/read-timeline";
import { isAnswer, isRunning, type LikeEvent, NAMES, type Side } from "../try-it/events";

/** How soon each heart changed, once the server has said yes to a press on both. */
export function differenceIn(events: LikeEvent[]): string | undefined {
	const answer = events.find(isAnswer);
	const at = (type: LikeEvent["type"], side: Side) =>
		events.find((e) => e.type === type && "side" in e.data && e.data.side === side)?.t;
	const guessed = at("guess-shown", "guesses");
	const waited = at("settled", "waits");
	const savedBoth = answer?.type === "confirmed" && answer.data.sides.length === 2;

	if (!savedBoth || guessed === undefined || waited === undefined) {
		return undefined;
	}

	return `“${NAMES.guesses}” changed after ${ms(guessed)}. “${NAMES.waits}” changed after ${ms(waited)}.`;
}

/** What a press sent to the server, once every heart in it shows the answer. */
export function requestsIn(events: LikeEvent[]): string | undefined {
	const [first, second] = events.filter(isAnswer);

	if (!first || isRunning(events)) {
		return undefined;
	}

	const both = first.data.sides.length === 2;
	const requests = second
		? `Two requests: the first ended at ${ms(first.t)}, the second at ${ms(second.t)}. The second one left only once the first had ended.`
		: `One request${both ? " for both hearts" : ""}, which ended at ${ms(first.t)}.`;
	const ignored = events.some(({ type }) => type === "ignored")
		? " Your other press sent nothing: the heart was still waiting."
		: "";

	return requests + ignored;
}
