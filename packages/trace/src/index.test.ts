import { describe, expect, it } from "vite-plus/test";
import { parseTrace, resolveSteps, type Step, standIn, stepIndex } from "./index.ts";

const vocabulary = { "run-started": "Run started", "task-done": "Task done", end: "Run ended" };

const step = (id: string, anchor: string, soFar: string[]): Step => ({
	id,
	title: id,
	text: "",
	anchor,
	lines: [],
	soFar,
});

// Two runs of the same command: the second starts at 1,000 ms.
const trace = parseTrace(
	{
		events: [
			{ type: "run-started", t: 0, data: {} },
			{ type: "task-done", t: 400, data: {} },
			{ type: "end", t: 500, data: {} },
			{ type: "run-started", t: 1000, data: {} },
			{ type: "task-done", t: 1040, data: {} },
		],
	},
	vocabulary,
);

describe("resolveSteps", () => {
	it("gives each Step its index, so a drawing never has to match titles", () => {
		const steps = [step("cold", "task-done", []), step("ended", "end", [])];

		const resolved = resolveSteps(steps, trace, vocabulary);

		expect(resolved.map((s) => [s.id, s.index, s.at])).toEqual([
			["cold", 0, 1],
			["ended", 1, 2],
		]);
	});

	it("times So far values from the recording's start by default", () => {
		const steps = [step("second", "run-started", ["run-started"])];

		const [resolved] = resolveSteps(steps, trace, vocabulary);

		expect(resolved?.values).toEqual([{ type: "run-started", label: "Run started", t: 0 }]);
	});

	it("times each So far value from the start of its own run when the Experiment names one", () => {
		const runs = parseTrace(
			{
				events: [
					{ type: "run-started", t: 0, data: {} },
					{ type: "task-done", t: 400, data: {} },
					{ type: "run-started", t: 1000, data: {} },
					{ type: "end", t: 1040, data: {} },
				],
			},
			vocabulary,
		);
		const steps = [step("end", "end", ["task-done", "end"])];

		const [resolved] = resolveSteps(steps, runs, vocabulary, "run-started");

		expect(resolved?.values.map((v) => v.t)).toEqual([400, 40]);
	});
});

describe("stepIndex", () => {
	it("finds a Step's position by its id", () => {
		expect(stepIndex([{ id: "shell" }, { id: "hole" }], "hole")).toBe(1);
	});

	it("fails loudly on an id no Step has", () => {
		expect(() => stepIndex([{ id: "shell" }], "hloe")).toThrow('no Step has the id "hloe"');
	});
});

describe("standIn", () => {
	it("reads the chosen wait and the service it plays from the comment", () => {
		expect(standIn("\t\tawait wait(600); // stands in for an email service")).toEqual({
			ms: 600,
			service: "an email service",
		});
		expect(
			standIn("await new Promise((r) => setTimeout(r, 500)); // stands in for a database query."),
		).toEqual({
			ms: 500,
			service: "a database query",
		});
	});

	it("leaves lines without the comment alone", () => {
		expect(standIn("await wait(600);")).toBeUndefined();
		expect(standIn('const label = "stands in for nothing";')).toBeUndefined();
	});
});
