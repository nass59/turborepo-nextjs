import { hasSeenAnswer, verdictOn } from "@workspace/design-system/lib/prediction";
import { describe, expect, it } from "vite-plus/test";

describe("verdictOn", () => {
	it("tells a right guess from a wrong one", () => {
		expect(verdictOn("back", "back")).toBe("You guessed right.");
		expect(verdictOn("stays", "back")).toBe("Not quite.");
	});

	it("doesn't judge a visitor who skipped the question", () => {
		expect(verdictOn(null, "back")).toBeUndefined();
	});
});

describe("hasSeenAnswer", () => {
	it("keeps the answer back until the visitor asks, whatever they saw before", () => {
		expect(hasSeenAnswer(undefined, 2)).toBe(false);
	});

	it("keeps the answer back after a guess, until it happens again", () => {
		const asked = { guess: "back", seen: 2 };

		expect(hasSeenAnswer(asked, 2)).toBe(false);
		expect(hasSeenAnswer(asked, 3)).toBe(true);
	});

	it("shows the answer to a visitor who skipped, and keeps it after that", () => {
		const asked = { guess: null, seen: 0 };

		expect(hasSeenAnswer(asked, 0)).toBe(false);
		expect(hasSeenAnswer(asked, 1)).toBe(true);
		expect(hasSeenAnswer(asked, 4)).toBe(true);
	});
});
