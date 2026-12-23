import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary } = experiment;
const recordings = [
	{ name: "the Reference Trace", recording: referenceTrace },
	{ name: "the second recording", recording: secondRun },
];

describe.each(recordings)("Trace contract on The photo that flies: $name", ({ recording }) => {
	const event = (type: string) => recording.events.find((e) => e.type === type);

	it("is accepted", () => {
		expect(() => parseTrace(recording, vocabulary)).not.toThrow();
	});

	it("anchors the six Steps on the visit's events, in order", () => {
		const resolved = resolveSteps(steps, parseTrace(recording, vocabulary), vocabulary);

		expect(resolved.map((s) => recording.events[s.at]?.type)).toEqual([
			"shown",
			"captured",
			"rendered",
			"started",
			"finished",
			"back",
		]);
	});

	it("flies the photo on the click", () => {
		expect(event("started")?.data).toMatchObject({ path: "/photo", photoAnimated: true });
	});

	it("starts no view transition on the browser's Back", () => {
		expect(event("back")?.data).toMatchObject({
			path: "/",
			transition: false,
			photoAnimated: false,
		});
	});
});

describe("two recordings of The photo that flies", () => {
	it("resolve the same Steps with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary);
		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
