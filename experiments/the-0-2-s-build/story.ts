import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import type { TraceEvent, VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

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
	const seen = events.slice(0, step.at + 1);
	const now = events[step.at]?.t ?? 0;
	const runOf = (n: number) => {
		const start = events.findIndex((e) => e.type === "run-started" && num(e, "run") === n);
		const endAt = events.findIndex((e, i) => i > start && END.includes(e.type));
		const end = events[endAt];

		return {
			n,
			machine: str(events[start], "machine"),
			start,
			end: endAt,
			ms: num(end, "ms"),
			done: endAt !== -1 && endAt <= step.at,
			tasks: events.filter((e, i) => i > start && i < endAt && CACHE.includes(e.type)),
		};
	};

	const runs = [1, 2, 3].map(runOf);
	const current = [...runs].reverse().find((r) => r.start !== -1 && r.start <= step.at) ?? runs[0];
	// Every task once, with its hash: turbo knows them all before it runs anything.
	const tasks = (runs[0]?.tasks ?? []).map((e) => ({
		task: str(e, "task"),
		name: str(e, "task").replace(/^@demo\/(.*)#build$/, "$1"),
		hash: str(e, "hash"),
	}));
	const uploaded = new Set(
		seen.filter((e) => e.type === "artifact-uploaded").map((e) => str(e, "hash")),
	);
	const kindOf = (e: TraceEvent) =>
		e.type === "cache-miss" ? "built" : e.type === "cache-hit-local" ? "local" : "remote";
	// What sits on each machine's bench: a task's output once its line has printed in that machine's latest run.
	const benchOf = (run?: (typeof runs)[number]) =>
		(run && run.start !== -1 && run.start <= step.at ? run.tasks : [])
			.filter((e) => events.indexOf(e) <= step.at)
			.map((e) => ({ hash: str(e, "hash"), kind: kindOf(e) }));
	const end = current && current.done ? events[current.end] : undefined;

	const lines: Line[] = [{ text: "$ turbo run build", kind: "command" }];

	for (const e of current?.tasks ?? []) {
		if (events.indexOf(e) > step.at) {
			continue;
		}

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

	if (end) {
		const turbo = end.type === "full-turbo";
		lines.push({
			text: ` Cached:    ${num(end, "cached")} cached, ${num(end, "attempted")} total`,
			kind: "total",
		});
		lines.push({
			text: `   Time:    ${ms(num(end, "ms"))}${turbo ? " >>> FULL TURBO" : ""}`,
			kind: turbo ? "turbo" : "total",
		});
	}

	const firstHash = tasks[0]?.hash.slice(0, 8) ?? "";
	const cold = runs[0]?.ms ?? 0;
	const warm = runs[1]?.ms ?? 0;
	const ci = runs[2]?.ms ?? 0;
	// What the Run Summary says the cached run saved: each hit's original task time.
	const saved = (runs[1]?.tasks ?? []).reduce((sum, e) => sum + num(e, "saved"), 0);
	// The Analogy, made visible: `from` is the Step where each part first matters.
	const behind: Behind[] = [
		{
			scene: "The robot builder",
			real: "turbo run build",
			value: `${tasks.length} tasks`,
			from: 0,
		},
		{ scene: "Each box's label", real: "the task hash", value: firstHash, from: 0 },
		{ scene: "Building from scratch", real: "a cache miss", value: ms(cold), from: 1 },
		{
			scene: "The shared store",
			real: "the Remote Cache",
			value: `${tasks.length} archives`,
			from: 2,
		},
		{ scene: "A box off the shelf", real: "a local cache hit", value: ms(warm), from: 3 },
		{ scene: "Nothing to build", real: "FULL TURBO", value: `${ms(saved)} saved`, from: 4 },
		{ scene: "The CI runner", real: "a machine with no cache", value: ms(ci), from: 5 },
	];

	return {
		// Step order, so the drawing can tell each Step's moment.
		stage: experiment.steps.findIndex((s) => s.title === step.title),
		run: current?.n ?? 1,
		machine: current?.machine ?? "laptop",
		runs: runs.map(({ n, machine, ms: took, done }) => ({ n, machine, ms: took, done })),
		tasks,
		firstHash,
		building: current?.n === 1 && !current.done,
		laptopShelf: tasks.filter((t) => uploaded.has(t.hash)).length,
		remoteShelf: uploaded.size,
		// What the remote cache holds so far, in task order: its screen lists them.
		stored: tasks.filter((t) => uploaded.has(t.hash)),
		laptopBench: benchOf(current?.machine === "ci" ? runs[1] : current),
		ciBench: benchOf(runs[2]),
		lines,
		cold,
		warm,
		saved,
		ci,
		behind,
		readout: `${vocabulary[events[step.at]?.type ?? ""] ?? ""} · ${ms(now)}`,
	};
}

export type Story = ReturnType<typeof story>;
