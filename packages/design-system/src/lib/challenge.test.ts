import {
	type Progress,
	setTested,
	showSolution,
	START,
	startAgain,
} from "@workspace/design-system/lib/challenge";
import { describe, expect, it } from "vite-plus/test";

const RIGHT = "id";

const test = (progress: Progress<string>, attempt = progress.attempt) =>
	setTested(progress, { attempt, tested: true, right: RIGHT });

describe("a Challenge", () => {
	it("is finished once the right change is tested, not when it is chosen", () => {
		const chosen = startAgain<string>(START, RIGHT);

		expect(chosen.isFinished).toBe(false);
		expect(test(chosen).isFinished).toBe(true);
	});

	it("isn't finished by testing the broken thing, or a wrong change", () => {
		expect(test(START).isFinished).toBe(false);
		expect(test(startAgain<string>(START, "random")).isFinished).toBe(false);
	});

	it("starts afresh, untested, with each choice", () => {
		const tested = test(startAgain<string>(START, "random"));

		expect(startAgain(tested, "random")).toMatchObject({ attempt: 2, tested: false });
	});

	it("ignores a test that ends after another choice", () => {
		const slow = startAgain<string>(START, RIGHT);
		const next = startAgain(slow, "random");

		expect(test(next, slow.attempt)).toBe(next);
	});

	it("is finished by the solution, which is chosen but still to be tested", () => {
		expect(showSolution<string>(START, RIGHT)).toEqual({
			attempt: 1,
			repair: RIGHT,
			tested: false,
			solutionShown: true,
			isFinished: true,
		});
	});

	it("stays finished whatever the visitor tries next", () => {
		const finished = test(startAgain<string>(START, RIGHT));

		expect(test(startAgain(finished, "random")).isFinished).toBe(true);
	});
});
