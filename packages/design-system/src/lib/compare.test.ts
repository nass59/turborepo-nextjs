import { describe, expect, it } from "vite-plus/test";
import { compare } from "@workspace/design-system/lib/compare";

const newLines = (before: string, after: string) =>
	compare(before, after)
		.filter(({ isNew }) => isNew)
		.map(({ text }) => text);

describe("compare", () => {
	it("keeps every line of the second file, in order and as written", () => {
		const after = "function press() {\n\tguess();\n\n\tsave();\n}\n";

		expect(compare("function press() {\n\tsave();\n}\n", after).map(({ text }) => text)).toEqual([
			"function press() {",
			"\tguess();",
			"",
			"\tsave();",
			"}",
		]);
	});

	it("finds nothing new in the same file", () => {
		expect(newLines("a\nb\na", "a\nb\na")).toEqual([]);
	});

	it("marks the lines added and the lines changed", () => {
		expect(newLines("first\nold\nlast", "first\nadded\nchanged\nlast\nend")).toEqual([
			"added",
			"changed",
			"end",
		]);
	});

	it("doesn't mark a line that only moved to the right", () => {
		expect(newLines("save();", "start(() => {\n\tsave();\n});")).toEqual(["start(() => {", "});"]);
	});

	it("marks a line that comes back one time more than before", () => {
		expect(newLines("a\n}", "a\n}\nb\n}")).toHaveLength(2);
	});

	it("marks nothing for a line that is only gone", () => {
		expect(newLines("a\ngone\nb", "a\nb")).toEqual([]);
	});

	it("doesn't lose its place when a gone line comes back later", () => {
		expect(newLines("x\na\nb\nc", "a\nb\nc\nx")).toEqual(["x"]);
	});
});
