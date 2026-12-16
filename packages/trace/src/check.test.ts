import { describe, expect, it } from "vite-plus/test";
import { duplicateStepIds, placeTakenBy, shippedProblems, testedOnProblems } from "./check.ts";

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
