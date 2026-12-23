import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import { STAGES } from "./events.ts";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const recordings = [
	{ name: "the Reference Trace", recording: referenceTrace },
	{ name: "the second recording", recording: secondRun },
];

describe("the Prediction", () => {
	// The page prints choices as plain text, so backticks would reach the visitor.
	it("offers choices without code marks", () => {
		const choices = steps.flatMap((step) => step.predict?.choices ?? []);

		expect(choices).toHaveLength(3);
		expect(choices.join("")).not.toContain("`");
	});
});

describe.each(recordings)("Trace contract on Before you click: $name", ({ recording }) => {
	const trace = parseTrace(recording, vocabulary);
	const ofLink = (type: string, link: string) =>
		trace.events.filter((e) => e.type === type && e.data.link === link);

	it("anchors the six Steps on their kind of event", () => {
		const resolved = resolveSteps(steps, trace, vocabulary);

		expect(resolved.map((s) => trace.events[s.at]?.type)).toEqual([
			"shown",
			"arrived",
			"clicked",
			"arrived",
			"arrived",
			"rendered",
		]);
	});

	it.each(STAGES)('holds one click and every part for the "%s" link', (link) => {
		expect(ofLink("clicked", link)).toHaveLength(1);
		expect(
			ofLink("arrived", link)
				.map((e) => e.data.part)
				.sort(),
		).toEqual([...STAGES].sort());
	});

	it.each([
		{ link: "shell", early: ["shell"] },
		{ link: "prefetch", early: ["shell", "prefetch"] },
		{ link: "navigation", early: ["shell", "prefetch", "navigation"] },
	])('brings $early before the click on the "$link" link', ({ link, early }) => {
		const before = ofLink("arrived", link).filter((e) => e.data.beforeClick);

		expect(before.map((e) => e.data.part).sort()).toEqual([...early].sort());
	});
});
