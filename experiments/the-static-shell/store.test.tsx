import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import slowRun from "./fixtures/slow-run.json" with { type: "json" };
import Store from "./store.tsx";
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const draw = (input: unknown) => {
	const trace = parseTrace(input, vocabulary);
	const last = resolveSteps(steps, trace, vocabulary).at(-1);
	if (!last) throw new Error("no Steps");
	return renderToStaticMarkup(<Store step={last} trace={trace} vocabulary={vocabulary} />);
};
const needle = (svg: string) => Number(/rotate\(([\d.]+)deg\)/.exec(svg)?.[1]);
const turnTime = (svg: string) => Number(/transform (\d+)ms[^"]*rotate\(/.exec(svg)?.[1]);

describe("anatomy computer store", () => {
	it("turns the counter timer further, and slower, for a slower Run", () => {
		const reference = draw(referenceTrace);
		const slow = draw(slowRun);
		expect(reference).toContain("waited 610 ms");
		expect(slow).toContain("waited 900 ms");
		expect(needle(slow)).toBeCloseTo(324);
		expect(needle(reference)).toBeLessThan(needle(slow) - 100);
		expect(turnTime(slow)).toBeGreaterThan(turnTime(reference));
	});
});
