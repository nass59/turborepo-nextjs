import { describe, expect, it } from "vite-plus/test";
import { notScheduled, parseSummary, summaryEvents } from "./summary.ts";

// A trimmed Run Summary, as `turbo run build --summarize` writes it.
const task = (taskId: string, status: "HIT" | "MISS", source?: "LOCAL" | "REMOTE") => ({
	taskId,
	hash: `${taskId}-hash`,
	logFile: `${taskId}.log`,
	cache: { status, source, timeSaved: status === "HIT" ? 1200 : 0 },
	execution: { startTime: 10_100, endTime: 10_150 },
});
const summary = (tasks: ReturnType<typeof task>[], cached: number) =>
	JSON.stringify({ execution: { cached, attempted: tasks.length }, tasks });
const run = { n: 2, machine: "laptop", t0: 10_000, end: 200, ms: 60 };
const logOf = (file: string) => `building ${file}\nbuilt ${file}\n`;

describe("parseSummary", () => {
	it("fails loudly when turbo's Run Summary changes shape", () => {
		const broken = JSON.stringify({ execution: {}, tasks: [{ taskId: "x" }] });

		expect(() => parseSummary(broken)).toThrow();
	});
});

describe("summaryEvents", () => {
	it("turns a miss and a local hit into events timed from the first run", () => {
		const parsed = parseSummary(summary([task("ui", "MISS"), task("web", "HIT", "LOCAL")], 1));

		const events = summaryEvents(parsed, run, logOf);

		expect(events.map((e) => e.type)).toEqual(["cache-miss", "cache-hit-local", "run-finished"]);
		expect(events[0]).toMatchObject({ t: 100, data: { task: "ui", ms: 50, log: "built ui.log" } });
	});

	it("calls a run where every task hit FULL TURBO, and keeps where each hit came from", () => {
		const parsed = parseSummary(summary([task("ui", "HIT", "REMOTE")], 1));

		const events = summaryEvents(parsed, run, logOf);

		expect(events.map((e) => e.type)).toEqual(["cache-hit-remote", "full-turbo"]);
		expect(events.at(-1)).toMatchObject({ t: 200, data: { run: 2, ms: 60, cached: 1 } });
	});
});

describe("notScheduled", () => {
	it("names each task of the full build that a run left out, at the run's end", () => {
		const events = notScheduled(["ui", "docs", "web"], ["web", "ui"], { run: 4, t: 300 });

		expect(events).toEqual([{ type: "not-scheduled", t: 300, data: { task: "docs", run: 4 } }]);
	});

	it("leaves nothing out when a run scheduled every task", () => {
		expect(notScheduled(["ui", "web"], ["web", "ui"], { run: 2, t: 0 })).toEqual([]);
	});
});
