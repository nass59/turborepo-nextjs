import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import View from "./swimlane.tsx";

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

describe("streaming swimlane", () => {
	it.each(recordings)("times the first chunk and the last from %s", (_, r) => {
		const svg = draw(r);
		// The drawn labels, not the aria-label, which holds the same times.
		expect(svg).toContain(`>${ms(t(r, "first-chunk"))}</text>`);
		expect(svg).toContain(`chunks · ${ms(t(r, "text-end"))}</text>`);
	});

	it("shows nothing streamed before the first chunk, then the whole answer", () => {
		const first = String(event(referenceTrace, "first-chunk")?.data.text);

		expect(draw(referenceTrace, 0)).toContain(`<span class="opacity-0">${first}</span>`);
		expect(draw(referenceTrace)).toContain(`<span class="">${first}</span>`);
	});

	it("reports usage only on the last Step", () => {
		const usage = /class="[^"]*(opacity-\d+)"[^>]*><text[^>]*>usage:/;

		expect(usage.exec(draw(referenceTrace, 0))?.[1]).toBe("opacity-0");
		expect(usage.exec(draw(referenceTrace))?.[1]).toBe("opacity-100");
	});
});
