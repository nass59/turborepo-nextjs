import { parseTrace, resolveSteps } from "@workspace/trace";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { factsOf } from "./story.ts";

const { steps, vocabulary } = experiment;
const trace = parseTrace(referenceTrace, vocabulary);
const facts = factsOf(trace);
const typeAt = (type: string) => trace.events.findIndex((e) => e.type === type);

describe("Trace contract on Right tools, one command", () => {
	it("accepts both recordings", () => {
		expect(() => factsOf(parseTrace(secondRun, vocabulary))).not.toThrow();
	});

	it("stops the build before setup, and passes it after", () => {
		expect(typeAt("run-stopped")).toBeLessThan(typeAt("tools-installed"));
		expect(typeAt("tools-installed")).toBeLessThan(typeAt("deps-installed"));
		expect(typeAt("deps-installed")).toBeLessThan(typeAt("build-passed"));
		expect(facts["run-stopped"].message).toContain("turbo setup");
	});

	it("builds on the Node.js and pnpm turbo.lock pins, not the laptop's", () => {
		const locked = new Map(facts["plan-read"].tools.map((t) => [t.name, t.version]));

		const { log } = facts["build-passed"];

		expect(log).toContain(`node v${locked.get("node")}`);
		expect(log).toContain(`pnpm ${locked.get("pnpm")}`);
		expect(log).not.toContain(facts["clone-opened"].host.node);
	});

	it("installs dependencies with the pnpm it just installed", () => {
		const locked = facts["plan-read"].tools.find((t) => t.name === "pnpm");

		expect(facts["deps-installed"].pnpm).toBe(locked?.version);
	});

	it("reuses the same tools in the second clone, faster than the first setup", () => {
		expect(facts["tools-reused"].tools).toEqual(facts["tools-installed"].tools);
		expect(facts["tools-reused"].ms).toBeLessThan(facts["setup-ready"].ms);
	});

	it("anchors every Step on the Reference Trace", () => {
		const resolved = resolveSteps(steps, trace, vocabulary);

		expect(resolved.map((s) => trace.events[s.at]?.type)).toEqual(steps.map((s) => s.anchor));
	});

	it("resolves the same Steps against a second recording with different timings", () => {
		const first = resolveSteps(steps, trace, vocabulary);

		const second = resolveSteps(steps, parseTrace(secondRun, vocabulary), vocabulary);

		expect(second.map((s) => s.at)).toEqual(first.map((s) => s.at));
		expect(second.at(-1)?.values).not.toEqual(first.at(-1)?.values);
	});
});
