import { describe, expect, it } from "vite-plus/test";
import { type Visit, visitsEvents } from "./events.ts";

const visit: Visit = {
	link: "prefetch",
	shown: 1000,
	clicked: 4000,
	rendered: [
		{ part: "prefetch", t: 1020 },
		{ part: "navigation", t: 4010 },
	],
	downloaded: { shell: 1010.04, prefetch: 1630 },
	onScreen: { shell: 4015, prefetch: 4015, navigation: 4620 },
};

const later: Visit = {
	link: "navigation",
	shown: 6000,
	clicked: 9000,
	rendered: [],
	downloaded: { shell: 6010, prefetch: 6620, navigation: 6620 },
	onScreen: { shell: 9015, prefetch: 9015, navigation: 9015 },
};

const arrivals = (v: Visit) =>
	visitsEvents([v])
		.filter((e) => e.type === "arrived")
		.map((e) => [e.data.part, e.data.beforeClick, e.t]);

describe("visitsEvents", () => {
	it("orders a visit's events and times them from the home page being shown, to a tenth of a ms", () => {
		const events = visitsEvents([visit]);

		expect(events.map((e) => [e.type, e.data.part, e.t])).toEqual([
			["shown", undefined, 0],
			["arrived", "shell", 10],
			["rendered", "prefetch", 20],
			["arrived", "prefetch", 630],
			["clicked", undefined, 3000],
			["rendered", "navigation", 3010],
			["arrived", "navigation", 3620],
		]);
	});

	it("names the link on every event", () => {
		const links = visitsEvents([visit]).map((e) => e.data.link);

		expect(new Set(links)).toEqual(new Set(["prefetch"]));
	});

	it("times a part from its download before the click, and from the screen after it", () => {
		expect(arrivals(visit)).toEqual([
			["shell", true, 10],
			["prefetch", true, 630],
			["navigation", false, 3620],
		]);
	});

	it("counts a download that ended after the click as after it", () => {
		const downloaded = { shell: 1010, prefetch: 4005 };
		const onScreen = { shell: 4015, prefetch: 4030, navigation: 4620 };

		expect(arrivals({ ...visit, downloaded, onScreen })[1]).toEqual(["prefetch", false, 3030]);
	});

	it("puts the visits one after the other on one clock", () => {
		const events = visitsEvents([visit, later]);

		expect(events.filter((e) => e.type === "shown").map((e) => [e.data.link, e.t])).toEqual([
			["prefetch", 0],
			["navigation", 5000],
		]);
	});

	it("throws when a part never reaches the screen", () => {
		const onScreen = { shell: 4015, prefetch: 4015 };

		expect(() => visitsEvents([{ ...visit, onScreen }])).toThrow(
			'prefetch="prefetch": the navigation part never arrived',
		);
	});

	it("throws when a part downloaded before the click is missing from the new page's first view", () => {
		const onScreen = { ...visit.onScreen, prefetch: 4600 };

		expect(() => visitsEvents([{ ...visit, onScreen }])).toThrow(
			'prefetch="prefetch": the prefetch part was downloaded before the click but shown 585 ms after the page',
		);
	});
});
