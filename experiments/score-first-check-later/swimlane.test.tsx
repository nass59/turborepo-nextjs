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

describe("page against the Server Action", () => {
	it.each(recordings)("draws each answer at its time in %s", (_, r) => {
		const svg = draw(r);
		// The drawn answer labels, not the aria-label or the playhead, which hold the same times.
		expect(svg).toMatch(new RegExp(`fill-muted-foreground"[^>]*>${ms(t(r, "goal-confirmed"))}</`));
		expect(svg).toMatch(new RegExp(`fill-muted-foreground"[^>]*>${ms(t(r, "rolled-back"))}</`));
	});

	it("marks the rolled-back call, not the confirmed one", () => {
		const svg = draw(referenceTrace);
		const call = (type: string) => String(event(referenceTrace, type)?.data.call);

		expect(svg).toMatch(new RegExp(`fill-destructive"[^>]*>${call("rolled-back")}<`));
		expect(svg).toMatch(new RegExp(`fill-foreground"[^>]*>${call("goal-confirmed")}<`));
	});
});
