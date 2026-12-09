import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import referenceTrace from "./reference-trace.json" with { type: "json" };
import Workshop from "./visualization.tsx";

const { steps, vocabulary } = experiment;
const trace = parseTrace(referenceTrace, vocabulary);
const resolved = resolveSteps(steps, trace, vocabulary);
const draw = (n: number) => {
	const step = resolved[n];

	if (!step) {
		throw new Error(`no Step ${n}`);
	}

	return renderToStaticMarkup(<Workshop step={step} trace={trace} vocabulary={vocabulary} />);
};

const event = (type: string) => referenceTrace.events.find((e) => e.type === type);

describe("anatomy workshop", () => {
	it("prints the real turbo output of the cold run", () => {
		const miss = event("cache-miss");
		expect(draw(1)).toContain(`@demo/ui:build: cache miss, executing ${miss?.data.hash}`);
	});

	it("shows FULL TURBO with the cached run's own time", () => {
		const turbo = event("full-turbo");
		expect(draw(4)).toContain(`${turbo?.data.ms} ms &gt;&gt;&gt; FULL TURBO`);
	});

	it("replays logs on the CI runner from the remote cache", () => {
		const html = draw(5);
		expect(html).toContain("Run 3 · ci");
		expect(html).toContain(`cache hit, replaying logs ${event("cache-hit-remote")?.data.hash}`);
	});
});
