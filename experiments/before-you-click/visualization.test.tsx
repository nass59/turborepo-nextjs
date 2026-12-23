import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { STAGES, type Stage } from "./events.ts";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { stepAt, story, TRIPS } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;
const recordings = [
	{ name: "the Reference Trace", recording: referenceTrace },
	{ name: "the second recording", recording: secondRun },
];
type Recording = typeof referenceTrace;

function at(id: string, recording: unknown = referenceTrace) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary).at(stepAt(id));

	if (!step) {
		throw new Error(`no Step "${id}"`);
	}

	return { trace, step, vocabulary };
}

const draw = (id: string, recording?: unknown) =>
	renderToStaticMarkup(<Visualization {...at(id, recording)} />);

function room(id: string, link: Stage, recording?: unknown) {
	const found = story(at(id, recording)).rooms.find((r) => r.link === link);

	if (!found) {
		throw new Error(`no room for the "${link}" link`);
	}

	return found;
}

/** One event of one link's visit, found as the recorder wrote it. */
function eventOf(recording: Recording, type: string, link: Stage, part?: Stage) {
	const event = recording.events.find(
		(e) => e.type === type && e.data.link === link && (!part || e.data.part === part),
	);

	if (!event) {
		throw new Error(`no "${type}" event for the "${link}" link`);
	}

	return event;
}

const msAfterClick = (recording: Recording, link: Stage, part: Stage) =>
	Math.round(eventOf(recording, "arrived", link, part).t - eventOf(recording, "clicked", link).t);

describe.each(recordings)("hotel rooms: $name", ({ recording }) => {
	it("shows nothing loaded at the first Step", () => {
		for (const link of STAGES) {
			expect(room("parts", link, recording).parts).toEqual({
				shell: "absent",
				prefetch: "absent",
				navigation: "absent",
			});
		}
	});

	it('has only the shell in the "shell" room before the click, with signs for the rest', () => {
		expect(room("shell", "shell", recording)).toMatchObject({
			parts: { shell: "here", prefetch: "waiting", navigation: "waiting" },
			guest: false,
		});
	});

	it.each([
		{ id: "click", link: "shell" },
		{ id: "prefetch", link: "prefetch" },
		{ id: "navigation", link: "navigation" },
	] as const)('times only the parts that missed the click at Step "$id"', ({ id, link }) => {
		const { parts, late, guest, focus } = room(id, link, recording);
		const missed = STAGES.filter(
			(part) => !eventOf(recording, "arrived", link, part).data.beforeClick,
		);

		expect({ guest, focus }).toEqual({ guest: true, focus: true });
		expect(parts).toEqual({ shell: "here", prefetch: "here", navigation: "here" });
		expect(late).toEqual(missed.map((part) => ({ part, ms: msAfterClick(recording, link, part) })));

		const html = draw(id, recording);

		for (const part of missed) {
			expect(html).toContain(`${msAfterClick(recording, link, part)} ms after the click`);
		}
	});

	it("counts the parts rendered before each click: 0, 1 and 2", () => {
		const { rooms, readout } = story(at("cost", recording));

		expect(rooms.map((r) => r.renderedEarly)).toEqual([0, 1, 2]);
		expect(readout).toContain("0, 1, 2");
	});

	it("shows each room as it was before the click at the last Step", () => {
		for (const link of STAGES) {
			const { parts, guest, late } = room("cost", link, recording);

			for (const part of STAGES) {
				const { beforeClick } = eventOf(recording, "arrived", link, part).data;

				expect(parts[part]).toBe(beforeClick ? "here" : "waiting");
			}

			expect({ guest, late }).toEqual({ guest: false, late: [] });
		}
	});

	it("never shows how long before a click a part arrived, which only times the recorder's wait", () => {
		const html = steps.map((s) => draw(s.id, recording)).join("");

		for (const link of STAGES) {
			for (const part of STAGES) {
				const ms = msAfterClick(recording, link, part);

				if (ms < 0) {
					expect(html).not.toContain(`${-ms} ms`);
				}
			}
		}
	});
});

describe("hotel rooms", () => {
	it("reads the link's own visit, not the first event of the Step's type", () => {
		const { step, trace } = at("navigation");

		expect(trace.events[step.at]?.data.link).toBe("shell");
		expect(story(at("navigation")).readout).toContain('"navigation"');
	});

	it("names the rooms after the trips the Demo's links lead to", () => {
		const page = readFileSync(join(import.meta.dirname, "demo/app/page.tsx"), "utf8");

		for (const link of STAGES) {
			expect(page).toMatch(
				new RegExp(`href="/${TRIPS[link].toLowerCase()}" prefetch="${link}">\\s*${TRIPS[link]}`),
			);
		}
	});

	it("keeps the Prediction's answer back until the next Step", () => {
		for (const id of ["parts", "shell", "click", "prefetch"]) {
			const { rooms, words, behind } = story(at(id));
			const last = rooms.find((r) => r.link === "navigation");

			expect(last?.parts.navigation).toBe("absent");
			expect(words.scene).not.toContain(TRIPS.navigation);
			expect(behind.filter((row) => row.from <= stepAt(id)).map((row) => row.scene)).not.toContain(
				"Dinner, Japan room",
			);
		}
	});

	it("moves nothing under reduced motion", () => {
		const html = draw("click");
		const moving = [...html.matchAll(/<(\w+)([^>]*transition:[^>]*)>/g)];

		expect(moving.length).toBeGreaterThan(0);

		for (const [, , attributes] of moving) {
			expect(attributes).toContain("motion-reduce:transition-none!");
		}

		expect(html).not.toContain("<animate");
	});

	it("reads out only the current Step's speech bubble", () => {
		const html = draw("parts");

		expect(html.match(/<p aria-hidden="false"/g)).toHaveLength(1);
		expect(html.match(/<p aria-hidden="true"/g)?.length).toBeGreaterThan(0);
	});
});
