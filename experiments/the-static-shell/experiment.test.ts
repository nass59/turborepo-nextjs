import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;

describe("Trace contract on The static shell", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("rejects a Trace that breaks the schema", () => {
		const reversed = { events: [...referenceTrace.events].reverse() };
		expect(() => parseTrace(reversed, vocabulary)).toThrow(/ordered/);
		expect(() => parseTrace({ events: [] }, vocabulary)).toThrow();
		const stranger = { events: [{ type: "page-crashed", t: 0, data: {} }] };
		expect(() => parseTrace(stranger, vocabulary)).toThrow(/not in the vocabulary/);
	});

	it("anchors every Step and reads its So far values from the Reference Trace", () => {
		const resolved = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const shell = referenceTrace.events.find((e) => e.type === "shell-received");
		expect(resolved.map((s) => s.anchor)).toEqual(steps.map((s) => s.anchor));
		expect(resolved[1]?.values.at(-1)).toEqual({
			type: "shell-received",
			label: "Shell received",
			t: shell?.t,
		});
	});

	it("fails loudly when a Step anchor is missing from the Trace", () => {
		const withoutHole = {
			events: referenceTrace.events.filter((e) => e.type !== "hole-received"),
		};
		expect(() => resolveSteps(steps, parseTrace(withoutHole, vocabulary), vocabulary)).toThrow(
			/Step 4 "The hole streams in": anchor "hole-received"/,
		);
	});

	it("resolves the same Steps against a second Run with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);
		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
