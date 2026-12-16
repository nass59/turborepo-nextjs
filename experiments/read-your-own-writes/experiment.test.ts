import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import { stepAt } from "./story.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;

describe("Trace contract on Read your own writes", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("anchors every Step and reads its So far values from the Reference Trace", () => {
		const stale = referenceTrace.events.find((e) => e.type === "stale-read");

		const resolved = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);

		expect(resolved.map((s) => s.anchor)).toEqual(steps.map((s) => s.anchor));
		expect(resolved[stepAt("stale")]?.values.at(-1)).toEqual({
			type: "stale-read",
			label: "Old chess sheet read",
			t: stale?.t,
		});
	});

	it("resolves the same Steps against a second Run with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);

		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});

	it.each([
		["the Reference Trace", referenceTrace],
		["the second recording", secondRun],
	])("records the behaviour the Steps tell on %s", (_, input) => {
		const { events } = parseTrace(input, vocabulary);
		const event = (type: string) => events.find((e) => e.type === type)?.data ?? {};
		const name = event("chess-sent").name;

		expect(event("stale-read").chess).not.toContain(name);
		expect(event("refreshed").chess).toContain(name);
		expect(event("chess-answered").rendered).toBe(false);
		expect(event("drama-answered").rendered).toBe(true);
		expect(event("fresh-read").drama).toContain(name);
		expect(Number(event("drama-answered").ms)).toBeGreaterThan(Number(event("chess-answered").ms));
	});
});
