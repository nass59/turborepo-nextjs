import { parseTrace } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "../experiment";
import refused from "../fixtures/refused.json" with { type: "json" };
import referenceTrace from "../reference-trace.json" with { type: "json" };
import { isAnswer, type LikeEvent, likeEvents, SIDES } from "../try-it/events";
import { ms, readTimeline } from "./read-timeline";

const read = (trace: unknown) => likeEvents(parseTrace(trace, experiment.vocabulary).events);

const recordings = [
	{ name: "the Reference Trace", events: read(referenceTrace) },
	{ name: "a refused press", events: read(refused) },
];

const timeOf = (events: LikeEvent[], type: string, side?: string) =>
	events.find((e) => e.type === type && (!side || ("side" in e.data && e.data.side === side)))?.t ??
	Number.NaN;

describe.each(recordings)("readTimeline on $name", ({ events }) => {
	const answer = events.find(isAnswer);
	const { lanes, answers, ticks } = readTimeline(events);

	it("draws one answer for both lanes, at its measured time", () => {
		expect(answer?.data.sides).toEqual(["waits", "guesses"]);
		expect(answers).toHaveLength(1);
		expect(answers[0]?.label).toBe(`Server answered: ${ms(answer?.t ?? Number.NaN)}`);
	});

	it("fills each lane from the press to the end, without a hole", () => {
		for (const side of SIDES) {
			const { bars } = lanes[side];

			expect(bars[0]?.from).toBeLessThan(0.01);
			expect(bars.at(-1)?.to).toBe(1);
			expect(bars.slice(1).map((bar) => bar.from)).toEqual(bars.slice(0, -1).map((b) => b.to));
		}
	});

	it("puts the guess before the answer, and each result after it", () => {
		const at = answers[0]?.at ?? Number.NaN;

		expect(lanes.guesses.bars.find((bar) => bar.kind === "guess")?.from).toBeLessThan(at);
		expect(lanes.waits.bars.at(-1)?.from).toBeGreaterThanOrEqual(at);
		expect(lanes.guesses.bars.at(-1)?.from).toBeGreaterThanOrEqual(at);
	});

	it("gives every time of the drawing in words", () => {
		expect(lanes.waits.words).toContain(ms(answer?.t ?? Number.NaN));
		expect(lanes.guesses.words).toContain(ms(answer?.t ?? Number.NaN));
		expect(lanes.guesses.words).toContain(ms(timeOf(events, "guess-shown")));
		expect(lanes.guesses.words).toContain(ms(timeOf(events, "settled", "guesses")));
	});

	it("marks the axis from 0, inside the drawing", () => {
		expect(ticks[0]).toEqual({ at: 0, label: "0 ms" });
		expect(ticks.length).toBeGreaterThanOrEqual(3);
		expect(ticks.every((tick) => tick.at <= 0.9)).toBe(true);
	});
});

describe("readTimeline", () => {
	it("keeps a confirmed heart, and takes a refused one back", () => {
		const [yes, no] = recordings.map(({ events }) => readTimeline(events).lanes);

		expect(yes?.waits.bars.map((b) => [b.label, b.liked])).toEqual([
			["Nothing changes", false],
			["Saved", true],
		]);
		expect(yes?.guesses.bars.at(-1)).toMatchObject({ kind: "confirmed", liked: true });
		expect(no?.waits.words).toContain("The heart never changed.");
		expect(no?.guesses.bars.map((b) => [b.label, b.liked])).toEqual([
			["Nothing changes", false],
			["Shows the guess", true],
			["Went back", false],
		]);
		expect(no?.guesses.words).toMatch(/The heart went back at \d+ ms\.$/);
	});

	it("fills the axis while the server is silent, and says so", () => {
		const { lanes, answers } = readTimeline([
			{ type: "pressed", t: 0, data: { side: "guesses", liked: false } },
			{ type: "guess-shown", t: 2, data: { side: "guesses" } },
		]);

		expect(answers).toEqual([]);
		expect(lanes.guesses.bars.at(-1)).toMatchObject({ kind: "guess", to: 1 });
		expect(lanes.guesses.words).toBe("The heart changed at 2 ms. The server is still checking.");
		expect(lanes.waits).toEqual({ bars: [], words: "Not pressed this time." });
	});

	it("draws two answers when the hearts were pressed one after the other", () => {
		const { answers, lanes } = readTimeline([
			{ type: "pressed", t: 0, data: { side: "waits", liked: false } },
			{ type: "pressed", t: 100, data: { side: "guesses", liked: false } },
			{ type: "confirmed", t: 400, data: { sides: ["waits"], slower: 1, exact: true } },
			{ type: "refused", t: 800, data: { sides: ["guesses"], slower: 1, exact: true } },
		]);

		expect(answers.map((answer) => answer.label)).toEqual(["Answer 1: 400 ms", "Answer 2: 800 ms"]);
		expect(lanes.guesses.words).toContain("Pressed at 100 ms.");
	});

	it("draws and says the same with the requests and the server's work listed", () => {
		const press: LikeEvent[] = [
			{ type: "pressed", t: 0, data: { side: "waits", liked: false } },
			{ type: "pressed", t: 100, data: { side: "guesses", liked: false } },
			{ type: "confirmed", t: 410, data: { sides: ["waits"], slower: 1, exact: true } },
			{ type: "confirmed", t: 820, data: { sides: ["guesses"], slower: 1, exact: true } },
		];
		const requests: LikeEvent[] = [
			{ type: "left", t: 3, data: { sides: ["waits"] } },
			{ type: "waited", t: 100, data: { sides: ["guesses"] } },
			{ type: "worked", t: 410, data: { sides: ["waits"], took: 401 } },
			{ type: "left", t: 410, data: { sides: ["guesses"] } },
			{ type: "worked", t: 820, data: { sides: ["guesses"], took: 401 } },
		];
		const all = [...press, ...requests].sort((a, b) => a.t - b.t);

		expect(readTimeline(likeEvents(all))).toEqual(readTimeline(press));
	});

	it("says a time is approximate when the press came during the wait Slow time added", () => {
		const { lanes } = readTimeline([
			{ type: "pressed", t: 0, data: { side: "waits", liked: false } },
			{ type: "pressed", t: 450, data: { side: "guesses", liked: false } },
			{ type: "guess-shown", t: 450, data: { side: "guesses" } },
			{ type: "confirmed", t: 450, data: { sides: ["waits"], slower: 5, exact: true } },
		]);

		expect(lanes.guesses.words).toContain(
			"Pressed at about 450 ms. The heart changed at about 450 ms.",
		);
		expect(lanes.waits.words).not.toContain("about");
	});

	it.each([true, false])("says whether Slow time is left in, when exact is %s", (exact) => {
		const timeline = readTimeline([
			{ type: "pressed", t: 0, data: { side: "waits", liked: false } },
			{ type: "failed", t: 12, data: { sides: ["waits"], slower: 5, exact } },
			{ type: "settled", t: 13, data: { side: "waits" } },
		]);

		expect(timeline.slowTimeLeftIn).toBe(!exact);
		expect(timeline.lanes.waits.words).toBe(
			"The request failed at 12 ms. The heart never changed.",
		);
	});
});

describe("likeEvents", () => {
	it.each([
		{ type: "goal-shown", t: 0, data: {} },
		{ type: "pressed", t: 0, data: { side: "left", liked: false } },
		{ type: "confirmed", t: 0, data: { sides: ["waits"], slower: 1 } },
		{ type: "worked", t: 0, data: { sides: ["waits"], took: -1 } },
		{ type: "worked", t: 0, data: { sides: ["waits"] } },
		{ type: "left", t: 0, data: { side: "waits" } },
		{ type: "waited", t: 0, data: { sides: ["left"] } },
	])("throws on $type with $data", (event) => {
		expect(() => likeEvents([event])).toThrow("Not an event of a like");
	});
});

describe("ms", () => {
	it.each([
		[0, "0 ms"],
		[0.4, "0.4 ms"],
		[405.3, "405 ms"],
	])("writes %d as %s", (t, text) => {
		expect(ms(t)).toBe(text);
	});
});
