import { describe, expect, it } from "vite-plus/test";
import { allDecided, CASES, verdictOn } from "./cases";

const caseOf = (id: string) => {
	const found = CASES.find((listed) => listed.id === id);

	if (!found) {
		throw new Error(`No case ${id}`);
	}

	return found;
};

describe("verdictOn", () => {
	it.each(["like", "rename"])(
		"says that a guess is right for a %s, and waiting is slower",
		(id) => {
			expect(verdictOn(caseOf(id), "guess")).toBe("Good choice.");
			expect(verdictOn(caseOf(id), "wait")).toBe("It works, but it feels slower.");
		},
	);

	it.each(["payment", "booking"])(
		"says that a guess is risky for a %s, and waiting is right",
		(id) => {
			expect(verdictOn(caseOf(id), "guess")).toBe("Risky.");
			expect(verdictOn(caseOf(id), "wait")).toBe("Good choice.");
		},
	);
});

describe("allDecided", () => {
	it("waits for the four choices", () => {
		expect(allDecided({})).toBe(false);
		expect(allDecided({ like: "guess", payment: "guess", rename: "wait" })).toBe(false);
		expect(allDecided({ like: "guess", payment: "guess", rename: "wait", booking: "wait" })).toBe(
			true,
		);
	});
});
