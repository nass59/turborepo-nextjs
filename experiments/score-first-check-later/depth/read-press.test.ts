import { describe, expect, it } from "vite-plus/test";
import refused from "../fixtures/refused.json";
import referenceTrace from "../reference-trace.json";
import { ms } from "../timeline/read-timeline";
import { isAnswer, type LikeEvent, likeEvents, type Side } from "../try-it/events";
import { differenceIn, requestsIn } from "./read-press";

const saved = likeEvents(referenceTrace.events);
const refusal = likeEvents(refused.events);
const timeOf = (events: LikeEvent[], type: LikeEvent["type"]) =>
	ms(events.find((e) => e.type === type)?.t ?? Number.NaN);

const pressed = (side: Side, t: number): LikeEvent => ({
	type: "pressed",
	t,
	data: { side, liked: false },
});
const confirmed = (side: Side, t: number): LikeEvent => ({
	type: "confirmed",
	t,
	data: { sides: [side], slower: 1, exact: true },
});
const settled = (side: Side, t: number): LikeEvent => ({ type: "settled", t, data: { side } });

describe("differenceIn", () => {
	it("gives the time each heart needed to change", () => {
		expect(differenceIn(saved)).toBe(
			`“Shows a guess first” changed after ${timeOf(saved, "guess-shown")}. “Waits for the server” changed after ${timeOf(saved, "settled")}.`,
		);
	});

	it("says nothing before both hearts have changed, or when the server refuses", () => {
		const beforeAnswer = saved.slice(0, saved.findIndex(isAnswer));

		expect(differenceIn(beforeAnswer)).toBeUndefined();
		expect(differenceIn(refusal)).toBeUndefined();
	});

	it("says nothing about one heart", () => {
		const events = [pressed("waits", 0), confirmed("waits", 405), settled("waits", 406)];

		expect(differenceIn(events)).toBeUndefined();
	});
});

describe("requestsIn", () => {
	it.each([
		["a saved", saved, "confirmed"],
		["a refused", refusal, "refused"],
	] as const)("counts one request for %s press on both hearts", (_, events, answer) => {
		expect(requestsIn(events)).toBe(
			`One request for both hearts, which ended at ${timeOf(events, answer)}.`,
		);
	});

	it("says that a fast second press on the same heart sent nothing", () => {
		const events: LikeEvent[] = [
			pressed("guesses", 0),
			{ type: "ignored", t: 100, data: { side: "guesses" } },
			confirmed("guesses", 405),
			settled("guesses", 406),
		];

		expect(requestsIn(events)).toBe(
			"One request, which ended at 405 ms. Your other press sent nothing: the heart was still waiting.",
		);
	});

	it("says that the second heart's request waited for the first one", () => {
		const events = [
			pressed("waits", 0),
			pressed("guesses", 100),
			confirmed("waits", 405),
			settled("waits", 406),
			confirmed("guesses", 810),
		];

		expect(requestsIn(events)).toBeUndefined();
		expect(requestsIn([...events, settled("guesses", 811)])).toMatch(
			/^Two requests: the first ended at 405 ms, the second at 810 ms\./,
		);
	});

	it("says the same with the requests and the server's work listed", () => {
		const events: LikeEvent[] = [
			pressed("waits", 0),
			{ type: "left", t: 3, data: { sides: ["waits"] } },
			pressed("guesses", 100),
			{ type: "waited", t: 100, data: { sides: ["guesses"] } },
			{ type: "worked", t: 405, data: { sides: ["waits"], took: 401 } },
			confirmed("waits", 405),
			settled("waits", 406),
			{ type: "left", t: 406, data: { sides: ["guesses"] } },
			{ type: "worked", t: 810, data: { sides: ["guesses"], took: 401 } },
			confirmed("guesses", 810),
			settled("guesses", 811),
		];
		const withoutRequests = events.filter(
			({ type }) => type !== "left" && type !== "waited" && type !== "worked",
		);

		expect(requestsIn(events)).toMatch(/^Two requests:/);
		expect(requestsIn(events)).toBe(requestsIn(withoutRequests));
	});
});
