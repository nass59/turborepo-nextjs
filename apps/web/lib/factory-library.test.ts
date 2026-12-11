import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { parseAdr, parseHeadings, parseSkill, parseTerms, readLibrary } from "./factory-library";

describe("parseSkill", () => {
	it("reads the name and the first sentence of the description", () => {
		const md =
			"---\nname: anatomy\ndescription: Build isometric figures. Use it often.\n---\n# Anatomy";
		expect(parseSkill(md)).toEqual({ name: "anatomy", summary: "Build isometric figures." });
	});

	it("skips a file without front matter", () => {
		expect(parseSkill("# Notes")).toBeNull();
	});
});

describe("parseAdr", () => {
	it("keeps an accepted decision", () => {
		expect(parseAdr("# 0014: AI drafts\n\n**Status:** Accepted")).toEqual({
			title: "0014: AI drafts",
			current: true,
		});
	});

	it("marks a superseded decision", () => {
		expect(parseAdr("# 0004: Tests\n\n**Status:** Superseded by ADR-0016")?.current).toBe(false);
	});
});

describe("parseTerms and parseHeadings", () => {
	it("reads only bold terms that stand alone on their line", () => {
		expect(parseTerms("**Step**:\nOne stage.\nSee **Run**: later\n**Run**:\nOne go.")).toEqual([
			"Step",
			"Run",
		]);
	});

	it("reads second-level headings only", () => {
		expect(parseHeadings("# Title\n## Tests\n### Detail\n## Performance")).toEqual([
			"Tests",
			"Performance",
		]);
	});
});

describe("readLibrary on this repo", () => {
	const library = readLibrary(
		join(import.meta.dirname, "../../.."),
		"https://example.test/blob/main",
	);

	it("finds the Factory's skills, rules and decisions", () => {
		const labels = (id: string) =>
			library.find((prop) => prop.id === id)?.items.map((i) => i.label);
		expect(labels("skills")).toEqual(expect.arrayContaining(["source-triage", "experiment-draft"]));
		expect(labels("rules")).toEqual(expect.arrayContaining(["CLAUDE.md", "Tests"]));
		expect(labels("context")).toEqual(
			expect.arrayContaining(["CONTEXT.md", "0014: AI drafts Experiments, a human merges them"]),
		);
	});

	it("leaves superseded decisions out", () => {
		const context = library.find((prop) => prop.id === "context")?.items ?? [];
		expect(context.some((item) => item.label.startsWith("0004:"))).toBe(false);
	});
});
