import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
	checkExperiment,
	demoPaths,
	isHandsOn,
	hasVersion,
	loadExperiment,
	previewDir,
} from "./check.ts";
import type { AnyExperiment, Experiment, HandsOnExperiment } from "./index.ts";

const base = {
	title: "Why does it feel instant?",
	topic: "useOptimistic",
	summary: "A summary.",
	intro: "Press it.",
	published: "2026-12-26",
	shipped: { date: "2024-12-05" },
	tags: ["react" as const],
	level: "Intermediate" as const,
	sources: [{ title: "Docs", url: "https://example.com/docs" }],
	vocabulary: { pressed: "Pressed" },
};

const handsOn: HandsOnExperiment = {
	...base,
	format: "hands-on",
	code: { before: "buttons/waits.tsx", after: "buttons/guesses.tsx" },
};

const line = { text: "Use it.", source: { title: "Docs", url: "https://example.com/line" } };
const steps: Experiment = {
	...base,
	code: "buttons/waits.tsx",
	analogy: { place: "bakery", cast: [], mapping: {} },
	steps: [{ id: "press", title: "Press", text: "x", anchor: "pressed", lines: [1], soFar: [] }],
	takeaway: { useWhen: line, notWhen: line },
};

let root = "";

/** Writes one version of an Experiment: its definition, its page and the two files it compares. */
function write(dir: string, experiment: AnyExperiment) {
	mkdirSync(join(dir, "buttons"), { recursive: true });
	writeFileSync(join(dir, "experiment.ts"), `export default ${JSON.stringify(experiment)};`);
	writeFileSync(join(dir, "page.tsx"), "export default () => null;");
	writeFileSync(join(dir, "buttons/waits.tsx"), "await save();");
	writeFileSync(join(dir, "buttons/guesses.tsx"), "guess(true);\nawait save();");
}

/** An Experiment package that depends on an installed `next`, as Tested On needs. */
function writePackage(slug: string, experiment: AnyExperiment) {
	const dir = join(root, slug);

	write(dir, experiment);
	writeFileSync(join(dir, "package.json"), '{ "dependencies": { "next": "16.0.0" } }');
	mkdirSync(join(dir, "node_modules/next"), { recursive: true });
	writeFileSync(join(dir, "node_modules/next/package.json"), '{ "version": "16.0.0" }');

	return dir;
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "formats-"));
	execFileSync("git", ["init", "-q"], { cwd: root });
	vi.spyOn(console, "log").mockImplementation(() => {});
	vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(""));
});

afterEach(() => {
	rmSync(root, { recursive: true, force: true });
	vi.restoreAllMocks();
});

describe("The two formats", () => {
	it("can't be mixed", () => {
		// @ts-expect-error: a Hands-on Experiment has no Steps.
		const withSteps: AnyExperiment = { ...handsOn, steps: steps.steps };
		// @ts-expect-error: a Steps Experiment shows one file, not two.
		const withTwoFiles: AnyExperiment = { ...steps, code: handsOn.code };

		expect([withSteps, withTwoFiles]).toHaveLength(2);
	});

	it("loads a Hands-on Experiment with the text of both files", async () => {
		const loaded = await loadExperiment(writePackage("instant", handsOn));

		expect(isHandsOn(loaded)).toBe(true);
		expect(loaded.code).toEqual({
			before: "await save();",
			after: "guess(true);\nawait save();",
		});
	});
});

describe("checkExperiment on a Hands-on Experiment", () => {
	it("asks a live one for its recording and its thumbnails", async () => {
		const problems = await checkExperiment(writePackage("instant", handsOn));

		expect(problems).toEqual([
			"reference-trace.json is missing: run `record`",
			"thumbnail.png is missing: run `node scripts/thumbnails.ts <slug>` in apps/web",
			"thumbnail-dark.png is missing: run `node scripts/thumbnails.ts <slug>` in apps/web",
		]);
	});

	it("reports a missing page, two identical files and an unmarked wait", async () => {
		const dir = writePackage("instant", handsOn);

		rmSync(join(dir, "page.tsx"));
		writeFileSync(join(dir, "buttons/waits.tsx"), "await wait(400);");
		writeFileSync(join(dir, "buttons/guesses.tsx"), "await wait(400);");
		const problems = await checkExperiment(dir);

		expect(problems.filter((problem) => !problem.includes("missing: run"))).toEqual([
			"buttons/guesses.tsx:1 waits a fixed time: add `// stands in for <the service>`",
			"buttons/waits.tsx:1 waits a fixed time: add `// stands in for <the service>`",
			"page.tsx is missing: a Hands-on Experiment exports the page the site renders",
			"Code: `before` and `after` are the same, so there is nothing to compare",
		]);
	});
});

describe("The Demo of a Hands-on Experiment", () => {
	it("covers both files, even in different folders", async () => {
		const code = { before: "waiting/button.tsx", after: "guessing/button.tsx" };
		const dir = writePackage("instant", { ...handsOn, code });

		for (const [file, text] of [
			[code.before, "await wait(400);"],
			[code.after, "guess(true);"],
		] as const) {
			mkdirSync(join(dir, file, ".."), { recursive: true });
			writeFileSync(join(dir, file), text);
		}

		expect(demoPaths({ code })).toEqual(["waiting", "guessing"]);
		expect(await checkExperiment(dir)).toContain(
			"waiting/button.tsx:1 waits a fixed time: add `// stands in for <the service>`",
		);
	});

	it("lists a folder both files share once", () => {
		expect(demoPaths(handsOn)).toEqual(["buttons"]);
	});
});

describe("A preview", () => {
	/** A Steps package, with its recording and thumbnails, holding a Hands-on version in preview. */
	function withPreview(preview: AnyExperiment) {
		const dir = writePackage("instant", steps);

		for (const file of ["thumbnail.png", "thumbnail-dark.png"]) {
			writeFileSync(join(dir, file), "");
		}

		writeFileSync(
			join(dir, "reference-trace.json"),
			JSON.stringify({ testedOn: { next: "16.0.0" }, events: [{ type: "pressed", t: 0 }] }),
		);
		write(join(dir, "preview"), preview);

		return dir;
	}

	it("is found, and leaves the live version as it is", async () => {
		const dir = withPreview(handsOn);

		expect(previewDir(dir)).toBe(join(dir, "preview"));
		expect(isHandsOn(await loadExperiment(dir))).toBe(false);
	});

	it("blocks on its own mistakes, but not on files it needs only once live", async () => {
		const problems = await checkExperiment(withPreview({ ...handsOn, topic: "" }));

		expect(problems.filter((problem) => problem.startsWith("Preview"))).toEqual([
			"Preview: Topic is empty: name the one feature or idea the Experiment teaches",
		]);
	});

	it("must use the Hands-on format", async () => {
		expect(await checkExperiment(withPreview(steps))).toContain(
			"Preview: only a Hands-on Experiment can be in preview (ADR 0019)",
		);
	});

	it("can be all there is of a new Experiment, until it goes live", async () => {
		const dir = writePackage("instant", handsOn);

		for (const file of ["experiment.ts", "page.tsx", "buttons"]) {
			rmSync(join(dir, file), { recursive: true });
		}

		write(join(dir, "preview"), handsOn);
		expect(hasVersion(dir)).toBe(false);
		expect(await checkExperiment(dir)).toEqual([]);

		rmSync(join(dir, "preview/page.tsx"));
		expect(await checkExperiment(dir)).toContain(
			"Preview: page.tsx is missing: a Hands-on Experiment exports the page the site renders",
		);
	});

	it("is absent from a package without one", () => {
		expect(previewDir(writePackage("instant", steps))).toBeUndefined();
	});
});
