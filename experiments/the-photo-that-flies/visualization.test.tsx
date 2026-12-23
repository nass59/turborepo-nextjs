import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms, stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;
const recordings = [
	{ name: "the Reference Trace", recording: referenceTrace },
	{ name: "the second recording", recording: secondRun },
];

function at(id: string, recording: unknown = referenceTrace) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(stepAt(id));

	if (!step) {
		throw new Error(`no Step "${id}"`);
	}

	return { trace, step, vocabulary };
}

const draw = (id: string, recording?: unknown) =>
	renderToStaticMarkup(<Visualization {...at(id, recording)} />);

/** The opacity of every in-between frame drawn at one Step. */
const inBetweens = (id: string) =>
	[...draw(id).matchAll(/<g[^>]*data-in-between[^>]*style="[^"]*opacity:([\d.]+)/g)].map((m) =>
		Number(m[1]),
	);

/** The time between two events of one recording, as the scene writes it. */
function between(recording: typeof referenceTrace, from: string, to: string) {
	const t = (type: string) => Number(recording.events.find((e) => e.type === type)?.t);

	return ms(t(to) - t(from));
}

describe("cartoon studio", () => {
	it("shows the small and the large drawing with the same label from the first Step", () => {
		const labels = draw("shown").match(/>photo-1<\/text>/g);

		expect(story(at("shown")).drawings).toEqual({ small: "board", large: "easel" });
		expect(labels).toHaveLength(2);
	});

	it("draws the photo in the Demo's own shapes and colours", () => {
		const file = readFileSync(join(import.meta.dirname, "demo/public/photo.svg"), "utf8");
		const parts = [...file.matchAll(/ (?:fill|d)="([^"]+)"/g)].map((m) => m[1]);
		const html = draw("shown");

		expect(parts).toHaveLength(4);

		for (const part of parts) {
			expect(html).toContain(`"${part}"`);
		}
	});

	it("copies the first drawing once the old view is captured", () => {
		expect(story(at("shown")).copied).toBe(false);
		expect(story(at("captured")).copied).toBe(true);
		expect(story(at("finished")).copied).toBe(false);
	});

	it("pins the large drawing up when the new page is rendered, with the small one still in view", () => {
		expect(story(at("rendered"))).toMatchObject({
			drawings: { small: "board", large: "board" },
			photo: 0,
		});
	});

	it("draws in-between frames only while the photo flies", () => {
		for (const id of ["shown", "captured", "rendered", "finished", "back"]) {
			expect(inBetweens(id).every((opacity) => opacity === 0)).toBe(true);
		}

		expect(inBetweens("started").length).toBeGreaterThan(0);
		expect(inBetweens("started").every((opacity) => opacity > 0)).toBe(true);
	});

	it.each(recordings)(
		"times each stage from the capture and the flight: $name",
		({ recording }) => {
			expect(draw("rendered", recording)).toContain(between(recording, "captured", "rendered"));
			expect(draw("started", recording)).toContain(between(recording, "captured", "started"));
			expect(draw("finished", recording)).toContain(between(recording, "started", "finished"));
		},
	);

	it.each(recordings)(
		"keeps the flight time back until the photo flies: $name",
		({ recording }) => {
			const flight = between(recording, "started", "finished");

			for (const id of ["shown", "captured", "rendered"]) {
				expect(draw(id, recording)).not.toContain(flight);
			}
		},
	);

	it("never shows when the click or Back came, which only times the recorder's wait", () => {
		const waits = ["captured", "back"].map((type) =>
			ms(Number(referenceTrace.events.find((e) => e.type === type)?.t)),
		);
		const html = steps.map((s) => draw(s.id)).join("");

		for (const wait of waits) {
			expect(html).not.toContain(wait);
		}
	});

	it("goes back at once: the small photo in place, with no flight", () => {
		const { photo, flying, drawings, moves } = story(at("back"));

		expect({ photo, flying, drawings, moves }).toEqual({
			photo: 0,
			flying: false,
			drawings: { small: "board", large: "easel" },
			moves: false,
		});
	});

	it("doesn't give the Prediction away before Back is pressed", () => {
		for (const id of ["shown", "captured", "rendered", "started", "finished"]) {
			expect(story(at(id)).words.inBetweens).not.toContain("Back");
		}
	});

	it("hides the speech bubbles of other Steps from screen readers", () => {
		const html = draw("shown");

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>Same label, same photo.<\/p>/);
		expect(html).toMatch(/<p aria-hidden="true"[^>]*>Hold that pose!<\/p>/);
	});

	it("tells screen readers what is on the board, with the photo's alt text", () => {
		expect(draw("shown")).toMatch(/<svg aria-label="[^"]*A hill at sunset/);
	});
});
