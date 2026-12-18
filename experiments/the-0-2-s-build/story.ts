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
/** A task's package name, as the scene labels it: "@demo/ui#build" is "ui". */
const nameOf = (e: TraceEvent) => str(e, "task").replace(/^@demo\/(.*)#build$/, "$1");

/** One line of turbo's terminal output, as `turbo run build` prints it. */
export type Line = {
	text: string;
	kind: "command" | "miss" | "local" | "remote" | "log" | "total" | "turbo";
};

/** What fills one task's spot on a bench: its box (built here or from a cache), or a gap it never ran in. */
export type Spot = { kind: "built" | "local" | "remote" | "skipped"; hash: string };

/**
 * The workshop story at one Step, read from the Trace: every drawing of the workshop tells this.
 * Four runs of `turbo run build`: a cold build on the laptop, the same build again (local cache),
 * a CI runner that never built it (remote cache), then that runner on a branch with `--affected`.
 * Each task's archive is a box named after its hash.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const { events } = trace;
	const now = events[step.at]?.t ?? 0;
	// O(n) in events to build, then O(1) per lookup; n is about 20 per Trace.
	const indexOf = new Map(events.map((e, i) => [e, i]));
	const reached = (e: TraceEvent) => (indexOf.get(e) ?? Infinity) <= step.at;
	const runs = [1, 2, 3, 4].map((n) => runOf(events, n, step.at));
	const current = [...runs].reverse().find((r) => r.start !== -1 && r.start <= step.at) ?? runs[0];
	// Every task of the cold build once, with its hash: turbo knows them all before it runs anything.
	// The tasks `--affected` leaves out go last, so their empty spot sits at the bench's open end
	// where no box hides it; then start order, ties by name, so each task keeps its spot in any recording.
	const leftOut = new Set(
		events.filter((e) => e.type === "not-scheduled").map((e) => str(e, "task")),
	);
	const last = (e: TraceEvent) => (leftOut.has(str(e, "task")) ? 1 : 0);
	// O(t log t) in the cold build's tasks, about 6.
	const tasks = [...(runs[0]?.tasks ?? [])]
		.sort((a, b) => last(a) - last(b) || a.t - b.t || str(a, "task").localeCompare(str(b, "task")))
		.map((e) => ({
			task: str(e, "task"),
			name: nameOf(e),
			hash: str(e, "hash"),
		}));
	const uploads = events.filter((e) => e.type === "artifact-uploaded" && reached(e));
	const uploaded = new Set(uploads.map((e) => str(e, "hash")));
	// A task's output is ready once its build finished, or at once on a cache hit.
	const ready = (e: TraceEvent) =>
		reached(e) && (e.type !== "cache-miss" || e.t + num(e, "ms") <= now);
	// The tasks `--affected` left out of each run, once the run says so.
	const skipped = events.filter((e) => e.type === "not-scheduled" && reached(e));
	const skippedIn = new Set(skipped.map((s) => `${num(s, "run")} ${str(s, "task")}`));
	// What sits on each machine's bench, one spot per task: the outputs ready in that machine's latest run.
	const benchOf = (run?: Run): (Spot | undefined)[] => {
		const started = run && run.start !== -1 && run.start <= step.at;
		const byTask = started ? firstBy(run.tasks, (t) => str(t, "task")) : new Map();

		return tasks.map(({ task }) => {
			const e = byTask.get(task);

			if (e) {
				return ready(e) ? { hash: str(e, "hash"), kind: KIND[e.type] ?? "built" } : undefined;
			}

			const left = started && skippedIn.has(`${run.n} ${task}`);

			return left ? { hash: "", kind: "skipped" } : undefined;
		});
	};

	const startedAt = current ? (events[current.start]?.t ?? 0) : 0;
	const cold = runs[0]?.ms ?? 0;
	const warm = runs[1]?.ms ?? 0;
	const ci = runs[2]?.ms ?? 0;
	const affected = runs[3]?.ms ?? 0;
	// What the Run Summary says the cached run saved: each hit's original task time.
	const saved = (runs[1]?.tasks ?? []).reduce((sum, e) => sum + num(e, "saved"), 0);
	const firstHash = tasks[0]?.hash.slice(0, 8) ?? "";
	const coldByTask = firstBy(runs[0]?.tasks ?? [], (t) => str(t, "task"));
	const cacheByHash = firstBy(
		events.filter((e) => CACHE.includes(e.type)),
		(e) => str(e, "hash"),
	);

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
		laptopShelf: tasks.map(({ task }) => {
			const e = coldByTask.get(task);

			return e !== undefined && ready(e);
		}),
		// The cold build's archives in the remote cache, one spot per task.
		remoteShelf: tasks.map((t) => uploaded.has(t.hash)),
		// What the remote cache holds so far, in upload order: its screen lists them.
		stored: uploads.map((u) => {
			const task = cacheByHash.get(str(u, "hash"));

			return { name: task ? nameOf(task) : "", hash: str(u, "hash") };
		}),
		laptopBench: benchOf(current?.machine === "ci" ? runs[1] : current),
		ciBench: benchOf(current?.machine === "ci" ? current : undefined),
		// The tasks `--affected` left out of run 4, known from the whole Trace: the figure's description names them.
		leftOut: tasks.filter((t) => leftOut.has(t.task)).map((t) => t.name),
		lines: terminal(events, current, reached, now),
		cold,
		warm,
		saved,
		ci,
		affected,
		behind: behindOf(tasks, uploaded.size, firstHash, skipped.length, {
			cold,
			warm,
			saved,
			ci,
		}),
		// Time since the current run started: what turbo itself would report.
		readout: `${vocabulary[events[step.at]?.type ?? ""] ?? ""} · ${ms(now - startedAt)}`,
	};
}

/** Where each task's box came from: built here, off the local shelf, or from the remote cache. */
const KIND: Record<string, Spot["kind"]> = {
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

/** Each key's first item, as `.find()` would return it, in one O(n) pass. */
function firstBy<T>(items: T[], key: (item: T) => string): Map<string, T> {
	const map = new Map<string, T>();

	for (const item of items) {
		if (!map.has(key(item))) {
			map.set(key(item), item);
		}
	}

	return map;
}

/** turbo's terminal output for the current run, up to this Step, as `turbo run build` prints it. */
function terminal(
	events: TraceEvent[],
	current: Run | undefined,
	reached: (e: TraceEvent) => boolean,
	now: number,
): Line[] {
	const command = str(current ? events[current.start] : undefined, "command") || "turbo run build";
	const lines: Line[] = [{ text: `$ ${command}`, kind: "command" }];

	for (const e of (current?.tasks ?? []).filter(reached)) {
		const hit = HITS.includes(e.type);
		const prefix = `${str(e, "task").replace("#", ":")}:`;
		lines.push({
			text: `${prefix} cache ${hit ? "hit, replaying logs" : "miss, executing"} ${str(e, "hash")}`,
			kind: hit ? (e.type === "cache-hit-remote" ? "remote" : "local") : "miss",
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
	tasks: { name: string }[],
	archives: number,
	firstHash: string,
	skipped: number,
	times: { cold: number; warm: number; saved: number; ci: number },
): Behind[] {
	return [
		{
			scene: "The robot builder",
			real: "turbo run build",
			value: `${tasks.length} tasks`,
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
		{
			scene: "An empty spot on the bench",
			real: "a task never scheduled",
			value: `${skipped} of ${tasks.length} tasks`,
			from: stepAt("affected"),
		},
	];
}
