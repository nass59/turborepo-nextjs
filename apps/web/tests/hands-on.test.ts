import { describe, expect, it } from "vite-plus/test";
import {
	experimentLink,
	getHandsOn,
	type HandsOnEntry,
	listStepsExperiments,
	publicExperiments,
} from "@/lib/experiments";
import { pagesOf } from "@/lib/navigation";
import { isFinished } from "@/lib/visitor";

const handsOn = (slug: string, preview: boolean, formerSteps?: number): HandsOnEntry => ({
	slug,
	preview,
	experiment: {
		format: "hands-on",
		title: "Why does it feel instant?",
		topic: "useOptimistic",
		summary: "A summary.",
		intro: "Press it.",
		published: "2099-01-01",
		shipped: { date: "2024-12-05" },
		tags: ["react"],
		level: "Intermediate",
		sources: [],
		vocabulary: {},
		code: { before: "waits.tsx", after: "guesses.tsx" },
		formerSteps,
	},
	code: { before: "", after: "" },
	testedOn: {},
	Page: () => null,
});

const reached = (n: number) => ({ progress: { instant: n }, bookmarks: [] });

describe("Hands-on Experiments on the site", () => {
	it("lists a live one with the Steps ones, newest first, and never one in preview", () => {
		const steps = listStepsExperiments();
		const listed = publicExperiments(steps, [handsOn("instant", false), handsOn("draft", true)]);

		expect(listed.map((e) => e.slug)).toEqual(["instant", ...steps.map((e) => e.slug)]);
	});

	it("opens the live version and the preview of one Experiment apart, and nothing for a missing one", () => {
		const live = handsOn("instant", false);
		const next = handsOn("instant", true);
		const draft = handsOn("draft", true);
		const entries = [next, live, draft];

		expect(getHandsOn("instant", { preview: false }, entries)).toEqual(live);
		expect(getHandsOn("instant", { preview: true }, entries)).toEqual(next);
		expect(getHandsOn("draft", { preview: false }, entries)).toBeUndefined();
	});

	it("refuses a broken recording", () => {
		const broken = { ...handsOn("instant", false), trace: { events: [{ type: "unknown", t: 0 }] } };

		expect(() => getHandsOn("instant", { preview: false }, [broken])).toThrow(/vocabulary/);
	});

	it("has one page, at its own address", () => {
		const link = experimentLink(handsOn("instant", false));

		expect(link.path).toBe("/instant");
		expect(pagesOf(link)).toEqual(["/instant"]);
	});

	it("keeps a converted one Finished only for who had reached its last Step", () => {
		const link = experimentLink(handsOn("instant", false, 5));

		expect(isFinished({ progress: {}, bookmarks: [] }, link)).toBe(false);
		expect(isFinished(reached(4), link)).toBe(false);
		expect(isFinished(reached(5), link)).toBe(true);
	});

	it("does not count one that never had Steps as Finished for a new visitor", () => {
		const link = experimentLink(handsOn("instant", false));

		expect(isFinished({ progress: {}, bookmarks: [] }, link)).toBe(false);
	});
});

describe("Steps Experiments on the site", () => {
	it("open at Step 1, have a page per Step, and are Finished at the last one", () => {
		for (const entry of listStepsExperiments()) {
			const link = experimentLink(entry);

			expect(link.path).toBe(`/${entry.slug}/1`);
			expect(pagesOf(link)).toHaveLength(entry.experiment.steps.length);
			expect(pagesOf(link)[0]).toBe(link.path);
			expect(link.finishedAt).toBe(entry.experiment.steps.length);
		}
	});
});
