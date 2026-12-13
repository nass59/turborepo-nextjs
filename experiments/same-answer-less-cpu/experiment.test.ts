import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const events = referenceTrace.events;
const event = (type: string) => events.find((e) => e.type === type);

describe("Trace contract on Same answer, less CPU", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("records both answers before either batch, and the same report from both routes", () => {
		const firstAt = (type: string) => events.findIndex((e) => e.type === type);

		expect(firstAt("same-answer")).toBeLessThan(firstAt("ts-batch-finished"));
		expect(firstAt("ts-batch-finished")).toBeLessThan(firstAt("go-batch-finished"));
		expect(event("go-answered")?.data.top).toEqual(event("ts-answered")?.data.top);
	});

	it("serves route.go from the Go executable that next build compiled", () => {
		expect(event("go-answered")?.data.process).toBe(event("go-compiled")?.data.name);
	});

	it("spends Go CPU mostly on route.go requests", () => {
		const idle = Number(event("ts-batch-finished")?.data.goCpuMs);
		const busy = Number(event("go-batch-finished")?.data.goCpuMs);

		// An idle Go process may still log a clock tick or two during the route.ts batch.
		expect(busy).toBeGreaterThan(0);
		expect(idle).toBeLessThan(busy / 10);
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);

		expect(resolved.map((s) => events[s.at]?.type)).toEqual(steps.map((s) => s.anchor));
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
