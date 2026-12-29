import { describe, expect, it } from "vite-plus/test";
import { AIR_ROUTES, directFrom, flightMinutes, ISLANDS } from "@/lib/islands";

const names = (slug: Parameters<typeof directFrom>[0]) => directFrom(slug).map(({ name }) => name);

describe("directFrom", () => {
	it("follows an Air route in both directions", () => {
		expect(names("montalba")).toContain("Cocorane");
		expect(names("cocorane")).toContain("Montalba");
	});

	it("reaches every other Island from the airline's base", () => {
		expect(directFrom("maravelle")).toHaveLength(ISLANDS.length - 1);
	});

	it("leaves out the Island itself", () => {
		expect(names("isla-perdida")).toEqual(["Maravelle"]);
	});
});

describe("AIR_ROUTES", () => {
	it("holds each pair once, whatever its order", () => {
		const pairs = AIR_ROUTES.map((pair) => [...pair].sort().join());

		expect(new Set(pairs).size).toBe(pairs.length);
	});
});

describe("flightMinutes", () => {
	it("is the same in both directions", () => {
		for (const [from, to] of AIR_ROUTES) {
			expect(flightMinutes(from, to)).toBe(flightMinutes(to, from));
		}
	});

	it("takes longer to go further", () => {
		expect(flightMinutes("maravelle", "brisa-cay")).toBe(20);
		expect(flightMinutes("maravelle", "isla-perdida")).toBe(30);
	});
});
