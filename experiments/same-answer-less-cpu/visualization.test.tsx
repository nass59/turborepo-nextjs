import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { dollars, ms } from "./story.ts";
import Kitchen from "./visualization.tsx";

const { steps, vocabulary } = experiment;
const drawWith = (input: unknown) => {
	const trace = parseTrace(input, vocabulary);
	const resolved = resolveSteps(steps, trace, vocabulary);

	return (n: number) => {
		const step = resolved[n];

		if (!step) {
			throw new Error(`no Step ${n}`);
		}

		return renderToStaticMarkup(<Kitchen step={step} trace={trace} vocabulary={vocabulary} />);
	};
};

const draw = drawWith(referenceTrace);
const event = (type: string) => referenceTrace.events.find((e) => e.type === type);

describe("anatomy kitchen", () => {
	it("shows the Experiment's title on the kitchen floor", () => {
		expect(draw(0)).toContain(`>${experiment.title.toUpperCase()}</text>`);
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
		expect(draw(2)).toContain("opacity:0.4");
		expect(draw(3)).not.toContain("opacity:0.4");
	});

	it("sweeps the stove's meter over the route.ts batch's real time", () => {
		const batch = event("ts-batch-finished")?.data;
		const html = draw(5);

		expect(html).toContain(`animation:kt-sweep ${batch?.ms}ms`);
		expect(html).toContain(`${ms(Number(batch?.nodeCpuMs))} CPU`);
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
});
