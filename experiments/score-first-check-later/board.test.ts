import { describe, expect, it } from "vite-plus/test";
import { type BoardState, shotEvents } from "./board.ts";

const at = (t: number, score: string, pending: boolean, call: string): BoardState => ({
	t,
	score,
	pending,
	call,
});
const goal = [at(0, "0", false, ""), at(1, "1", true, ""), at(606, "1", false, "Goal!")];
const offside = [
	at(607, "1", false, "Goal!"),
	at(608, "2", true, "Goal!"),
	at(1218, "1", false, "Offside: no goal"),
];

describe("shotEvents", () => {
	it("turns two clean shots into the six Trace events", () => {
		const events = shotEvents(goal, offside);

		expect(events.map((e) => [e.type, e.t])).toEqual([
			["shot", 0],
			["goal-shown", 1],
			["goal-confirmed", 606],
			["offside-shot", 607],
			["offside-shown", 608],
			["rolled-back", 1218],
		]);
		expect(events.at(-1)?.data).toEqual({ score: "1", pending: false, call: "Offside: no goal" });
	});

	it("fails loudly when the board flickers between the guess and the call", () => {
		const flicker = [goal[0], goal[1], at(300, "0", false, ""), goal[2]] as BoardState[];

		expect(() => shotEvents(flicker, offside)).toThrow("unexpected scoreboard changes");
	});

	it("fails loudly when a shot never settles on a call", () => {
		expect(() => shotEvents(goal, offside.slice(0, 2))).toThrow("unexpected scoreboard changes");
	});
});
