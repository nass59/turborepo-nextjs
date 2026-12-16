import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };

const { steps, vocabulary, runStart } = experiment;
const events = referenceTrace.events;

describe("Trace contract on The 0.2 s build", () => {
	it("accepts the Reference Trace", () => {
		expect(() => parseTrace(referenceTrace, vocabulary)).not.toThrow();
	});

	it("records a cold run, a local cache hit and a remote cache hit, in that order", () => {
		const firstAt = (type: string) => events.findIndex((e) => e.type === type);

		// The hashes of one run's tasks, from event `from` to the run's end, sorted: turbo may log
		// tasks that start together in either order.
		const hashes = (type: string, from = 0) => {
			const end = events.findIndex(
				(e, i) => i > from && (e.type === "run-finished" || e.type === "full-turbo"),
			);

			return events
				.slice(from, end)
				.filter((e) => e.type === type)
				.map((e) => String(e.data.hash))
				.sort();
		};

		expect(firstAt("cache-miss")).toBeLessThan(firstAt("cache-hit-local"));
		expect(firstAt("cache-hit-local")).toBeLessThan(firstAt("cache-hit-remote"));
		// The same inputs give the same hashes, on the laptop and on the CI runner.
		expect(hashes("cache-hit-local", firstAt("cache-hit-local"))).toEqual(hashes("cache-miss"));
		expect(hashes("cache-hit-remote", firstAt("cache-hit-remote"))).toEqual(hashes("cache-miss"));
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(
			steps,
			parseTrace(referenceTrace, vocabulary),
			vocabulary,
			runStart,
		);

		expect(resolved.map((s) => events[s.at]?.type)).toEqual(steps.map((s) => s.anchor));
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, parseTrace(referenceTrace, vocabulary), vocabulary, runStart);

		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary, runStart);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});

	it("times FULL TURBO in So far from its own run's start, not the recording's", () => {
		const turbo = events.find((e) => e.type === "full-turbo");

		const resolved = resolveSteps(
			steps,
			parseTrace(referenceTrace, vocabulary),
			vocabulary,
			runStart,
		);
		const value = resolved
			.find((s) => s.id === "full-turbo")
			?.values.find((v) => v.type === "full-turbo");

		expect(value?.t).toBe(turbo?.data.ms);
	});

	it("schedules fewer tasks with --affected, and none of the ones it leaves out", () => {
		// The last run: the one with --affected.
		const start = events.map((e) => e.type).lastIndexOf("run-started");
		const run = events.slice(start);
		const ran = run.filter((e) => e.type.startsWith("cache-")).map((e) => e.data.task);
		const left = run.filter((e) => e.type === "not-scheduled").map((e) => e.data.task);

		expect(run[0]?.data.command).toBe("turbo run build --affected");
		expect(left.length).toBeGreaterThan(0);
		expect(ran.filter((task) => left.includes(task))).toEqual([]);
		// The changed package rebuilds under a hash no earlier run had.
		const rebuilt = run.find((e) => e.type === "cache-miss");
		expect(events.slice(0, start).some((e) => e.data.hash === rebuilt?.data.hash)).toBe(false);
	});
});
