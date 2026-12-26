import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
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

const draw = (n: number) => renderToStaticMarkup(<Visualization {...at(referenceTrace, n)} />);
// Read from the Reference Trace, never typed: a Retest re-records it with new timings.
const t = (type: string) => referenceTrace.events.find((e) => e.type === type)?.t ?? Number.NaN;

describe("anatomy check-in desk", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(-1);
		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("the visitor has the answer");
	});

	it("hands over the boarding pass with the response, before the counter clicks", () => {
		const response = story(at(referenceTrace, stepAt("response")));

		expect(response.answered).toBe(true);
		expect(response.counted).toBe(false);
		expect(response.ride).toBe(0);
		expect(draw(stepAt("response"))).toContain("Confirmed!");
	});

	it("puts the bag on the belt as far along as the email chore has got", () => {
		const visit = story(at(referenceTrace, stepAt("visit")));
		const email = story(at(referenceTrace, stepAt("email")));
		const share =
			(t("visit-counted") - t("response-received")) / (t("email-sent") - t("response-received"));

		expect(visit.counted).toBe(true);
		expect(visit.ride).toBeCloseTo(share);
		expect(email.ride).toBe(1);
		expect(email.loaded).toBe(true);
	});

	it("says the visitor waited only for the response, whatever the Step", () => {
		expect(draw(stepAt("email"))).toContain(
			`visitor waited ${Math.round(t("response-received"))} ms`,
		);
	});

	it("reads what has happened by position, even when two chores share a timestamp", () => {
		const tie = structuredClone(referenceTrace);
		const email = tie.events.find((e) => e.type === "email-sent");
		const visit = tie.events.find((e) => e.type === "visit-counted");

		if (!email || !visit) {
			throw new Error("the Reference Trace has no chores");
		}

		email.t = visit.t;

		expect(story(at(tie, stepAt("visit"))).loaded).toBe(false);
		expect(story(at(tie, stepAt("email"))).loaded).toBe(true);
	});

	it("hides the speech bubbles of other Steps from screen readers", () => {
		const html = draw(stepAt("order"));

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>One bag to check, please\.<\/p>/);
		expect(html).toMatch(/<p aria-hidden="true"[^>]*><b[^>]*>Bag on board/);
	});

	it("shows the Experiment's name on the terminal sign", () => {
		expect(draw(0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});
});
