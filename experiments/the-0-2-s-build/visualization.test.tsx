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

	it("keeps hashes out of the bubbles and shows them Behind the scene", () => {
		const html = draw(0);
		const hash = String(event("cache-miss")?.data.hash).slice(0, 8);
		const panel = html.slice(html.indexOf('aria-label="Behind the scene"'));
		expect(panel).toContain(
			`the task hash</dd><dd class="font-mono text-muted-foreground">${hash}`,
		);
		// The bubbles sit between the drawing and the panel.
		const bubbles = html.slice(
			html.indexOf("</svg>"),
			html.indexOf('aria-label="Behind the scene"'),
		);
		expect(bubbles).not.toContain(hash);
	});
	it("shows the Experiment's title on the workshop floor", () => {
		expect(draw(0)).toContain(`>${experiment.title.toUpperCase()}</text>`);
	});
	it("labels each box with its task and hash, and lists stored boxes on the remote cache's screen", () => {
		const misses = referenceTrace.events.filter((e) => e.type === "cache-miss");
		const first = draw(0);

		for (const e of misses) {
			const name = String(e.data.task).replace(/^@demo\/(.*)#build$/, "$1");
			expect(first).toContain(`>${name}</text>`);
			expect(first).toContain(`>${String(e.data.hash).slice(0, 6)}</text>`);
		}

		expect(first).toContain(">empty</text>");
		const stored = draw(5);

		for (const e of misses) {
			expect(stored).toContain(`${String(e.data.hash).slice(0, 8)}</text>`);
		}

		expect(stored).not.toContain(">empty</text>");
	});
	it("sweeps the wall clock for each run's real time, and pumps the press only while building", () => {
		const cold = referenceTrace.events.find((e) => e.type === "run-finished")?.data.ms;
		const warm = event("full-turbo")?.data.ms;
		expect(draw(1)).toContain(`animation:ws-sweep ${cold}ms`);
		expect(draw(1)).toContain("animation:ws-pump");
		expect(draw(3)).toContain(`animation:ws-sweep ${warm}ms`);
		expect(draw(3)).not.toContain("animation:ws-pump");
	});
});
