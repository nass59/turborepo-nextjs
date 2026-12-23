import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTrace, type Trace } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import { type Transition, type Visit, visitEvents, vocabulary } from "./events.ts";

const flight: Transition = {
	called: 190,
	captured: { t: 200.04, path: "/" },
	rendered: { t: 210.06, path: "/photo" },
	started: { t: 220, path: "/photo" },
	finished: { t: 470, path: "/photo" },
	photoAnimated: true,
};

const visit: Visit = {
	shown: { t: 100, path: "/" },
	clicked: 180,
	left: 1500,
	back: { t: 1520, path: "/" },
	transitions: [flight],
};

const backData = (v: Visit) => visitEvents(v).at(-1)?.data;

describe("visitEvents", () => {
	it("orders the events and times them from the gallery being shown, to a tenth of a ms", () => {
		const events = visitEvents(visit);

		expect(events.map((e) => [e.type, e.t])).toEqual([
			["shown", 0],
			["captured", 100],
			["rendered", 110.1],
			["started", 120],
			["finished", 370],
			["back", 1420],
		]);
	});

	it("says whether the photo itself animated, not only the page", () => {
		const events = visitEvents({ ...visit, transitions: [{ ...flight, photoAnimated: false }] });

		expect(events.find((e) => e.type === "started")?.data).toEqual({
			path: "/photo",
			photoAnimated: false,
		});
	});

	it("records a Back with no transition", () => {
		expect(backData(visit)).toEqual({ path: "/", transition: false, photoAnimated: false });
	});

	it("records a Back with a transition", () => {
		const transitions = [flight, { ...flight, called: 1510 }];

		expect(backData({ ...visit, transitions })).toEqual({
			path: "/",
			transition: true,
			photoAnimated: true,
		});
	});

	it("ignores a transition from the page load", () => {
		const transitions = [{ ...flight, called: 50 }, flight];

		expect(visitEvents({ ...visit, transitions })).toEqual(visitEvents(visit));
	});

	it("throws when the click starts no transition", () => {
		const transitions = [{ ...flight, called: 50 }];

		expect(() => visitEvents({ ...visit, transitions })).toThrow("the click started 0 transitions");
	});

	it("throws when the click starts more than one transition", () => {
		const transitions = [flight, flight];

		expect(() => visitEvents({ ...visit, transitions })).toThrow("the click started 2 transitions");
	});

	it.each(["captured", "rendered", "started", "finished"] as const)(
		"throws when the transition never reaches %s",
		(stage) => {
			const { [stage]: _, ...rest } = flight;
			const transitions = [{ ...rest, error: "AbortError: skipped" }];

			expect(() => visitEvents({ ...visit, transitions })).toThrow(
				`the transition never reached "${stage}": AbortError: skipped`,
			);
		},
	);
});

describe("the recordings", () => {
	const read = (file: string): Trace =>
		parseTrace(JSON.parse(readFileSync(join(import.meta.dirname, file), "utf8")), vocabulary);
	const data = (trace: Trace) => trace.events.map((e) => ({ type: e.type, data: e.data }));

	it("holds every event once, in order", () => {
		const types = read("reference-trace.json").events.map((e) => e.type);

		expect(types).toEqual(Object.keys(vocabulary));
	});

	it("shows the photo flying on the click but not on Back", () => {
		const events = read("fixtures/second-run.json").events;

		expect(events.find((e) => e.type === "started")?.data).toMatchObject({ photoAnimated: true });
		expect(events.at(-1)?.data).toEqual({ path: "/", transition: false, photoAnimated: false });
	});

	it("shows the same behaviour in both runs, whatever the timings", () => {
		expect(data(read("reference-trace.json"))).toEqual(data(read("fixtures/second-run.json")));
	});
});
