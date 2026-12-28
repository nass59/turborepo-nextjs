import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment";
import idTrace from "./fixtures/id.json" with { type: "json" };
import randomTrace from "./fixtures/random.json" with { type: "json" };
import { quoteOf } from "./quote-of";
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { boxEvents } from "./try-it/events";

describe("quoteOf", () => {
	it.each([
		["the index", referenceTrace, "key={index}"],
		["the row's id", idTrace, "key={row.id}"],
		["a random number", randomTrace, "key={Math.random()}"],
	])("gives every box the line that sets its key, with %s", (_, { events }, attribute) => {
		const trace = boxEvents(events);
		const [press, ...boxes] = trace;
		const { key } = press.data;

		const lines = boxes.map((event) => quoteOf(event, key, experiment.quotes));

		expect(quoteOf(press, key, experiment.quotes)).toContain("[row, ...rows]");
		expect(lines).not.toEqual([]);
		expect(lines.every((line) => line?.includes(attribute))).toBe(true);
	});

	it("gives nothing when the Experiment has no quotes", () => {
		const [press] = boxEvents(referenceTrace.events);

		expect(quoteOf(press, "index")).toBeUndefined();
	});
});
