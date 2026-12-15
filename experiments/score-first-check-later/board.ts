import type { TraceEvent } from "@workspace/trace";

/** The scoreboard as the page showed it at time t (ms from the first shot). */
export type BoardState = { t: number; score: string; pending: boolean; call: string };

/**
 * Turns the board states seen during two shots (a good one, then an offside one) into Trace events.
 * Each list starts with the board before the shot. Throws unless each shot changed the board exactly
 * twice, the guess then the call: a flicker in between would show up as a third change.
 */
export function shotEvents(goal: BoardState[], offside: BoardState[]): TraceEvent[] {
	const [, goalShown, confirmed, ...extraGoal] = goal;
	const [before, offsideShown, rolledBack, ...extraOffside] = offside;

	if (
		!goalShown ||
		!confirmed ||
		!before ||
		!offsideShown ||
		!rolledBack ||
		extraGoal.length ||
		extraOffside.length
	) {
		throw new Error(`unexpected scoreboard changes: ${JSON.stringify({ goal, offside })}`);
	}

	const event = (type: string, s: BoardState) => ({
		type,
		t: s.t,
		data: { score: s.score, pending: s.pending, call: s.call },
	});

	return [
		{ type: "shot", t: 0, data: { offside: false } },
		event("goal-shown", goalShown),
		event("goal-confirmed", confirmed),
		{ type: "offside-shot", t: before.t, data: { offside: true } },
		event("offside-shown", offsideShown),
		event("rolled-back", rolledBack),
	];
}
