import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary, runStart } = experiment;
const events = referenceTrace.events;

describe("Trace contract on The 0.2 s build", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("records a cold run, a local cache hit and a remote cache hit, in that order", () => {
		const firstAt = (type: string) => events.findIndex((e) => e.type === type);

		const hashes = (type: string) => events.filter((e) => e.type === type).map((e) => e.data.hash);

		expect(firstAt("cache-miss")).toBeLessThan(firstAt("cache-hit-local"));
		expect(firstAt("cache-hit-local")).toBeLessThan(firstAt("cache-hit-remote"));
		// The same inputs give the same hashes, on the laptop and on the CI runner.
		expect(hashes("cache-hit-local")).toEqual(hashes("cache-miss"));
		expect(hashes("cache-hit-remote")).toEqual(hashes("cache-miss"));
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(
			steps,
			parseTrace(referenceTrace, vocabulary),
			vocabulary,
			runStart,
		);

		expect(resolved.map((s) => events[s.at]?.type)).toEqual(steps.map((s) => s.anchor));
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary, runStart);

		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary, runStart);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});

	it("times FULL TURBO in So far from its own run's start, not the recording's", () => {
		const turbo = events.find((e) => e.type === "full-turbo");

		const resolved = resolveSteps(
			steps,
			parseTrace(referenceTrace, vocabulary),
			vocabulary,
			runStart,
		);
		const value = resolved.at(-2)?.values.find((v) => v.type === "full-turbo");

		expect(value?.t).toBe(turbo?.data.ms);
	});
});
