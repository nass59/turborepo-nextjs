import { parseTrace, resolveSteps } from "@workspace/trace";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import experiment from "./experiment.ts";
import secondRun from "./fixtures/second-run.json" with { type: "json" };
import referenceTrace from "./reference-trace.json" with { type: "json" };
import { factsOf, seconds, stepAt, story } from "./story.ts";
import Visualization from "./visualization.tsx";

const { steps, vocabulary } = experiment;

function at(recording: unknown, id: string) {
	const trace = parseTrace(recording, vocabulary);
	const step = resolveSteps(steps, trace, vocabulary)[stepAt(id)];

	if (!step) {
		throw new Error(`no Step ${id}`);
	}

	return { trace, step, vocabulary };
}

const draw = (id: string, recording: unknown = referenceTrace) =>
	renderToStaticMarkup(<Visualization {...at(recording, id)} />);
const facts = factsOf(parseTrace(referenceTrace, vocabulary));

describe("anatomy bowling alley", () => {
	it("shows the Experiment's title on the sign", () => {
		expect(draw("fresh-clone")).toContain(`>${experiment.title.toUpperCase()}</text>`);
	});

	it("keeps the bowler in street shoes until the counter hands over the locked pairs", () => {
		expect(story(at(referenceTrace, "stopped")).shoes).toBe("host");
		expect(story(at(referenceTrace, "tools")).shoes).toBe("tools");
	});

	it("walks the bowler to the counter for setup, and back to the lane to bowl", () => {
		expect(story(at(referenceTrace, "stopped")).spot).toBe("lane");
		expect(story(at(referenceTrace, "deps")).spot).toBe("counter");
		expect(story(at(referenceTrace, "build")).spot).toBe("lane");
	});

	it("has the attendant stop the bowler only on the Step where the run stops", () => {
		const html = draw("stopped");

		expect(html).toMatch(/<p aria-hidden="false"[^>]*>No street shoes on the lanes!/);
		expect(html.match(/<p aria-hidden="false"/g)).toHaveLength(1);
		expect(html).toContain(`x ${facts["run-stopped"].message}`);
	});

	it("prints each locked tool's request, exact version and digest from turbo.lock", () => {
		const html = draw("lock");

		for (const t of facts["plan-read"].tools) {
			expect(html).toContain(`Declaration: ${t.file} (${t.request})`);
			expect(html).toContain(`SHA-256: ${t.sha256}`);
			expect(html).toContain(`${t.name} ${t.version}</text>`);
		}
	});

	it("puts one ball on the rack per dependency pnpm installed", () => {
		expect(story(at(referenceTrace, "tools")).balls).toBe(0);
		expect(story(at(referenceTrace, "deps")).balls).toBe(facts["deps-installed"].packages);
	});

	it("shows the build script's own output, naming the pinned Node.js", () => {
		const html = draw("build");

		expect(html).toContain(facts["build-passed"].log);
		expect(html).toContain(`>node ${story(at(referenceTrace, "build")).builtWith}</text>`);
	});

	it("draws the second recording's own times", () => {
		const second = factsOf(parseTrace(secondRun, vocabulary));

		const html = draw("shared", secondRun);

		expect(html).toContain(`✓ Ready in ${seconds(second["tools-reused"].ms)}`);
		expect(html).toContain(`set up in ${seconds(second["setup-ready"].ms)}`);
	});

	it("keeps later times out of the legend and the description until their Step", () => {
		const early = draw("fresh-clone");
		const late = draw("shared");

		expect(early).not.toContain(`set up in ${seconds(facts["setup-ready"].ms)}`);
		expect(early).not.toContain("strike in");
		expect(late).toContain(`set up in ${seconds(facts["setup-ready"].ms)}`);
		expect(late).toContain("strike in");
	});

	it("fills the Behind the scene panel from the Trace", () => {
		const { behind } = story(at(referenceTrace, "shared"));
		const node = facts["plan-read"].tools.find((t) => t.name === "node");

		expect(behind.find((r) => r.real === "turbo.lock")?.value).toBe(
			`node ${node?.request} → ${node?.version}`,
		);
		expect(behind.find((r) => r.real === "the SHA-256 digest")?.value).toBe(
			`${node?.sha256.slice(0, 8)}…`,
		);
	});
});
