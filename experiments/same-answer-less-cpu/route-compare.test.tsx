import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import View from "./route-compare.tsx";

const { steps, vocabulary } = experiment;

function draw(input: unknown, n = -1) {
	const trace = parseTrace(input, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(n);

	if (!step) {
		throw new Error("no Steps");
	}

	return renderToStaticMarkup(<View step={step} trace={trace} vocabulary={vocabulary} />);
}

type Recording = { events: { type: string; t: number; data: Record<string, unknown> }[] };
// Read from the recordings, never typed: a Retest re-records the Reference Trace with new timings.
const event = (r: Recording, type: string) => r.events.find((e) => e.type === type);
const t = (r: Recording, type: string) => event(r, type)?.t ?? Number.NaN;
const recordings: [string, Recording][] = [
	["the Reference Trace", referenceTrace],
	["the second recording", secondRun],
];

describe("route comparison", () => {
	it.each(recordings)("shows each route's answer time and CPU from %s", (_, r) => {
		const html = draw(r);

		expect(html).toContain(`answered in ${ms(Number(event(r, "ts-answered")?.data.ms))}`);
		expect(html).toContain(`answered in ${ms(Number(event(r, "go-answered")?.data.ms))}`);
		expect(html).toContain(`${event(r, "cpu-compared")?.data.saved}% less CPU`);
	});

	it("fades the CPU bars until their batch has run", () => {
		const html = draw(referenceTrace, 2);

		expect(html).toMatch(/opacity-25"><p[^>]*>CPU on/);
		expect(t(referenceTrace, "ts-batch-finished")).toBeGreaterThan(
			t(referenceTrace, "ts-answered"),
		);
	});
});
