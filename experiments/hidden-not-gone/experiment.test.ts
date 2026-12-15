import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const event = (type: string) => referenceTrace.events.find((e) => e.type === type);

describe("Trace contract on Hidden, not gone", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("keeps the notes page in the document, hidden, while the cast list is on screen", () => {
		const typed = event("typed")?.data;

		expect(event("hidden")?.data).toMatchObject({
			path: "/cast",
			note: typed?.note,
			display: "none",
		});
	});

	it("brings the note back and goes on counting from where the timer stopped", () => {
		const hidden = event("hidden")?.data;

		expect(event("restored")?.data).toMatchObject({ path: "/", note: hidden?.note });
		expect(event("restored")?.data.seconds).toBe(hidden?.seconds);
		expect(event("ticked")?.data.seconds).toBe(Number(hidden?.seconds) + 1);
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
