import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { dollars, ms, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;
const drawWith = (input: unknown) => {
	const trace = parseTrace(input, vocabulary);
	const resolved = resolveSteps(steps, trace, vocabulary);

	return (n: number) => {
		const step = resolved[n];

		if (!step) {
			throw new Error(`no Step ${n}`);
		}

		return renderToStaticMarkup(
			<Visualization step={step} trace={trace} vocabulary={vocabulary} />,
		);
	};
};

const draw = drawWith(referenceTrace);
const trace = parseTrace(referenceTrace, vocabulary);
const resolved = resolveSteps(steps, trace, vocabulary);
const storyAt = (n: number) => {
	const step = resolved[n];

	if (!step) {
		throw new Error(`no Step ${n}`);
	}

	return story({ step, trace, vocabulary });
};

const event = (type: string) => referenceTrace.events.find((e) => e.type === type);

describe("anatomy kitchen", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(steps.length - 1);

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain("CPU on");
	});

	it("shows the Experiment's name on the kitchen floor", () => {
		expect(draw(0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});

	it("serves the report's real best seller on both plates", () => {
		const answered = event("ts-answered")?.data;
		const top = Array.isArray(answered?.top) ? answered.top[0] : undefined;
		const html = draw(4);

		expect(html).toContain(">route.ts</text>");
		expect(html).toContain(">route.go</text>");
		expect(html.split(`${top?.sku} ${dollars(Number(top?.cents))}`).length - 1).toBe(2);
	});

	it("keeps the grill cook dim until the first Go request", () => {
		expect(storyAt(2).grillLit).toBe(false);
		expect(storyAt(3).grillLit).toBe(true);
	});

	it("reads the stove's meter from the route.ts batch, over its real time", () => {
		const batch = event("ts-batch-finished")?.data;
		const { meters } = storyAt(5);

		expect(meters).toMatchObject({ stove: batch?.nodeCpuMs, ms: batch?.ms, forGo: false });
		expect(draw(5)).toContain(`${ms(Number(batch?.nodeCpuMs))} CPU`);
	});

	it("keeps the CPU totals hidden until Step 7", () => {
		const compared = event("cpu-compared")?.data;

		for (const n of [0, 1, 2, 3, 4, 5]) {
			expect(draw(n)).not.toContain(`${ms(Number(compared?.goCpuMs))} of CPU`);
		}
	});

	it("counts the stove's forwarding for route.go on the last Step", () => {
		const batch = event("go-batch-finished")?.data;
		const html = draw(6);

		expect(html).toContain(`${ms(Number(batch?.goCpuMs))} CPU`);
		expect(html).toContain(`${ms(Number(batch?.nodeCpuMs))} CPU`);
	});

	it("puts each route's CPU total in the legend and the saving Behind the scene", () => {
		const compared = event("cpu-compared")?.data;
		const html = draw(6);
		const panel = html.slice(html.indexOf('aria-label="Behind the scene"'));

		expect(html).toContain(`${ms(Number(compared?.tsCpuMs))} of CPU`);
		expect(html).toContain(`${ms(Number(compared?.goCpuMs))} of CPU`);
		expect(panel).toContain(`${compared?.saved}%`);
	});

	it("draws the second recording's own numbers", () => {
		const html = drawWith(secondRun)(6);

		expect(html).toContain(`${ms(secondRun.events.at(-1)?.data.goCpuMs ?? 0)} of CPU`);
	});

	it("stops every animation under reduced motion, on every Step", () => {
		const html = steps.map((_, n) => draw(n)).join("");
		const animated = [...html.matchAll(/<\w+([^>]*animation:[^>]*)>/g)];

		expect(animated.length).toBeGreaterThan(0);

		for (const [, attributes] of animated) {
			// Important, or the inline `animation` wins over the class.
			expect(attributes).toContain("motion-reduce:animate-none!");
		}
	});
});
