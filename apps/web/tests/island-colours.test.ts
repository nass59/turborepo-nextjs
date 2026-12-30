import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { FIELDS } from "@/components/archipelago/fields";
import { ISLANDS } from "@/lib/islands";

const css = readFileSync(
	new URL("../components/island-colours.module.css", import.meta.url),
	"utf8",
);

function colourOf(selector: string, name: string) {
	const start = css.indexOf(`\n${selector} {`);
	const block = css.slice(start, css.indexOf("}", start));

	return new RegExp(`${name}: (#[0-9a-f]{6});`).exec(block)?.[1] ?? "";
}

/** WCAG's relative luminance of a #rrggbb colour. */
function luminance(hex: string) {
	const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
		const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;

		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
	const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);

	return (light + 0.05) / (dark + 0.05);
}

describe.each(ISLANDS)("the colours of $name", ({ slug }) => {
	it.each([
		{ look: "day", selector: `.${slug}` },
		{ look: "night", selector: `:global(.dark) .${slug}` },
	] as const)("are readable by $look, and the same on the map", ({ look, selector }) => {
		const field = colourOf(selector, "--field");

		expect(contrast(field, colourOf(selector, "--on-field"))).toBeGreaterThanOrEqual(4.5);
		expect(FIELDS[slug][look]).toBe(field);
	});

	it("give the header the text colour of the page", () => {
		const isLight = colourOf(`.${slug}`, "--on-field") === "#fff8e7";

		expect(css.includes(`body:has(.${slug}:not(.card)) header`)).toBe(isLight);
	});
});
