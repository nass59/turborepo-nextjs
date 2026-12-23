import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTrace, type Trace } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import { type Stage, type Visit, visitsEvents, vocabulary } from "./events.ts";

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

describe("the recordings", () => {
	const read = (file: string): Trace =>
		parseTrace(JSON.parse(readFileSync(join(import.meta.dirname, file), "utf8")), vocabulary);
	const ofLink = (trace: Trace, link: Stage) => trace.events.filter((e) => e.data.link === link);
	const reference = read("reference-trace.json");
	const second = read("fixtures/second-run.json");

	// The server starts two parts at once, so which one it logs first is chance.
	const unordered = (trace: Trace) =>
		trace.events.map((e) => JSON.stringify([e.type, e.data])).sort();

	it("visits the links one after the other", () => {
		const shown = reference.events.filter((e) => e.type === "shown").map((e) => e.data.link);

		expect(shown).toEqual(["shell", "prefetch", "navigation"]);
	});

	it.each<[Stage, Stage[]]>([
		["shell", ["shell"]],
		["prefetch", ["shell", "prefetch"]],
		["navigation", ["shell", "prefetch", "navigation"]],
	])('loads for prefetch="%s", before the click: %j', (link, expected) => {
		const early = ofLink(second, link).filter((e) => e.type === "arrived" && e.data.beforeClick);

		expect(early.map((e) => e.data.part).sort()).toEqual([...expected].sort());
	});

	it.each<[Stage, Stage[], Stage[]]>([
		["shell", [], ["navigation", "prefetch"]],
		["prefetch", ["prefetch"], ["navigation"]],
		["navigation", ["navigation", "prefetch"], []],
	])('renders for prefetch="%s", before the click: %j, after it: %j', (link, before, after) => {
		const events = ofLink(second, link);
		const click = events.findIndex((e) => e.type === "clicked");
		const rendered = (some: Trace["events"]) =>
			some
				.filter((e) => e.type === "rendered")
				.map((e) => e.data.part)
				.sort();

		expect(rendered(events.slice(0, click))).toEqual(before);
		expect(rendered(events.slice(click))).toEqual(after);
	});

	it("shows the same behaviour in both runs, whatever the timings", () => {
		expect(unordered(reference)).toEqual(unordered(second));
	});
});
