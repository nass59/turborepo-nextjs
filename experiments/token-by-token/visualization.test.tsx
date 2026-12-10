import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { story } from "./story.ts";
import Campfire from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(recording: unknown, n: number) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary)[n];

	if (!step) {
		throw new Error(`no Step ${n}`);
	}

	return { trace, step, vocabulary };
}

const draw = (n: number) => renderToStaticMarkup(<Campfire {...at(referenceTrace, n)} />);
const firstChunk = referenceTrace.events.find((e) => e.type === "chunk");

describe("campfire", () => {
	it("hears nothing before the first chunk arrives", () => {
		expect(story(at(referenceTrace, 0)).heard.filter((h) => h.shown)).toEqual([]);
	});

	it("says the first chunk, and shows the pause as the time to first token", () => {
		const html = draw(1);

		expect(html).toContain(`“${String(firstChunk?.data.text).trim()}…”`);
		expect(html).toMatch(
			new RegExp(`time to first token</dd><dd[^>]*>${Math.round(firstChunk?.t ?? 0)} ms`),
		);
	});

	it("highlights the current Step's part of the scene and dims what comes later", () => {
		const { behind, stage } = story(at(referenceTrace, 1));

		expect(behind.filter((row) => row.from === stage).map((row) => row.scene)).toEqual([
			"The pause",
		]);
		expect(draw(1)).toMatch(/opacity:0\.35[^>]*><dt[^>]*>The tally/);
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
	it("shows the Experiment's title on the campsite's entrance sign", () => {
		expect(draw(0)).toContain(`>${experiment.title.toUpperCase()}</text>`);
	});
	it("has the ranger grab the book named after the model from the tent", () => {
		expect(draw(0)).toContain("“openai/gpt-4.1-nano”.");
	});
});
