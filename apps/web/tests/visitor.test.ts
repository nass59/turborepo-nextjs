import { describe, expect, it } from "vite-plus/test";
import { isFinished, parseVisitor, reachStep, toggleBookmark } from "@/lib/visitor";

const none = { progress: {}, bookmarks: [] };

describe("Visitor", () => {
	it("keeps the highest Step reached per Experiment", () => {
		let visitor = reachStep(none, "a", 3);
		visitor = reachStep(visitor, "a", 1);
		visitor = reachStep(visitor, "b", 2);
		expect(visitor.progress).toEqual({ a: 3, b: 2 });
	});

	it("bookmarks and un-bookmarks an Experiment", () => {
		const on = toggleBookmark(none, "a");
		expect(on.bookmarks).toEqual(["a"]);
		expect(toggleBookmark(on, "a").bookmarks).toEqual([]);
	});

	it("reads back what it stored", () => {
		const visitor = toggleBookmark(reachStep(none, "a", 4), "b");
		expect(parseVisitor(JSON.stringify(visitor))).toEqual(visitor);
	});

	it("counts an Experiment Finished once its last Step is reached", () => {
		const e = { slug: "a", steps: ["one", "two", "three"] };
		expect(isFinished(none, e)).toBe(false);
		expect(isFinished(reachStep(none, "a", 2), e)).toBe(false);
		expect(isFinished(reachStep(none, "a", 3), e)).toBe(true);
	});

	it("starts empty on missing or broken data", () => {
		expect(parseVisitor(null)).toEqual(none);
		expect(parseVisitor("{not json")).toEqual(none);
		expect(parseVisitor('{"progress":{"a":"x","b":0,"c":2},"bookmarks":["a",1]}')).toEqual({
			progress: { c: 2 },
			bookmarks: ["a"],
		});
	});
});
