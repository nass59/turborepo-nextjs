import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";

// The site's colours (ADR 0020), read from the CSS the site ships.
const css = readFileSync(
	new URL("../../design-system/src/styles/purpose.css", import.meta.url),
	"utf8",
);

/** The colours one selector gives, by name. */
function coloursOf(selector: string) {
	const start = css.indexOf(`\n${selector} {`);
	const block = css.slice(start, css.indexOf("}", start));

	return Object.fromEntries(
		[...block.matchAll(/--([a-z-]+): (#[0-9a-f]{6});/g)].map((match) => [match[1], match[2]]),
	);
}

/** WCAG's relative luminance of a #rrggbb colour. */
function luminance(hex: string) {
	const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
		const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;

		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a = "", b = "") {
	const [dark = 0, light = 0] = [luminance(a), luminance(b)].sort((x, y) => x - y);

	return (light + 0.05) / (dark + 0.05);
}

const light = coloursOf(":root");

describe.each([
	{ look: "light", colours: light },
	{ look: "dark", colours: coloursOf(".dark") },
])("the colours in $look", ({ colours }) => {
	it("give every name a value", () => {
		expect(Object.keys(colours)).toHaveLength(29);
		expect(Object.keys(colours)).toEqual(Object.keys(light));
	});

	it.each(["page", "surface", "soft"])("are readable as text on %s", (background) => {
		for (const name of ["text", "quiet", "waiting", "confirmed", "refused"]) {
			expect(contrast(colours[name], colours[background]), name).toBeGreaterThanOrEqual(4.5);
		}

		expect(contrast(colours.focus, colours[background]), "focus").toBeGreaterThanOrEqual(3);
	});

	it("are readable on an Island's own colour", () => {
		expect(contrast(colours["on-field"], colours.field)).toBeGreaterThanOrEqual(4.5);
	});

	it("are readable on what can be pressed", () => {
		expect(contrast(colours["on-action"], colours.action)).toBeGreaterThanOrEqual(4.5);
	});

	it("tell waiting, confirmed and refused apart, and keep the pressable colour for itself", () => {
		const { waiting, confirmed, refused, action } = colours;

		expect(new Set([waiting, confirmed, refused, action]).size).toBe(4);
	});
});

describe("each Island's own colour", () => {
	const islands = readFileSync(
		new URL("../../../apps/web/app/islands.css", import.meta.url),
		"utf8",
	);

	it("is readable under text", () => {
		const fields = [...islands.matchAll(/--field: (#[0-9a-f]{6});/g)].map((match) => match[1]);

		expect(fields.length).toBeGreaterThan(0);

		for (const field of fields) {
			expect(contrast(light["on-field"], field), field).toBeGreaterThanOrEqual(4.5);
		}
	});
});
