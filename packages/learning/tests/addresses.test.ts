import { describe, expect, it } from "vite-plus/test";
import { hasChapter, isInStory } from "../src/addresses";
import { sourceUrl } from "../src/docs";

describe("the pages of a Chapter", () => {
	it("takes every page under an address that ends with a star", () => {
		expect(hasChapter("island-pages", "/islands/soleya")).toBe(true);
		expect(hasChapter("island-pages", "/islands")).toBe(false);
	});

	it("takes the home page alone, not the pages under it", () => {
		expect(hasChapter("map", "/")).toBe(true);
		expect(hasChapter("map", "/about")).toBe(false);
	});

	it("knows the pages without a Chapter", () => {
		expect(isInStory("/islands/soleya")).toBe(true);
		expect(isInStory("/baggage")).toBe(false);
	});
});

it("links to the lines of a file, even with brackets in its path", () => {
	const url = sourceUrl({
		commit: "94f3c28",
		path: "app/islands/[slug]/page.tsx",
		lines: [16, 18],
	});

	expect(url).toMatch(/\/blob\/94f3c28\/app\/islands\/%5Bslug%5D\/page\.tsx#L16-L18$/);
});
