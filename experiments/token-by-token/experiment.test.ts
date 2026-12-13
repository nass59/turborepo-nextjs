import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const events = referenceTrace.events;
const chunks = events.filter((e) => e.type === "first-chunk" || e.type === "chunk");

describe("Trace contract on Token by token", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("records the prompt, then the chunks, then the end of the text and the usage", () => {
		const types = events.map((e) => e.type);

		expect(types[0]).toBe("prompt-sent");
		expect(types.slice(-2)).toEqual(["text-end", "finish"]);
		expect(events.at(-2)?.data).toEqual({ chunks: chunks.length });
	});

	it("counts more tokens than chunks on a Run whose later chunks carry several tokens", () => {
		const secondChunks = secondRun.events.filter(
			(e) => e.type === "first-chunk" || e.type === "chunk",
		);

		const outputTokens = Number(secondRun.events.at(-1)?.data.outputTokens);

		expect(outputTokens).toBeGreaterThan(secondChunks.length);
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);

		expect(resolved.map((s) => events[s.at]?.type)).toEqual(steps.map((s) => s.anchor));
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.anchor)).toEqual(first.map((s) => s.anchor));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
