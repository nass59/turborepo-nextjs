import { describe, expect, it } from "vite-plus/test";
import { GUESSES, hasSeenAnswer, verdictOn } from "./guess";

describe("verdictOn", () => {
	it("says that disappearing is the right guess", () => {
		expect(verdictOn("disappears")).toBe("You guessed right.");
	});

	it.each(["stays", "moves"] as const)("says that “%s” is a wrong guess", (guess) => {
		expect(verdictOn(guess)).toBe("Not quite.");
	});

	it("has only one right guess among the three", () => {
		const right = GUESSES.filter(({ value }) => verdictOn(value) === "You guessed right.");

		expect(GUESSES).toHaveLength(3);
		expect(right).toHaveLength(1);
	});

	it("doesn't judge a visitor who skipped the question", () => {
		expect(verdictOn(null)).toBeUndefined();
	});
});

describe("hasSeenAnswer", () => {
	it("keeps the answer back until the visitor asks, whatever they saw before", () => {
		expect(hasSeenAnswer(undefined, 2)).toBe(false);
	});

	it("keeps the answer back after a guess, until a new press with a random key", () => {
		const asked = { guess: "stays", presses: 2 } as const;

		expect(hasSeenAnswer(asked, 2)).toBe(false);
		expect(hasSeenAnswer(asked, 3)).toBe(true);
	});

	it("still shows the answer after later presses, to a visitor who skipped too", () => {
		expect(hasSeenAnswer({ guess: null, presses: 0 }, 4)).toBe(true);
	});
});
