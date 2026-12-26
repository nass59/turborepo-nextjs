import type { LoadedHandsOn } from "@workspace/trace/check";
import { describe, expect, it } from "vite-plus/test";
import { handsOnEntry } from "../scripts/hands-on-entry";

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
		const written = handsOnEntry({ slug: "instant", dir, preview: true, loaded }, 3);

		expect(written.import).toBe(`import HandsOnPage3 from "${dir}/page";`);
		expect(written.entry).toContain('"slug":"instant","preview":true');
		expect(written.entry).toMatch(/Page: HandsOnPage3 \}$/);
	});
});
