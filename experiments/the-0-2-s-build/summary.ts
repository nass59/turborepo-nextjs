// Pure helpers for record.ts: reading a Turborepo Run Summary and turning it into Trace events.
import type { TraceEvent } from "@workspace/trace";
import { z } from "zod";

/** The parts of a Run Summary (`turbo run --summarize`) the Trace is made from. */
const summarySchema = z.object({
	execution: z.object({ cached: z.number(), attempted: z.number() }),
	tasks: z.array(
		z.object({
			taskId: z.string(),
			hash: z.string(),
			logFile: z.string(),
			cache: z.object({
				status: z.enum(["HIT", "MISS"]),
				source: z.enum(["LOCAL", "REMOTE"]).optional(),
				timeSaved: z.number(),
			}),
			execution: z.object({ startTime: z.number(), endTime: z.number() }),
		}),
	),
});

export type Summary = z.infer<typeof summarySchema>;

/** Parse a Run Summary file, failing loudly if turbo changed its shape. */
export function parseSummary(text: string): Summary {
	return summarySchema.parse(JSON.parse(text));
}

const HIT_TYPE = { LOCAL: "cache-hit-local", REMOTE: "cache-hit-remote" } as const;

/** The Trace event type for one task's cache result. */
function cacheType({ status, source }: Summary["tasks"][number]["cache"]) {
	if (status === "MISS") {
		return "cache-miss";
	}

	return HIT_TYPE[source ?? "LOCAL"];
}

/**
 * One event per task, timed from `t0`, with the last line of its log; then the run's end event.
 * `logOf` reads a task's log file, so the mapping stays pure. O(n) in tasks.
 */
export function summaryEvents(
	summary: Summary,
	run: { n: number; machine: string; t0: number; end: number; ms: number },
	logOf: (logFile: string) => string,
): TraceEvent[] {
	const tasks = summary.tasks.map((task) => ({
		type: cacheType(task.cache),
		t: task.execution.startTime - run.t0,
		data: {
			task: task.taskId,
			hash: task.hash,
			ms: task.execution.endTime - task.execution.startTime,
			saved: task.cache.timeSaved,
			log: logOf(task.logFile).trim().split("\n").at(-1) ?? "",
		},
	}));
	const { cached, attempted } = summary.execution;
	const end = {
		type: cached === attempted ? "full-turbo" : "run-finished",
		t: run.end,
		data: { run: run.n, machine: run.machine, ms: run.ms, cached, attempted },
	};

	return [...tasks, end];
}

/**
 * One `not-scheduled` event per task in `all` that is missing from `scheduled`: what `--affected`
 * left out of a run because the branch changed nothing it builds from. O(n) in tasks.
 */
export function notScheduled(
	all: string[],
	scheduled: string[],
	at: { run: number; t: number },
): TraceEvent[] {
	const ran = new Set(scheduled);

	return all
		.filter((task) => !ran.has(task))
		.map((task) => ({ type: "not-scheduled", t: at.t, data: { task, run: at.run } }));
}
