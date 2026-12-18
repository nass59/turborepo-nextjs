"use client";

import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import { ms } from "./story";

const STATUS: Record<string, { label: string; tone: string }> = {
	"cache-miss": { label: "built", tone: "border-(--ws-built-line) bg-(--ws-built)/25" },
	"cache-hit-local": { label: "local hit", tone: "border-(--ws-local) bg-(--ws-local)/15" },
	"cache-hit-remote": { label: "remote hit", tone: "border-(--ws-remote) bg-(--ws-remote)/15" },
	"not-scheduled": { label: "skipped", tone: "border-dashed border-border text-muted-foreground" },
};

type Run = {
	n: number;
	machine: string;
	command: string;
	ms?: number;
	cells: Map<string, TraceEvent>;
};

/** The runs the Trace has reached by this Step, each with what happened to every task. O(n) in events. */
function runsUpTo(events: TraceEvent[], at: number) {
	const runs: Run[] = [];
	const tasks: string[] = [];

	for (const e of events.slice(0, at + 1)) {
		if (e.type === "run-started") {
			runs.push({
				n: Number(e.data.run),
				machine: String(e.data.machine),
				command: String(e.data.command),
				cells: new Map(),
			});
			continue;
		}

		const run = runs.at(-1);
		const task = typeof e.data.task === "string" ? e.data.task : undefined;

		if (run && task && e.type in STATUS) {
			run.cells.set(task, e);

			if (!tasks.includes(task)) {
				tasks.push(task);
			}
		}

		if (run && (e.type === "run-finished" || e.type === "full-turbo")) {
			run.ms = Number(e.data.ms);
		}
	}

	return { runs, tasks };
}

/**
 * The Technical view: one column per `turbo run`, one row per task. Each cell says whether the task was
 * built, restored from the local or remote cache, or skipped, with its time and its hash: the same hash
 * is a hit, a new one is a build.
 */
export default function TaskTable({ trace, step }: VisualizationProps) {
	const { runs, tasks } = runsUpTo(trace.events, step.at);
	// Every task the Trace ever names, so rows don't jump as the table fills.
	const allTasks = runsUpTo(trace.events, trace.events.length - 1).tasks;

	return (
		<div className="w-full max-w-[48rem] overflow-x-auto">
			<table className="mx-auto border-separate border-spacing-1.5 text-left font-mono text-xs">
				<thead>
					<tr>
						<th className="font-normal text-muted-foreground" scope="col">
							task
						</th>
						{runs.map((run) => (
							<th className="font-normal" key={run.n} scope="col">
								<span className="block text-foreground">
									run {run.n} · {run.machine}
								</span>
								<span className="block text-muted-foreground">
									{run.command.replace("turbo run ", "")}
								</span>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{allTasks.map((task) => (
						<tr className={tasks.includes(task) ? "" : "opacity-40"} key={task}>
							<th className="font-normal text-foreground" scope="row">
								{task.replace(/^@demo\//, "").replace(/#build$/, "")}
							</th>
							{runs.map((run) => (
								<td key={run.n}>
									<Cell event={run.cells.get(task)} />
								</td>
							))}
						</tr>
					))}
					<tr>
						<th className="font-normal text-muted-foreground" scope="row">
							total
						</th>
						{runs.map((run) => (
							<td className="px-2 text-foreground" key={run.n}>
								{run.ms === undefined ? "…" : ms(run.ms)}
							</td>
						))}
					</tr>
				</tbody>
			</table>
		</div>
	);
}

/** One task in one run: what Turborepo did, how long it took and the hash it looked up. */
function Cell({ event }: { event?: TraceEvent }) {
	if (!event) {
		return (
			<span className="block rounded-md border border-transparent px-2 py-1.5 text-muted-foreground">
				…
			</span>
		);
	}

	const status = STATUS[event.type];
	const hash = typeof event.data.hash === "string" ? event.data.hash.slice(0, 6) : "";

	return (
		<span className={`block min-w-36 rounded-md border px-2 py-1.5 ${status?.tone ?? ""}`}>
			<span className="block font-semibold text-foreground">{status?.label}</span>
			<span className="block text-muted-foreground">
				{event.data.ms === undefined ? "not run" : ms(Number(event.data.ms))}
				{hash && ` · ${hash}`}
			</span>
		</span>
	);
}
