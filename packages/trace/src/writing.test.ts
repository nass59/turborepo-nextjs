import { describe, expect, it } from "vite-plus/test";
import { sentences, sharedWritingProblems, terms, words } from "./writing.ts";

describe("words", () => {
	it("counts a backticked term as one word", () => {
		expect(words("Run `turbo run build` now")).toBe(3);
	});
});

describe("sentences", () => {
	it("splits on . ! ? followed by a space, not inside 0.2 s", () => {
		expect(sentences("It took 0.2 s. Done! Really?")).toEqual([
			"It took 0.2 s.",
			"Done!",
			"Really?",
		]);
	});
});

describe("terms", () => {
	it("lists each backticked term once", () => {
		expect(terms("`a` and `b` then `a`")).toEqual(["a", "b"]);
	});
});

describe("sharedWritingProblems", () => {
	it("checks the Topic and the intro, whatever the format", () => {
		const long = `${Array.from({ length: 26 }, () => "word").join(" ")}.`;

		expect(sharedWritingProblems({ topic: "useOptimistic", intro: "Press it." })).toEqual([]);
		expect(sharedWritingProblems({ topic: "", intro: long })).toEqual([
			"Topic is empty: name the one feature or idea the Experiment teaches",
			`Intro: a sentence has 26 words, keep it to 25: "${long}"`,
		]);
	});
});
