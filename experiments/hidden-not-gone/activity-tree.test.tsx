import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import View from "./activity-tree.tsx";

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

describe("Activity tree", () => {
	it.each(recordings)("keeps the note while the page is hidden in %s", (_, r) => {
		const hidden = event(r, "hidden");
		// The third Step anchors on the hidden event.
		const html = draw(r, 2);

		expect(html).toContain("mode=&quot;<b>hidden</b>");
		expect(html).toContain(String(hidden?.data.note));
		expect(html).toContain("cleaned up: paused");
	});

	it("goes back to visible with the timer running, and logs every event so far", () => {
		const html = draw(referenceTrace);

		expect(html).toContain("mode=&quot;<b>visible</b>");
		expect(html).toContain("running");
		expect((html.match(/<li /g) ?? []).length).toBe(referenceTrace.events.length);
		expect(html).toContain(ms(t(referenceTrace, "ticked")));
	});
});
