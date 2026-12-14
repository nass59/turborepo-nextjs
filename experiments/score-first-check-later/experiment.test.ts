import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const event = (type: string) => referenceTrace.events.find((e) => e.type === type);
const t = (type: string) => event(type)?.t ?? Number.NaN;

describe("Trace contract on Score first, check later", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("shows each goal long before the server answers", () => {
		// The Server Action waits 600 ms; the guess must not wait for it.
		expect(t("goal-shown")).toBeLessThan(100);
		expect(t("offside-shown") - t("offside-shot")).toBeLessThan(100);
		expect(t("goal-confirmed") - t("goal-shown")).toBeGreaterThan(500);
	});

	it("keeps a confirmed goal and takes an offside one back", () => {
		expect(event("goal-shown")?.data).toMatchObject({ score: "1", pending: true });
		expect(event("goal-confirmed")?.data).toMatchObject({ score: "1", pending: false });
		expect(event("offside-shown")?.data).toMatchObject({ score: "2", pending: true });
		expect(event("rolled-back")?.data).toMatchObject({
			score: "1",
			pending: false,
			call: "Offside: no goal",
		});
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);

		expect(resolved.map((s) => referenceTrace.events[s.at]?.type)).toEqual(
			steps.map((s) => s.anchor),
		);
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
