import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const t = (type: string) => referenceTrace.events.find((e) => e.type === type)?.t ?? Number.NaN;

describe("Trace contract on After the response", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("answers before either chore finishes, and runs the chores side by side", () => {
		expect(t("response-received")).toBeLessThan(t("visit-counted"));
		expect(t("visit-counted")).toBeLessThan(t("email-sent"));
		// Queued one after the other, the email would land 300 + 600 ms after the response.
		expect(t("email-sent") - t("response-received")).toBeLessThan(900);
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
