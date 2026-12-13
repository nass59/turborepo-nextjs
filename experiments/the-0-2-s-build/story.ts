import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const ms = (t: number) => `${Math.round(t)} ms`;
const HITS = ["cache-hit-local", "cache-hit-remote"];
const CACHE = ["cache-miss", ...HITS];
const END = ["run-finished", "full-turbo"];
const str = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");
const num = (e: TraceEvent | undefined, key: string) => Number(e?.data[key] ?? 0);

/** One line of turbo's terminal output, as `turbo run build` prints it. */
export type Line = { text: string; kind: "command" | "miss" | "hit" | "log" | "total" | "turbo" };

/**
 * The workshop story at one Step, read from the Trace: every drawing of the workshop tells this.
 * Three runs of `turbo run build`: a cold build on the laptop, the same build again (local cache),
 * then a CI runner that never built it (remote cache). Each task's archive is a box named after its hash.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const { events } = trace;
	const now = events[step.at]?.t ?? 0;
	// O(n) in events to build, then O(1) per lookup; n is about 20 per Trace.
	const indexOf = new Map(events.map((e, i) => [e, i]));
	const reached = (e: TraceEvent) => (indexOf.get(e) ?? Infinity) <= step.at;
	const runs = [1, 2, 3].map((n) => runOf(events, n, step.at));
	const current = [...runs].reverse().find((r) => r.start !== -1 && r.start <= step.at) ?? runs[0];
	// Every task once, with its hash: turbo knows them all before it runs anything.
	const tasks = (runs[0]?.tasks ?? []).map((e) => ({
		task: str(e, "task"),
		name: str(e, "task").replace(/^@demo\/(.*)#build$/, "$1"),
		hash: str(e, "hash"),
	}));
	const uploaded = new Set(
		events.filter((e) => e.type === "artifact-uploaded" && reached(e)).map((e) => str(e, "hash")),
	);
	// A task's output is ready once its build finished, or at once on a cache hit.
	const ready = (e: TraceEvent) =>
		reached(e) && (e.type !== "cache-miss" || e.t + num(e, "ms") <= now);
	// What sits on each machine's bench: the outputs ready in that machine's latest run.
	const benchOf = (run?: Run) =>
		(run && run.start !== -1 && run.start <= step.at ? run.tasks : [])
			.filter(ready)
			.map((e) => ({ hash: str(e, "hash"), kind: KIND[e.type] ?? "built" }));
	const startedAt = current ? (events[current.start]?.t ?? 0) : 0;
	const cold = runs[0]?.ms ?? 0;
	const warm = runs[1]?.ms ?? 0;
	const ci = runs[2]?.ms ?? 0;
	// What the Run Summary says the cached run saved: each hit's original task time.
	const saved = (runs[1]?.tasks ?? []).reduce((sum, e) => sum + num(e, "saved"), 0);
	const firstHash = tasks[0]?.hash.slice(0, 8) ?? "";

	return {
		// Step order, so the drawing can tell each Step's moment.
		stage: step.index,
		run: current?.n ?? 1,
		machine: current?.machine ?? "laptop",
		runs: runs.map(({ n, machine, ms: took, done }) => ({ n, machine, ms: took, done })),
		tasks,
		firstHash,
		building: current?.n === 1 && !current.done,
		// `.turbo/cache` on the laptop keeps each archive as soon as its cold build finishes.
		laptopShelf: (runs[0]?.tasks ?? []).filter(ready).length,
		remoteShelf: uploaded.size,
		// What the remote cache holds so far, in task order: its screen lists them.
		stored: tasks.filter((t) => uploaded.has(t.hash)),
		laptopBench: benchOf(current?.machine === "ci" ? runs[1] : current),
		ciBench: benchOf(runs[2]),
		lines: terminal(events, current, reached, now),
		cold,
		warm,
		saved,
		ci,
		behind: behindOf(tasks.length, uploaded.size, firstHash, { cold, warm, saved, ci }),
		// Time since the current run started: what turbo itself would report.
		readout: `${vocabulary[events[step.at]?.type ?? ""] ?? ""} · ${ms(now - startedAt)}`,
	};
}

/** Where each task's box came from: built here, off the local shelf, or from the remote cache. */
const KIND: Record<string, "built" | "local" | "remote"> = {
	"cache-miss": "built",
	"cache-hit-local": "local",
	"cache-hit-remote": "remote",
};

type Run = ReturnType<typeof runOf>;

/** Run `n` of `turbo run build`: where it starts and ends in the Trace, and its task events. O(n) in events. */
function runOf(events: TraceEvent[], n: number, at: number) {
	const start = events.findIndex((e) => e.type === "run-started" && num(e, "run") === n);
	const endAt = events.findIndex((e, i) => i > start && END.includes(e.type));

	return {
		n,
		machine: str(events[start], "machine"),
		start,
		end: endAt,
		ms: num(events[endAt], "ms"),
		done: endAt !== -1 && endAt <= at,
		tasks: events.filter((e, i) => i > start && i < endAt && CACHE.includes(e.type)),
	};
}

/** turbo's terminal output for the current run, up to this Step, as `turbo run build` prints it. */
function terminal(
	events: TraceEvent[],
	current: Run | undefined,
	reached: (e: TraceEvent) => boolean,
	now: number,
): Line[] {
	const lines: Line[] = [{ text: "$ turbo run build", kind: "command" }];

	for (const e of (current?.tasks ?? []).filter(reached)) {
		const hit = HITS.includes(e.type);
		const prefix = `${str(e, "task").replace("#", ":")}:`;
		lines.push({
			text: `${prefix} cache ${hit ? "hit, replaying logs" : "miss, executing"} ${str(e, "hash")}`,
			kind: hit ? "hit" : "miss",
		});

		// The build script's own output: printed when it finishes, or replayed from the archive on a hit.
		if (hit || e.t + num(e, "ms") <= now) {
			lines.push({ text: `${prefix} ${str(e, "log")}`, kind: "log" });
		}
	}

	const end = current?.done ? events[current.end] : undefined;

	if (!end) {
		return lines;
	}

	const turbo = end.type === "full-turbo";
	const attempted = num(end, "attempted");

	return [
		...lines,
		{ text: ` Tasks:    ${attempted} successful, ${attempted} total`, kind: "total" },
		{ text: `Cached:    ${num(end, "cached")} cached, ${attempted} total`, kind: "total" },
		{
			text: `  Time:    ${Math.round(num(end, "ms"))}ms${turbo ? " >>> FULL TURBO" : ""}`,
			kind: turbo ? "turbo" : "total",
		},
	];
}

/** The Analogy, made visible: `from` is the Step where each part first matters. */
function behindOf(
	tasks: number,
	archives: number,
	firstHash: string,
	times: { cold: number; warm: number; saved: number; ci: number },
): Behind[] {
	return [
		{
			scene: "The robot builder",
			real: "turbo run build",
			value: `${tasks} tasks`,
			from: stepAt("fingerprint"),
		},
		{
			scene: "Each box's label",
			real: "the task hash",
			value: firstHash,
			from: stepAt("fingerprint"),
		},
		{
			scene: "Building from scratch",
			real: "a cache miss",
			value: ms(times.cold),
			from: stepAt("cold"),
		},
		{
			scene: "The shared store",
			real: "the Remote Cache",
			value: `${archives} archives`,
			from: stepAt("saved"),
		},
		{
			scene: "A box off the shelf",
			real: "a local cache hit",
			value: ms(times.warm),
			from: stepAt("local-hit"),
		},
		{
			scene: "Nothing to build",
			real: "FULL TURBO",
			value: `${ms(times.saved)} saved`,
			from: stepAt("full-turbo"),
		},
		{
			scene: "The CI runner",
			real: "a machine with no cache",
			value: ms(times.ci),
			from: stepAt("remote-hit"),
		},
	];
}
