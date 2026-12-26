import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(input: unknown, n: number) {
	const trace = parseTrace(input, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(n);

	if (!step) {
		throw new Error("no Steps");
	}

	return { trace, step, vocabulary };
}

const draw = (input: unknown, n: number) =>
	renderToStaticMarkup(<Visualization {...at(input, n)} />);
// Read from each recording, never typed: a Retest re-records them with new names and timings.
// Safe: every recording holds each event type, as the Trace contract test checks.
const data = (input: Pick<typeof referenceTrace, "events">, type: string) =>
	input.events.find((e) => e.type === type)?.data as Record<string, unknown>;
const nameOf = (input: Pick<typeof referenceTrace, "events">) =>
	String(data(input, "chess-sent").name);
/** The names written on one club's last-drawn sheet, the one on top, in the drawing's order. */
const sheet = (svg: string, club: string) => {
	const sheets = svg.split('data-sheet="').filter((part) => part.startsWith(`${club}"`));
	const drawn = sheets.at(-1)?.split("<circle")[0] ?? "";

	return [...drawn.matchAll(/font-size="3.6"[^>]*>([^<]*)</g)].map((m) => m[1]);
};

describe("anatomy school noticeboard", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(referenceTrace, -1);

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("ms since the sign-up");
	});

	it.each([
		["the Reference Trace", referenceTrace],
		["the second recording", secondRun],
	])("leaves the name off the old chess sheet and puts it on the new one, on %s", (_, input) => {
		const name = nameOf(input);

		const stale = draw(input, stepAt("stale"));
		const refreshed = draw(input, stepAt("refreshed"));

		expect(sheet(stale, "chess")).toEqual(data(input, "stale-read").chess);
		expect(sheet(stale, "chess")).not.toContain(name);
		expect(stale).toContain(">OLD</text>");
		expect(sheet(refreshed, "chess")).toEqual(data(input, "refreshed").chess);
		expect(refreshed).not.toContain(">OLD</text>");
	});

	it("takes the old drama sheet down and puts the new one up, with the name, on its sign-up's Step", () => {
		const name = nameOf(referenceTrace);

		const before = draw(referenceTrace, stepAt("refreshed"));
		const signup = draw(referenceTrace, stepAt("drama-signup"));

		expect(sheet(before, "drama")).not.toContain(name);
		expect(signup).toContain("ryow-down");
		expect(sheet(signup, "drama")).toEqual(data(referenceTrace, "fresh-read").drama);
	});

	it("makes the secretary's trip to the register last as long as each copy took", () => {
		const { trip: background, copied } = story(at(referenceTrace, stepAt("stale")));
		const { trip: beforeAnswer, dramaMs } = story(at(referenceTrace, stepAt("drama-signup")));
		const { trip: none } = story(at(referenceTrace, stepAt("compare")));

		expect(background).toBe(Math.round(Math.max(900, copied * 3)));
		expect(beforeAnswer).toBe(Math.round(Math.max(900, dramaMs * 3)));
		expect(none).toBe(0);
	});

	it("shows each time Behind the scene only from the Step that explains it", () => {
		const stale = data(referenceTrace, "stale-read");
		const rowAt = (n: number, real: string) => {
			const { behind, stage } = story(at(referenceTrace, n));
			const row = behind.find((r) => r.real === real);

			return row && row.from <= stage ? row.value : undefined;
		};

		expect(rowAt(stepAt("chess-signup"), "a stale read")).toBeUndefined();
		expect(rowAt(stepAt("stale"), "a stale read")).toBe(`${Math.round(Number(stale.ms))} ms`);
		expect(rowAt(stepAt("refreshed"), "updateTag")).toBeUndefined();
	});

	it("hides the bubbles of other Steps from screen readers", () => {
		const html = draw(referenceTrace, stepAt("stale"));

		expect(html).toMatch(
			/<p aria-hidden="false"[^>]*><span[^>]*>Where&#x27;s my name\?<\/span><\/p>/,
		);
		expect(html).not.toMatch(/<p aria-hidden="false"[^>]*>Chess club, please!/);
	});

	it("shows the Experiment's name on the school banner", () => {
		expect(draw(referenceTrace, 0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});

	it("keeps each time out of the legend until its Step", () => {
		const copied = story(at(referenceTrace, stepAt("refreshed"))).copied;
		const legend = (n: number) => {
			const html = draw(referenceTrace, n);

			return html.slice(html.indexOf("<figcaption"));
		};

		expect(legend(stepAt("board"))).not.toContain(" ms");
		expect(legend(stepAt("stale"))).not.toContain(`${Math.round(copied)} ms`);
		expect(legend(stepAt("refreshed"))).toContain(`${Math.round(copied)} ms after your look`);
		expect(legend(stepAt("refreshed"))).not.toContain("drama answer");
	});
});
