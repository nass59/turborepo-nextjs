import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary, runStart } = experiment;

function at(recording: unknown, n: number) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary, runStart)[n];

	if (!step) {
		throw new Error(`no Step ${n}`);
	}

	return { trace, step, vocabulary };
}

const draw = (n: number, recording: unknown = referenceTrace) =>
	renderToStaticMarkup(<Visualization {...at(recording, n)} />);
const event = (type: string) => referenceTrace.events.find((e) => e.type === type);

describe("anatomy workshop", () => {
	it("draws the Analogy first, with a switch to the Technical view", () => {
		const html = draw(experiment.steps.length - 1);

		expect(html).toMatch(/aria-pressed="true"[^>]*>Analogy/);
		expect(html).toContain(">Technical<");
		expect(html).not.toContain('scope="row"');
	});

	it("prints the real turbo output of the cold run", () => {
		const miss = event("cache-miss");

		const html = draw(1);

		expect(html).toContain(`@demo/ui:build: cache miss, executing ${miss?.data.hash}`);
	});

	it("shows FULL TURBO with the cached run's own time, as turbo prints it", () => {
		const turbo = event("full-turbo");

		const html = draw(4);

		expect(html).toContain(`${turbo?.data.ms}ms &gt;&gt;&gt; FULL TURBO`);
	});

	it("times the readout from the start of the current run", () => {
		const turbo = event("full-turbo");

		const { readout } = story(at(referenceTrace, 4));

		expect(readout).toBe(`FULL TURBO · ${turbo?.data.ms} ms`);
	});

	it("replays logs on the CI runner from the remote cache", () => {
		const html = draw(5);

		expect(html).toContain("Run 3 · ci");
		expect(html).toContain(`cache hit, replaying logs ${event("cache-hit-remote")?.data.hash}`);
	});

	it("keeps hashes out of the bubbles and shows them Behind the scene", () => {
		const hash = String(event("cache-miss")?.data.hash).slice(0, 8);

		const html = draw(0);
		const { behind } = story(at(referenceTrace, 0));
		// The bubbles sit between the drawing and the panel.
		const bubbles = html.slice(
			html.indexOf("</svg>"),
			html.indexOf('aria-label="Behind the scene"'),
		);

		expect(behind.find((row) => row.real === "the task hash")?.value).toBe(hash);
		expect(bubbles).not.toContain(hash);
	});

	it("hides the bubbles of other Steps from screen readers", () => {
		const html = draw(stepAt("cold"));

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>No box with this label\./);
		expect(html.match(/<p aria-hidden="false"/g)).toHaveLength(1);
	});

	it("shows the Experiment's name on the workshop floor", () => {
		expect(draw(0)).toContain(
			`>${(experiment.formerTitle ?? experiment.topic).toUpperCase()}</text>`,
		);
	});

	it("labels each box with its task and hash, and lists stored boxes on the remote cache's screen", () => {
		const { tasks } = story(at(referenceTrace, 0));

		const first = draw(0);
		const stored = draw(5);

		for (const task of tasks) {
			expect(first).toContain(`>${task.name}</text>`);
			expect(first).toContain(`>${task.hash.slice(0, 6)}</text>`);
			expect(stored).toContain(`${task.hash.slice(0, 8)}</text>`);
		}

		expect(first).toContain(">empty</text>");
		expect(stored).not.toContain(">empty</text>");
	});

	it("puts a box on the bench and the shelf only once its cold build has finished", () => {
		const props = at(referenceTrace, 2);
		const now = props.trace.events[props.step.at]?.t ?? 0;
		const finished = props.trace.events.filter(
			(e) => e.type === "cache-miss" && e.t + Number(e.data.ms) <= now,
		);

		const s = story(props);

		expect(s.laptopBench.filter(Boolean)).toHaveLength(finished.length);
		expect(s.laptopShelf.filter(Boolean)).toHaveLength(finished.length);
		expect(finished.length).toBeLessThan(s.tasks.length);
	});

	it("counts the remote cache's archives as they are uploaded", () => {
		const s = story(at(referenceTrace, 2));

		const row = s.behind.find((r) => r.real === "the Remote Cache");

		expect(row?.value).toBe(`${s.stored.length} archives`);
		expect(s.remoteShelf.filter(Boolean)).toHaveLength(s.stored.length);
	});

	it("draws the second recording's own times", () => {
		const turbo = secondRun.events.find((e) => e.type === "full-turbo");

		const html = draw(4, secondRun);

		expect(html).toContain(`${turbo?.data.ms}ms &gt;&gt;&gt; FULL TURBO`);
	});

	it("runs --affected on the CI runner and leaves out the tasks it never scheduled", () => {
		const left = referenceTrace.events.filter((e) => e.type === "not-scheduled");
		const finished = referenceTrace.events.filter((e) => e.type === "run-finished").at(-1);

		const props = at(referenceTrace, stepAt("affected"));
		const s = story(props);
		const html = renderToStaticMarkup(<Visualization {...props} />);

		expect(html).toContain("$ turbo run build --affected");
		expect(html).toContain(`Tasks:    ${finished?.data.attempted} successful`);
		expect(left.length).toBeGreaterThan(0);

		for (const e of left) {
			const i = s.tasks.findIndex((t) => t.task === e.data.task);

			expect(s.ciBench[i]?.kind).toBe("skipped");
			// turbo prints a task as @demo/docs:build, with ":" for "#".
			expect(html).not.toContain(`${String(e.data.task).replace("#", ":")}: cache`);
		}
	});

	it("labels a rebuilt box with the new hash its changed inputs gave", () => {
		const props = at(referenceTrace, stepAt("affected"));
		const run4 = props.trace.events.map((e) => e.type).lastIndexOf("run-started");
		const rebuilt = props.trace.events.find((e, i) => i > run4 && e.type === "cache-miss");

		const s = story(props);
		const i = s.tasks.findIndex((t) => t.task === rebuilt?.data.task);

		expect(s.ciBench[i]).toEqual({ kind: "built", hash: rebuilt?.data.hash });
		expect(s.ciBench[i]?.hash).not.toBe(s.tasks[i]?.hash);
	});

	it("keeps no spot marked skipped before the --affected run", () => {
		const s = story(at(referenceTrace, stepAt("remote-hit")));

		expect(s.ciBench.some((spot) => spot?.kind === "skipped")).toBe(false);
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
