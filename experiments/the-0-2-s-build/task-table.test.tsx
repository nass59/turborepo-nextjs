import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import View from "./task-table.tsx";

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
const recordings: [string, Recording][] = [
	["the Reference Trace", referenceTrace],
	["the second recording", secondRun],
];

describe("task table", () => {
	it.each(recordings)("shows every run's total from %s", (_, r) => {
		const html = draw(r);

		for (const e of r.events.filter((e) => e.type === "run-finished" || e.type === "full-turbo")) {
			expect(html).toContain(ms(Number(e.data.ms)));
		}
	});

	it("adds a column per run as the Steps go on", () => {
		const columns = (html: string) => (html.match(/scope="col"/g) ?? []).length - 1;

		expect(columns(draw(referenceTrace, 1))).toBe(1);
		expect(columns(draw(referenceTrace))).toBe(4);
	});

	it("shows the changed task's new hash, and the skipped task as not run", () => {
		const html = draw(referenceTrace);
		const changed = referenceTrace.events.filter((e) => e.type === "cache-miss").at(-1);

		expect(html).toContain(String(changed?.data.hash).slice(0, 6));
		expect(html).toContain("skipped");
	});
});
