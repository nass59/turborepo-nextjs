import { parseTrace } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "../experiment";
import idTrace from "../fixtures/id.json" with { type: "json" };
import randomTrace from "../fixtures/random.json" with { type: "json" };
import referenceTrace from "../reference-trace.json" with { type: "json" };
import { boxEvents } from "../try-it/events";
import { duration, readTimeline } from "./read-timeline";

const read = (trace: unknown) => boxEvents(parseTrace(trace, experiment.vocabulary).events);

const index = read(referenceTrace);
const random = read(randomTrace);
const id = read(idTrace);

describe.each([
	{ name: "the index", trace: index },
	{ name: "a random number", trace: random },
	{ name: "the row's id", trace: id },
])("readTimeline on the recording of $name", ({ name, trace }) => {
	const { key, done, lanes } = readTimeline(trace);
	const [, ...boxes] = trace;

	it("names the key, and says when React was done", () => {
		expect(key).toBe(name);
		expect(done).toBe(duration(boxes[0]?.t ?? Number.NaN));
	});

	it("draws one lane for each box, before the press, after it, or both", () => {
		expect(lanes.map((lane) => lane.title)).toEqual(boxes.map((_, i) => `Box ${i + 1}`));
		expect(lanes.map((lane) => [Boolean(lane.before), Boolean(lane.after)])).toEqual(
			boxes.map(({ type }) => [type !== "created", type !== "removed"]),
		);
	});

	it("says every name and note of the drawing in words", () => {
		for (const { before, after, words } of lanes) {
			for (const text of [before?.name, before?.note, after?.name, after?.note]) {
				expect(words).toContain(text ?? "");
			}
		}
	});
});

describe("readTimeline", () => {
	/** The lanes whose box held a note before the press: only Ada's, in every recording. */
	const noted = (trace: typeof index) =>
		readTimeline(trace).lanes.filter((lane) => lane.before?.note);

	it("shows the note's box beside another name, with the index", () => {
		expect(noted(index)).toMatchObject([
			{
				state: "Kept",
				renamed: true,
				words:
					"Kept, but the name beside it changed from Ada to Dina. The box still says “Owes me 5 €”.",
			},
		]);
	});

	it("shows the note leaving with its box, with a random number", () => {
		expect(noted(random)).toMatchObject([
			{ state: "Removed", words: "Removed. It was beside Ada, and “Owes me 5 €” went with it." },
		]);
		expect(readTimeline(random).lanes.some((lane) => lane.after?.note)).toBe(false);
	});

	it("shows the note's box staying beside Ada, with the row's id", () => {
		expect(noted(id)).toMatchObject([
			{
				state: "Kept",
				renamed: false,
				words: "Kept beside Ada. The box still says “Owes me 5 €”.",
			},
		]);
	});

	it("says when a box is empty", () => {
		const nothing = { name: "Bruno", note: "" };
		const { lanes } = readTimeline([
			{ type: "pressed", t: 0, data: { key: "random" } },
			{ type: "removed", t: 1, data: { before: nothing } },
			{ type: "kept", t: 1, data: { before: nothing, after: nothing } },
			{ type: "created", t: 1, data: { after: nothing } },
		]);

		expect(lanes.map((lane) => lane.words)).toEqual([
			"Removed. It was beside Bruno, and empty.",
			"Kept beside Bruno. The box is still empty.",
			"New, beside Bruno, and empty.",
		]);
	});
});

describe("duration", () => {
	it.each([
		// Some browsers round their clock to a whole millisecond.
		[0, "less than 1 ms"],
		[0.6, "0.6 ms"],
		[12.4, "12 ms"],
	])("writes %d as %s", (t, text) => {
		expect(duration(t)).toBe(text);
	});
});
