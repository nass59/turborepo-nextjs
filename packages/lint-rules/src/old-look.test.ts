import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { exactly, OLD_LOOK, oldLookProblems } from "./old-look.ts";

const root = join(import.meta.dirname, "../../..");
const files = ["package.json", "turbo.json"];

describe("the list of old files", () => {
	// The lint config checks the list itself each time it loads, so it is not checked again here.
	it("holds each file once", () => {
		expect(new Set(OLD_LOOK).size).toBe(OLD_LOOK.length);
	});

	it("can't grow", () => {
		expect(oldLookProblems(root, files, 1)).toEqual([expect.stringContaining("more than 1")]);
	});

	it("asks for a lower count when a file leaves, so it can't come back", () => {
		expect(oldLookProblems(root, files, 3)).toEqual([
			expect.stringContaining("OLD_LOOK_COUNT to 2"),
		]);
	});

	it("names a file that no longer exists", () => {
		expect(oldLookProblems(root, ["nope.tsx"], 1)).toEqual([expect.stringContaining("nope.tsx")]);
	});
});

describe("exactly", () => {
	it("keeps a glob's stars and takes the brackets of a folder literally", () => {
		expect(exactly("app/(site)/[step]/**")).toBe("app/\\(site\\)/\\[step\\]/**");
	});
});
