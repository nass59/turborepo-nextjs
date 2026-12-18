import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(id: string, recording: unknown = referenceTrace) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(stepAt(id));

	if (!step) {
		throw new Error(`no Step "${id}"`);
	}

	return { trace, step, vocabulary };
}

const draw = (id: string) => renderToStaticMarkup(<Visualization {...at(id)} />);
const hidden = referenceTrace.events.find((e) => e.type === "hidden")?.data;

describe("anatomy theatre", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(experiment.steps.at(-1)?.id ?? "");

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("useEffect timer");
	});

	it("chalks the note on the backdrop only once it's typed", () => {
		expect(story(at("shown")).note).toBe("");
		expect(story(at("typed")).note).toBe(hidden?.note);
		expect(draw("typed")).toContain(String(hidden?.note));
	});

	it("flies the notes backdrop up with the note still on it", () => {
		for (const id of ["hidden", "lights-out"]) {
			expect(story(at(id))).toMatchObject({
				away: true,
				note: hidden?.note,
				seconds: hidden?.seconds,
			});
		}

		expect(story(at("restored")).away).toBe(false);
	});

	it("puts out the spotlight while the backdrop is up", () => {
		expect(draw("typed")).toMatch(/class="beam[^"]*"[^>]*style="opacity:1"/);
		expect(draw("lights-out")).toMatch(/class="beam[^"]*"[^>]*style="opacity:0"/);
	});

	it("shows the clock going on from where it stopped, on both recordings", () => {
		for (const recording of [referenceTrace, secondRun]) {
			const stopped = story(at("lights-out", recording)).seconds;

			expect(story(at("restored", recording)).seconds).toBe(stopped);
			expect(story(at("ticked", recording)).seconds).toBe(stopped + 1);
		}
	});

	it("hides the speech bubbles of other Steps from screen readers", () => {
		const html = draw("shown");

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>Notes, in! Spotlight on.<\/p>/);
		expect(html).toMatch(/<p aria-hidden="true"[^>]*>Notes, back in!<\/p>/);
	});

	it("keeps the round trip's times out of the legend until the notes come back", () => {
		const restoredAt = `${Math.round(Number(referenceTrace.events.find((e) => e.type === "restored")?.t))} ms`;

		for (const id of ["shown", "typed", "hidden", "lights-out"]) {
			expect(draw(id)).not.toContain(restoredAt);
		}

		expect(draw("restored")).toContain(restoredAt);
	});

	it("reads the clock in the readout", () => {
		expect(draw("ticked")).toContain(`clock ${Number(hidden?.seconds) + 1} s`);
	});
});
