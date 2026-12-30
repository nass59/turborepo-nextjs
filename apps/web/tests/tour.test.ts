import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import {
	FIRST_STOP,
	isTour,
	logoOpacity,
	stopAfterSwipe,
	TOUR,
} from "@/components/archipelago/tour";
import { ISLANDS } from "@/lib/islands";

describe("the tour of the Islands on a phone", () => {
	it("stops at every Island once, from west to east", () => {
		expect(TOUR.toString()).toBe("montalba,cocorane,maravelle,isla-perdida,brisa-cay,soleya");
		expect(TOUR).toHaveLength(ISLANDS.length);
		expect(TOUR).toContain(FIRST_STOP);
	});

	it.each([
		{ swipe: "a slow one, a quarter of the way", from: 2, stop: 2.25, speed: 0, ends: 3 },
		{ swipe: "a slow one, back west", from: 2, stop: 1.7, speed: 0, ends: 1 },
		{ swipe: "a hesitation", from: 2, stop: 2.1, speed: 0, ends: 2 },
		{ swipe: "a short, fast one", from: 2, stop: 2.08, speed: 2, ends: 3 },
		{ swipe: "a very fast one", from: 2, stop: 2.6, speed: 12, ends: 3 },
		{ swipe: "one taken back", from: 2, stop: 2.3, speed: -1, ends: 2 },
		{ swipe: "one past the last Island", from: 5, stop: 5.2, speed: 4, ends: 5 },
		{ swipe: "one before the first Island", from: 0, stop: -0.2, speed: -4, ends: 0 },
	])("ends $swipe at stop $ends", ({ from, stop, speed, ends }) => {
		expect(stopAfterSwipe(from, stop, speed)).toBe(ends);
	});

	it("is for narrow screens only, up to the limit of the style sheet", () => {
		const styles = readFileSync("components/archipelago/archipelago.module.css", "utf8");

		expect(styles).toContain("@container (max-aspect-ratio: 65 / 100)");
		expect(isTour(520, 800), "exactly 65 / 100").toBe(true);
		expect(isTour(521, 800)).toBe(false);
	});

	it("shows a Logo at its stop, and none between two", () => {
		expect(logoOpacity(3)).toBe(1);
		expect(logoOpacity(3.5)).toBe(0);
	});
});
