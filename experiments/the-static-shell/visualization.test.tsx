import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import slowRun from "./fixtures/slow-run.json" with { type: "json" };
import Store from "./visualization.tsx";
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const draw = (input: unknown, n = -1) => {
	const trace = parseTrace(input, vocabulary);
	const last = resolveSteps(steps, trace, vocabulary).at(n);

	if (!last) {
		throw new Error("no Steps");
	}

	return renderToStaticMarkup(<Store step={last} trace={trace} vocabulary={vocabulary} />);
};

const needle = (svg: string) => Number(/rotate\(([\d.]+)deg\)/.exec(svg)?.[1]);
const turnTime = (svg: string) => Number(/transform (\d+)ms[^"]*rotate\(/.exec(svg)?.[1]);

// Read from the Reference Trace, never typed: a Retest re-records it with new timings.
const recordedHole = referenceTrace.events.find((e) => e.type === "hole-received");

describe("anatomy computer store", () => {
	it("turns the counter timer further, and slower, for a slower Run", () => {
		const reference = draw(referenceTrace);
		const slow = draw(slowRun);
		expect(reference).toContain(`waited ${Math.round(recordedHole?.t ?? Number.NaN)} ms`);
		expect(slow).toContain("waited 900 ms");
		expect(needle(slow)).toBeCloseTo(324);
		expect(needle(reference)).toBeLessThan(needle(slow) - 100);
		expect(turnTime(slow)).toBeGreaterThan(turnTime(reference));
	});

	it("brings a keyboard back only when the count says there is one", () => {
		const none = JSON.parse(
			JSON.stringify(slowRun).replace(/\d+ left in stock/, "0 left in stock"),
		);
		// The Demo's stock is random, 0 included: the fixture fixes it at 15.
		expect(draw(slowRun, 3)).toContain("Here&#x27;s one: 15 left in stock");
		expect(draw(none, 3)).toContain("Sorry, 0 left in stock");
	});

	it("shows the shell's time Behind the scene from its Step, and the hole's only from its own", () => {
		const shell = referenceTrace.events.find((e) => e.type === "shell-received");
		const hole = referenceTrace.events.find((e) => e.type === "hole-received");
		const at = (n: number) => draw(referenceTrace, n);
		expect(at(1)).toContain(
			`the static shell</dd><dd class="font-mono text-muted-foreground">${Math.round(shell?.t ?? 0)} ms`,
		);
		expect(at(1)).not.toContain(`the dynamic hole</dd><dd`);
		expect(at(3)).toContain(
			`the dynamic hole</dd><dd class="font-mono text-muted-foreground">${Math.round(hole?.t ?? 0)} ms`,
		);
	});
	it("shows the Experiment's title on the shop sign", () => {
		expect(draw(referenceTrace, 0)).toContain(`>${experiment.title.toUpperCase()}</text>`);
	});
});
