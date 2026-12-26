import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import slowRun from "./fixtures/slow-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;
function at(input: unknown, n = -1) {
	const trace = parseTrace(input, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(n);

	if (!step) {
		throw new Error("no Steps");
	}

	return { trace, step, vocabulary };
}

const draw = (input: unknown, n = -1) => renderToStaticMarkup(<Visualization {...at(input, n)} />);

const needle = (svg: string) => Number(/rotate\(([\d.]+)deg\)/.exec(svg)?.[1]);
const turnTime = (svg: string) => Number(/transform (\d+)ms[^"]*rotate\(/.exec(svg)?.[1]);

// Read from the Reference Trace, never typed: a Retest re-records it with new timings.
const recordedHole = referenceTrace.events.find((e) => e.type === "hole-received");

describe("anatomy computer store", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(referenceTrace);
		expect(html).toContain('aria-pressed="true"');
		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).toContain("A computer store.");
		expect(html).not.toContain("one connection");
	});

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

		const rowAt = (n: number, real: string) => {
			const { behind, stage } = story(at(referenceTrace, n));
			const row = behind.find((r) => r.real === real);

			return row && row.from <= stage ? row.value : undefined;
		};

		expect(rowAt(1, "the static shell")).toBe(`${Math.round(shell?.t ?? 0)} ms`);
		expect(rowAt(1, "the dynamic hole")).toBeUndefined();
		expect(rowAt(3, "the dynamic hole")).toBe(`${Math.round(hole?.t ?? 0)} ms`);
	});

	it("hides the bubbles of other Steps from screen readers", () => {
		const html = draw(referenceTrace, stepAt("request"));

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>Do you still have this one in stock\?<\/p>/);
		expect(html).not.toMatch(/<p aria-hidden="false"[^>]*>(?!Do you still)/);
	});

	it("shows the Experiment's name on the shop sign", () => {
		expect(draw(referenceTrace, 0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});

	it("doesn't name the product before the shell has arrived", () => {
		const { name } = story(at(referenceTrace, -1));

		const first = draw(referenceTrace, 0);
		const bubbles = first.slice(first.indexOf("</svg>"));

		expect(bubbles).not.toContain(name);
	});
});
