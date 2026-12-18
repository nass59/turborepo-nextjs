import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { ms } from "./story.ts";
import Swimlane from "./swimlane.tsx";

const { steps, vocabulary } = experiment;

function draw(input: unknown, n = -1) {
	const trace = parseTrace(input, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(n);

	if (!step) {
		throw new Error("no Steps");
	}

	return renderToStaticMarkup(<Swimlane step={step} trace={trace} vocabulary={vocabulary} />);
}

// Read from the Reference Trace, never typed: a Retest re-records it with new timings.
const t = (type: string) => referenceTrace.events.find((e) => e.type === type)?.t ?? Number.NaN;
// A Run whose email service takes twice as long.
const slowEmail = {
	...referenceTrace,
	events: referenceTrace.events.map((e) => (e.type === "email-sent" ? { ...e, t: e.t * 2 } : e)),
};
// The email chore's tick: the first circle drawn, before the visit count's.
const emailX = (svg: string) => Number(/<circle[^>]*cx="([\d.]+)"/.exec(svg)?.[1]);

describe("after() swimlane", () => {
	it("draws each chore ending at its time from the Trace", () => {
		const svg = draw(referenceTrace);
		expect(svg).toContain(ms(t("response-received")));
		expect(svg).toContain(ms(t("visit-counted")));
		expect(svg).toContain(ms(t("email-sent")));
	});

	it("draws the second recording's own chore times", () => {
		const svg = draw(secondRun);
		const at = (type: string) => secondRun.events.find((e) => e.type === type)?.t ?? Number.NaN;
		expect(svg).toContain(ms(at("visit-counted")));
		expect(svg).toContain(ms(at("email-sent")));
		expect(svg).not.toContain(ms(t("email-sent")));
	});

	it("draws a slower email further right on the same axis", () => {
		const slow = draw(slowEmail);
		expect(slow).toContain(ms(t("email-sent") * 2));
		expect(emailX(slow)).toBeGreaterThan(emailX(draw(referenceTrace)) + 50);
	});

	it("keeps the response on the server until its Step", () => {
		const order = draw(referenceTrace, 0);
		expect(order).toMatch(/translate\([\d.]+px, 115px\)/);
		expect(draw(referenceTrace, 1)).toMatch(/translate\([\d.]+px, 50px\)/);
	});
});
