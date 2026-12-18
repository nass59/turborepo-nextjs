import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(n: number) {
	const trace = parseTrace(referenceTrace, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(n);

	if (!step) {
		throw new Error("no Steps");
	}

	return { trace, step, vocabulary };
}

const draw = (n: number) => renderToStaticMarkup(<Visualization {...at(n)} />);

describe("anatomy football pitch", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(-1);

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("useOptimistic");
	});

	it("puts the goal up as a guess before the referee calls it", () => {
		expect(story(at(stepAt("shot")))).toMatchObject({ score: "0", inNet: true });
		expect(story(at(stepAt("shown")))).toMatchObject({ score: "1", guess: true });
		expect(story(at(stepAt("confirmed")))).toMatchObject({ score: "1", guess: false });
		expect(draw(stepAt("shown"))).toContain('class="score-guess"');
	});

	it("takes the offside goal back to the official score", () => {
		expect(story(at(stepAt("offside")))).toMatchObject({ score: "2", guess: true, inNet: true });
		expect(story(at(stepAt("rolled-back")))).toMatchObject({
			score: "1",
			guess: false,
			inNet: false,
		});
		expect(draw(stepAt("rolled-back"))).toContain("Offside: no goal");
	});

	it("keeps the official score apart from the board's guess", () => {
		const offside = story(at(stepAt("offside")));

		expect(offside.behind.find((row) => row.real === "the real state")?.value).toBe("1");
	});

	it("hides the speech bubbles of other Steps from screen readers", () => {
		const html = draw(stepAt("shot"));

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>Here goes!<\/p>/);
		expect(html).toMatch(/<p aria-hidden="true"[^>]*>Another one!<\/p>/);
	});

	it("reads the board's score in the readout", () => {
		expect(draw(stepAt("rolled-back"))).toContain("board says 1");
	});
});
