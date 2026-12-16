import { describe, expect, it } from "vite-plus/test";
import { type Look, type Looks, rehearsalEvents } from "./rehearsal.ts";

function displayOf(path: string, note: string | null): string | null {
	if (note === null) {
		return null;
	}

	return path === "/" ? "block" : "none";
}

const look = (t: number, path: string, note: string | null, seconds: number | null): Look => ({
	t,
	path,
	note,
	seconds,
	display: displayOf(path, note),
});
const looks: Looks = {
	shown: look(1000, "/", "", 0),
	typed: look(1040, "/", "Line two", 0),
	hidden: look(3080, "/cast", "Line two", 2),
	restored: look(5120, "/", "Line two", 2),
	ticked: look(6130, "/", "Line two", 3),
};
const marks = { started: [1000.2, 5100.4], stopped: [3060.7] };

describe("rehearsalEvents", () => {
	it("times the rehearsal from the Effect's first setup, hiding and showing on its marks", () => {
		const events = rehearsalEvents(looks, marks);

		expect(events.map((e) => [e.type, e.t])).toEqual([
			["shown", 0],
			["typed", 39.8],
			["hidden", 2060.5],
			["restored", 4100.2],
			["ticked", 5129.8],
		]);
		expect(events[2]?.data).toEqual({
			path: "/cast",
			note: "Line two",
			seconds: 2,
			display: "none",
		});
	});

	it("fails loudly when the Effect never ran its cleanup", () => {
		expect(() => rehearsalEvents(looks, { started: [1000, 5100], stopped: [] })).toThrow(
			"too few times",
		);
	});

	it("fails loudly when the page mounted more often than the rehearsal visited it", () => {
		const remounted = { started: [1000, 1001, 5100], stopped: [1000.5, 3060] };

		expect(() => rehearsalEvents(looks, remounted)).toThrow("too many times");
	});
});
