import { describe, expect, it } from "vite-plus/test";
import { duplicateStepIds, placeTakenBy } from "./steps-check.ts";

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
