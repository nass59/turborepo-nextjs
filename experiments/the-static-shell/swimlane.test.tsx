import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import slowRun from "./fixtures/slow-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import Swimlane from "./swimlane.tsx";

const { steps, vocabulary } = experiment;

function draw(input: unknown) {
	const trace = parseTrace(input, vocabulary);
	const last = resolveSteps(steps, trace, vocabulary).at(-1);

	if (!last) {
		throw new Error("no Steps");
	}

	return renderToStaticMarkup(<Swimlane step={last} trace={trace} vocabulary={vocabulary} />);
}

// Read from the Traces, never typed: a Retest re-records the Reference Trace with new timings.
const holeAt = (input: { events: { type: string; t: number }[] }) =>
	ms(input.events.find((e) => e.type === "hole-received")?.t ?? 0);

describe("2D swimlane", () => {
	it("draws a slower Run's hole later, with its own timing", () => {
		const reference = draw(referenceTrace);
		const slow = draw(slowRun);
		expect(reference).toContain(holeAt(referenceTrace));
		expect(slow).toContain(holeAt(slowRun));
		// The hole packet sits further right on the same axis.
		const holeX = (svg: string) =>
			Number(/translate\(([\d.]+)px, 56px\)[^>]*>(?:(?!<\/g>).)*stock/.exec(svg)?.[1]);
		expect(holeX(slow)).toBeGreaterThan(holeX(reference) + 50);
	});

	it("draws exactly one connection", () => {
		expect(draw(referenceTrace).match(/one connection/g)).toHaveLength(1);
	});
});
