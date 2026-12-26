import { describe, expect, it } from "vite-plus/test";
import type { Experiment, Step } from "./index.ts";
import {
	captionProblems,
	predictionProblems,
	sentences,
	takeawayProblems,
	terms,
	words,
	writingProblems,
} from "./writing.ts";

const step = (overrides: Partial<Step>): Step => ({
	id: "request",
	title: "One request",
	text: "The browser asks for the page.",
	anchor: "start",
	lines: [],
	soFar: [],
	...overrides,
});

const experiment = (steps: Step[], intro = "One short intro."): Experiment => ({
	title: "T",
	topic: "Caching",
	summary: "S",
	intro,
	published: "2026-12-09",
	shipped: { release: "Next.js 16", date: "2025-10-21" },
	tags: [],
	level: "Fundamentals",
	sources: [],
	vocabulary: {},
	code: "page.tsx",
	analogy: { place: "bakery", cast: [], mapping: {} },
	steps,
	takeaway: {
		useWhen: {
			text: "Use it when it helps.",
			source: { title: "Docs", url: "https://example.com" },
		},
		notWhen: {
			text: "When not, use the other one.",
			source: { title: "Docs", url: "https://example.com" },
		},
	},
});

const many = (n: number) => Array.from({ length: n }, () => "word").join(" ");

describe("Topic", () => {
	it("must be there and fit on one line of a card", () => {
		const withTopic = (topic: string) => writingProblems({ ...experiment([step({})]), topic });

		expect(withTopic("Partial Prerendering")).toEqual([]);
		expect(withTopic(" ")).toEqual([
			"Topic is empty: name the one feature or idea the Experiment teaches",
		]);
		expect(withTopic("a".repeat(25))).toEqual(["Topic has 25 characters, keep it to 24"]);
	});
});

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

describe("writingProblems", () => {
	it("passes text within every limit", () => {
		expect(writingProblems(experiment([step({})]))).toEqual([]);
	});

	it("reports Step text over 60 words, with the count", () => {
		const text = Array.from({ length: 7 }, () => `${many(9)}.`).join(" ");

		expect(writingProblems(experiment([step({ text })]))).toEqual([
			"Step 1: text has 63 words, keep it to 60",
		]);
	});

	it("reports a sentence over 25 words in the intro, a Step and a notice", () => {
		const long = `${many(26)}.`;
		const problems = writingProblems(experiment([step({ notice: long })], long));

		expect(problems).toHaveLength(2);
		expect(problems[0]).toMatch(/^Intro: a sentence has 26 words/);
		expect(problems[1]).toMatch(/^Step 1 notice: a sentence has 26 words/);
	});

	it("reports a notice of more than 2 sentences", () => {
		expect(writingProblems(experiment([step({ notice: "One. Two. Three." })]))).toEqual([
			"Step 1: notice has 3 sentences, keep it to 2",
		]);
	});

	it("reports a title over 6 words", () => {
		expect(writingProblems(experiment([step({ title: many(7) })]))).toEqual([
			"Step 1: title has 7 words, keep it to 6",
		]);
	});

	it("reports more than 3 new terms, not counting terms an earlier Step introduced", () => {
		const first = step({ text: "Uses `a` and `b`." });
		const second = step({ text: "Uses `a`, `b`, `c`, `d` and `e`." });
		const third = step({ text: "Uses `f`, `g`, `h` and `i`." });

		expect(writingProblems(experiment([first, second, third]))).toEqual([
			"Step 3: introduces 4 new terms (f, g, h, i), keep it to 3",
		]);
	});
});

describe("captionProblems", () => {
	it("passes a short caption", () => {
		expect(captionProblems("Teal is the shell. Olive is the fallback.")).toEqual([]);
	});

	it("reports a long sentence and a caption over 60 words", () => {
		const caption = Array.from({ length: 2 }, () => `${many(31)}.`).join(" ");

		expect(captionProblems(caption)).toEqual([
			`Caption: a sentence has 31 words, keep it to 25: "${many(31)}."`,
			`Caption: a sentence has 31 words, keep it to 25: "${many(31)}."`,
			"Caption has 62 words, keep it to 60",
		]);
	});
});

describe("takeawayProblems", () => {
	const source = { title: "Docs", url: "https://example.com" };

	it("fails a missing Takeaway, or a line with no text", () => {
		expect(takeawayProblems(undefined)).toHaveLength(1);
		expect(
			takeawayProblems({
				useWhen: { text: " ", source },
				notWhen: { text: "Use a queue.", source },
			}),
		).toEqual(["Takeaway useWhen: needs text and a Source"]);
	});

	it("fails a line over the word limit", () => {
		const long = `${Array.from({ length: 20 }, () => "word").join(" ")}. ${Array.from({ length: 15 }, () => "word").join(" ")}.`;
		expect(
			takeawayProblems({ useWhen: { text: "Use it.", source }, notWhen: { text: long, source } }),
		).toEqual(["Takeaway notWhen: has 35 words, keep it to 30"]);
	});
});

describe("predictionProblems", () => {
	const predict = {
		question: "When does it arrive?",
		choices: ["Now", "Later"],
		answer: "Now",
		why: "It never waits.",
	};

	it("passes one Prediction before the last Step", () => {
		expect(predictionProblems([step({ predict }), step({})])).toEqual([]);
	});

	it("fails a second one, one on the last Step, a bad choice count and a stray answer", () => {
		expect(predictionProblems([step({ predict }), step({ predict })])).toEqual([
			"Prediction: 2 Steps ask one, keep it to 1 per Experiment",
		]);
		expect(
			predictionProblems([
				step({}),
				step({ predict: { ...predict, choices: ["Now"], answer: "Soon", why: "" } }),
			]),
		).toEqual([
			"Step 2 prediction: the last Step can't ask, no Step reveals it",
			"Step 2 prediction: has 1 choices, give 2 or 3",
			"Step 2 prediction: the answer must be one of the choices",
			"Step 2 prediction: say why the answer is right",
		]);
	});

	it("fails duplicate choices", () => {
		expect(
			predictionProblems([step({ predict: { ...predict, choices: ["Now", "Now"] } }), step({})]),
		).toEqual(["Step 1 prediction: choices must differ"]);
	});
});
