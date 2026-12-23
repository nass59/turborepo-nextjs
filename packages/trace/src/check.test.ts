import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import {
	demoHash,
	demoHashProblems,
	duplicateStepIds,
	hashFiles,
	placeTakenBy,
	prerequisiteProblems,
	shippedProblems,
	sourceProblems,
	testedOnProblems,
	unmarkedWaits,
} from "./check.ts";

const others = [
	{ slug: "the-static-shell", place: "computer store" },
	{ slug: "the-0-2-s-build", place: "workshop" },
];

describe("placeTakenBy", () => {
	it("names the Experiment that already uses the place", () => {
		expect(placeTakenBy("workshop", others)).toBe("the-0-2-s-build");
	});

	it("compares places case-insensitively, ignoring surrounding spaces", () => {
		expect(placeTakenBy(" Computer Store ", others)).toBe("the-static-shell");
	});

	it("passes a place nobody uses", () => {
		expect(placeTakenBy("bakery", others)).toBeUndefined();
	});

	it("passes the first Experiment", () => {
		expect(placeTakenBy("bakery", [])).toBeUndefined();
	});
});

describe("duplicateStepIds", () => {
	it("names every id two Steps share", () => {
		const ids = duplicateStepIds([{ id: "shell" }, { id: "hole" }, { id: "shell" }]);

		expect(ids).toEqual(["shell"]);
	});

	it("passes Steps with unique ids", () => {
		expect(duplicateStepIds([{ id: "shell" }, { id: "hole" }])).toEqual([]);
	});
});

describe("testedOnProblems", () => {
	it("asks for a recording when the Trace says nothing about its versions", () => {
		const problems = testedOnProblems(undefined, { next: "16.5.1" });

		expect(problems).toEqual(["Reference Trace has no Tested On: run `record` to re-record it"]);
	});

	it("asks for a new recording when a framework was bumped since", () => {
		const problems = testedOnProblems({ next: "16.5.0" }, { next: "16.5.1" });

		expect(problems).toEqual([
			"Reference Trace was recorded with next@16.5.0, but next@16.5.1 is installed: run `record` again",
		]);
	});

	it("passes a Trace recorded with the installed versions", () => {
		expect(testedOnProblems({ ai: "7.1.5" }, { ai: "7.1.5" })).toEqual([]);
	});
});

describe("shippedProblems", () => {
	it("fails an Experiment without Shipped, or with a date that is not a real day", () => {
		for (const shipped of [
			undefined,
			{ date: "" },
			{ date: "October 2025" },
			{ date: "2025-02-30" },
		]) {
			expect(shippedProblems(shipped)).toHaveLength(1);
		}
	});

	it("passes a real ISO date, with or without a release", () => {
		expect(shippedProblems({ release: "Next.js 16", date: "2025-10-21" })).toEqual([]);
		expect(shippedProblems({ date: "2026-12-02" })).toEqual([]);
	});
});

describe("prerequisiteProblems", () => {
	it("passes with no Prerequisite, or one that names no Experiment", () => {
		expect(prerequisiteProblems(undefined, [])).toEqual([]);
		expect(prerequisiteProblems({ text: "Know Suspense." }, [])).toEqual([]);
	});

	it("passes a link to an Experiment that exists and fails a typo", () => {
		const slugs = ["the-static-shell"];
		expect(prerequisiteProblems({ text: "x", experiment: "the-static-shell" }, slugs)).toEqual([]);
		expect(prerequisiteProblems({ text: "x", experiment: "the-statc-shell" }, slugs)).toEqual([
			'Prerequisite: no Experiment has the slug "the-statc-shell"',
		]);
	});
});

describe("unmarkedWaits", () => {
	it("passes a wait marked on its line, or by the comment block right above", () => {
		expect(unmarkedWaits("await wait(600); // stands in for an email service")).toEqual([]);
		expect(
			unmarkedWaits(
				"// The pause stands in for a real compiler.\n// It is fixed.\n\nawait new Promise((r) => setTimeout(r, 1000));",
			),
		).toEqual([]);
	});

	it("fails an arrow callback, a Go sleep, and a wait far below a marked one", () => {
		const code = [
			"await wait(600); // stands in for an email service",
			"setTimeout(() => resolve(true), 600);",
			"time.Sleep(600 * time.Millisecond)",
			"await wait(1_000);",
			"// stands in for a database",
			"const a = 1;",
			"await wait(300);",
		].join("\n");
		expect(unmarkedWaits(code)).toEqual([2, 3, 4, 7]);
	});

	it("fails a fixed wait with no Stand-in comment, but not a helper or an interval", () => {
		const code = [
			"const wait = (ms) => new Promise((r) => setTimeout(r, ms));",
			"// The referee watches the replay.",
			"await new Promise((r) => setTimeout(r, 600));",
			"setInterval(tick, 1000);",
		].join("\n");
		expect(unmarkedWaits(code)).toEqual([3]);
	});
});

describe("hashFiles", () => {
	const files = [
		{ path: "demo/turbo.json", text: "{}" },
		{ path: "demo/build.js", text: "build();" },
	];

	it("ignores the order the files come in", () => {
		expect(hashFiles([...files].reverse())).toBe(hashFiles(files));
	});

	it("changes when a comment is added to one file", () => {
		const edited = [
			{ path: "demo/turbo.json", text: "{}" },
			{ path: "demo/build.js", text: "// why\nbuild();" },
		];

		expect(hashFiles(edited)).not.toBe(hashFiles(files));
	});
});

describe("demoHashProblems", () => {
	it("passes a Trace recorded from the Demo as it is", () => {
		expect(demoHashProblems("abc", "abc")).toEqual([]);
	});

	it("asks to re-record when the Demo changed", () => {
		expect(demoHashProblems("abc", "def")[0]).toMatch(/run `record` again/);
	});

	it("asks to re-record a Trace with no Demo hash", () => {
		expect(demoHashProblems(undefined, "def")[0]).toMatch(/no Demo hash/);
	});
});

describe("demoHash", () => {
	const dirs: string[] = [];

	/** A git repo holding a root-level Next app: `app/`, its config, build output and a Trace. */
	function experimentDir() {
		const dir = mkdtempSync(join(tmpdir(), "demo-hash-"));
		dirs.push(dir);
		mkdirSync(join(dir, "app"));
		mkdirSync(join(dir, ".next"));
		writeFileSync(join(dir, "app/page.tsx"), "export default 1;");
		writeFileSync(join(dir, "next.config.ts"), "export default { cacheComponents: true };");
		writeFileSync(join(dir, ".gitignore"), ".next\n");
		writeFileSync(join(dir, ".next/out.js"), "built");
		writeFileSync(join(dir, "reference-trace.json"), "{}");
		execFileSync("git", ["init", "-q"], { cwd: dir });

		return dir;
	}

	afterEach(() => {
		for (const dir of dirs.splice(0)) {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	it("changes when a listed config file changes", () => {
		const dir = experimentDir();
		const experiment = { code: "app/page.tsx", demo: ["app", "next.config.ts"] };
		const before = demoHash(dir, experiment);

		writeFileSync(join(dir, "next.config.ts"), "export default {};");

		expect(demoHash(dir, experiment)).not.toBe(before);
	});

	it("covers only the folder the code lives in when no Demo is listed", () => {
		const dir = experimentDir();
		const experiment = { code: "app/page.tsx" };
		const before = demoHash(dir, experiment);

		writeFileSync(join(dir, "reference-trace.json"), '{ "events": [] }');
		writeFileSync(join(dir, "next.config.ts"), "export default {};");

		expect(demoHash(dir, experiment)).toBe(before);
	});

	it("leaves out ignored build output", () => {
		const dir = experimentDir();
		const experiment = { code: "app/page.tsx", demo: ["app", ".next"] };
		const before = demoHash(dir, experiment);

		writeFileSync(join(dir, ".next/out.js"), "rebuilt");

		expect(demoHash(dir, experiment)).toBe(before);
	});

	it("hashes a single-file Demo", () => {
		const dir = experimentDir();
		writeFileSync(join(dir, "demo.ts"), "run();");
		const before = demoHash(dir, { code: "demo.ts" });

		writeFileSync(join(dir, "demo.ts"), "// why\nrun();");

		expect(demoHash(dir, { code: "demo.ts" })).not.toBe(before);
	});
});

describe("sourceProblems", () => {
	afterEach(() => vi.restoreAllMocks());

	it("reports a link that answers with an error, in CI or not", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 404 }));

		const problem = ["Source https://example.com/gone returned 404"];

		expect(await sourceProblems("https://example.com/gone", false)).toEqual(problem);
		expect(await sourceProblems("https://example.com/gone", true)).toEqual(problem);
	});

	it("blocks on a link it cannot reach only in CI", async () => {
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("fetch failed"));
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

		expect(await sourceProblems("https://example.com", false)).toEqual([]);
		expect(warn).toHaveBeenCalledOnce();
		expect(await sourceProblems("https://example.com", true)).toEqual([
			"Source https://example.com could not be reached: fetch failed",
		]);
	});
});
