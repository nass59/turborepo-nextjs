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

describe("two sign-ups on one clock", () => {
	it.each(recordings)("times each answer from its own sign-up in %s", (_, r) => {
		const svg = draw(r);

		expect(svg).toContain(`answered · ${ms(t(r, "chess-answered") - t(r, "chess-sent"))}`);
		expect(svg).toContain(`answered · ${ms(t(r, "drama-answered") - t(r, "drama-sent"))}`);
		expect(svg).toContain(`new copy · ${ms(t(r, "refreshed") - t(r, "chess-sent"))}`);
	});

	it("shows the drama lane only from its sign-up", () => {
		// The class of the group that holds the drama lane's note.
		const drama = (svg: string) => {
			const note = svg.indexOf("copies a fresh list");

			return /class="([^"]*)"/.exec(svg.slice(svg.lastIndexOf("<g ", note)))?.[1];
		};

		expect(drama(draw(referenceTrace, 3))).toContain("opacity-0");
		expect(drama(draw(referenceTrace))).toContain("opacity-100");
	});
});
