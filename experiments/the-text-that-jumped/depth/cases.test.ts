import { describe, expect, it } from "vite-plus/test";
import { allDecided, CASES, type Decisions, verdictOn } from "./cases";

const best = Object.fromEntries(CASES.map((listed) => [listed.id, listed.best]));

describe("the cases", () => {
	it("have the right choice of each one", () => {
		expect(best).toEqual({
			fixed: "The index is fine",
			sortable: "It needs an id",
			added: "Make the id when the row is created",
			contacts: "Change the key to reset the form",
		});
	});

	it.each(CASES)("give two choices for “$text”, the best one included", ({ choices, best }) => {
		expect(new Set(choices).size).toBe(2);
		expect(choices).toContain(best);
	});
});

describe("verdictOn", () => {
	it.each(CASES)("says “Good choice.” only for the best choice of “$text”", (listed) => {
		const good = listed.choices.filter((choice) => verdictOn(listed, choice) === "Good choice.");

		expect(good).toEqual([listed.best]);
	});
});

describe("allDecided", () => {
	it("waits for the four choices, right or wrong", () => {
		const decisions: Decisions = Object.fromEntries(
			CASES.map(({ id, choices }) => [id, choices[1]]),
		);

		expect(allDecided({})).toBe(false);
		expect(allDecided({ ...decisions, contacts: undefined })).toBe(false);
		expect(allDecided(decisions)).toBe(true);
	});
});
