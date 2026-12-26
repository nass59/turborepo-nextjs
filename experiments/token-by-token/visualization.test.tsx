import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { MODEL } from "./demo.ts";
import { story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(recording: unknown, n: number) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary)[n];

	if (!step) {
		throw new Error(`no Step ${n}`);
	}

	return { trace, step, vocabulary };
}

const draw = (n: number) => renderToStaticMarkup(<Visualization {...at(referenceTrace, n)} />);
const firstChunk = referenceTrace.events.find((e) => e.type === "first-chunk");

describe("campfire", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(experiment.steps.length - 1);

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("waiting for the first token");
	});

	it("hears nothing before the first chunk arrives", () => {
		expect(story(at(referenceTrace, 0)).heard.filter((h) => h.shown)).toEqual([]);
	});

	it("says the first chunk, and shows the pause as the time to first token", () => {
		const html = draw(1);

		const { behind } = story(at(referenceTrace, 1));

		expect(html).toContain(`“${String(firstChunk?.data.text).trim()}…”`);
		expect(behind.find((row) => row.real === "time to first token")?.value).toBe(
			`${Math.round(firstChunk?.t ?? 0)} ms`,
		);
	});

	it("brings in the pause on its own Step, and the tally only later", () => {
		const { behind, stage } = story(at(referenceTrace, 1));

		const now = behind.filter((row) => row.from === stage).map((row) => row.scene);
		const later = behind.filter((row) => row.from > stage).map((row) => row.scene);

		expect(now).toEqual(["The pause"]);
		expect(later).toContain("The tally");
	});

	it("shows the pause in the scene until the first chunk, then lets the story flow", () => {
		const waiting = [0, 1, 2].map((n) => story(at(referenceTrace, n)).waiting);

		expect(waiting).toEqual([true, true, false]);
	});

	it("plays every chunk back in recorded order, starting with no delay", () => {
		const { heard } = story(at(referenceTrace, 2));

		expect(heard.every((h) => h.shown)).toBe(true);
		expect(heard[0]?.delay).toBe(0);
		expect(heard.map((h) => h.delay)).toEqual(heard.map((h) => h.delay).sort((a, b) => a - b));
	});

	it("tallies the tokens the model reported", () => {
		const finish = referenceTrace.events.at(-1)?.data;
		const html = draw(4);

		expect(html).toContain(`${finish?.inputTokens} in · ${finish?.outputTokens} out`);
	});

	it("tells a different Run with its own chunks", () => {
		const reference = story(at(referenceTrace, 3));
		const second = story(at(secondRun, 3));

		expect(second.heard.map((h) => h.text)).not.toEqual(reference.heard.map((h) => h.text));
		expect(second.lastT).not.toBe(reference.lastT);
	});

	it("stops every looping animation under reduced motion", () => {
		const html = draw(0);
		const looping = [...html.matchAll(/<\w+([^>]*animation:[^>]*)>/g)];

		expect(looping.length).toBeGreaterThan(0);

		for (const [, attributes] of looping) {
			// Important, or the inline `animation` wins over the class.
			expect(attributes).toContain("motion-reduce:animate-none!");
		}
	});

	it("shows the Experiment's name on the campsite's entrance sign", () => {
		expect(draw(0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});

	it("has the ranger grab the book named after the model from the tent", () => {
		expect(draw(0)).toContain(`“${MODEL}”.`);
	});

	it("has the listener ask for the prompt's subject", () => {
		expect(draw(0)).toContain(`Tell us a story about ${story(at(referenceTrace, 0)).subject}!`);
	});
});
