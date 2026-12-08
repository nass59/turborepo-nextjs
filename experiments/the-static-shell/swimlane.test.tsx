import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import slowRun from "./fixtures/slow-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import Swimlane from "./swimlane.tsx";

const { steps, vocabulary } = experiment;
const draw = (input: unknown) => {
	const trace = parseTrace(input, vocabulary);
	const last = resolveSteps(steps, trace, vocabulary).at(-1);
	if (!last) throw new Error("no Steps");
	return renderToStaticMarkup(<Swimlane step={last} trace={trace} vocabulary={vocabulary} />);
};

describe("2D swimlane", () => {
	it("draws a slower Run's hole later, with its own timing", () => {
		const reference = draw(referenceTrace);
		const slow = draw(slowRun);
		expect(reference).toContain("616 ms");
		expect(slow).toContain("900 ms");
		expect(slow).not.toContain("616 ms");
		// The hole packet sits further right on the same axis.
		const holeX = (svg: string) =>
			Number(/translate\(([\d.]+)px, 56px\)[^>]*>(?:(?!<\/g>).)*stock/.exec(svg)?.[1]);
		expect(holeX(slow)).toBeGreaterThan(holeX(reference) + 50);
	});

	it("draws exactly one connection", () => {
		expect(draw(referenceTrace).match(/one connection/g)).toHaveLength(1);
	});
});
