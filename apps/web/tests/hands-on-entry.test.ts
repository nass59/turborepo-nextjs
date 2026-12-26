import type { LoadedHandsOn } from "@workspace/trace/check";
import { describe, expect, it } from "vite-plus/test";
import { handsOnEntry, stepRedirects } from "../scripts/hands-on-entry";

const loaded: LoadedHandsOn = {
	experiment: {
		format: "hands-on",
		title: "Why does it feel instant?",
		topic: "useOptimistic",
		summary: "A summary.",
		intro: "Press it.",
		published: "2026-12-26",
		shipped: { date: "2024-12-05" },
		tags: ["react"],
		level: "Intermediate",
		sources: [],
		vocabulary: {},
		code: { before: "waits.tsx", after: "guesses.tsx" },
	},
	code: { before: "await save();", after: "guess(true);" },
	testedOn: {},
};

describe("handsOnEntry", () => {
	it("imports the package's page and marks a preview", () => {
		const dir = "../../../experiments/instant/preview";
		const version = { slug: "instant", dir, preview: true, thumbnail: false, loaded };
		const written = handsOnEntry(version, 3);

		expect(written.imports).toEqual([`import HandsOnPage3 from "${dir}/page";`]);
		expect(written.entry).toContain('"slug":"instant","preview":true');
		expect(written.entry).toMatch(/Page: HandsOnPage3 \}$/);
	});

	it("imports the thumbnails once they exist", () => {
		const dir = "../../../experiments/instant";
		const version = { slug: "instant", dir, preview: false, thumbnail: true, loaded };
		const written = handsOnEntry(version, 0);

		expect(written.imports).toContain(`import handsOnLight0 from "${dir}/thumbnail.png";`);
		expect(written.imports).toContain(`import handsOnDark0 from "${dir}/thumbnail-dark.png";`);
		expect(written.entry).toContain("thumbnail: { light: handsOnLight0, dark: handsOnDark0 }");
	});
});

describe("stepRedirects", () => {
	const converted = { ...loaded, experiment: { ...loaded.experiment, formerSteps: 5 } };
	const version = { slug: "instant", dir: "", preview: false, thumbnail: true };

	it("sends the old Step links of a converted Experiment to its page, for now only", () => {
		expect(stepRedirects([{ ...version, loaded: converted }])).toEqual([
			{ source: "/instant/:step(\\d+)", destination: "/instant", permanent: false },
		]);
	});

	it("leaves the Steps alone while the new version is only in preview", () => {
		expect(stepRedirects([{ ...version, preview: true, loaded: converted }])).toEqual([]);
	});

	it("adds nothing for an Experiment that never had Steps", () => {
		expect(stepRedirects([{ ...version, loaded }])).toEqual([]);
	});
});
