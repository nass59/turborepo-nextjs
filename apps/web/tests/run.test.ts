import { type ChildProcess, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { parseTrace, resolveSteps, type TraceEvent } from "@workspace/trace";
import { afterAll, beforeAll, describe, expect, it } from "vite-plus/test";
import { GET } from "@/app/api/run/[experiment]/route";
import { getExperiment } from "@/lib/experiments";

// The Run requests the Demo page on the same site, so it is served by the production build
// (`turbo run test` builds first) and the route handler is called directly against it.
const origin = "http://localhost:3212";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
let server: ChildProcess;

beforeAll(async () => {
	server = spawn(process.execPath, [next, "start", "-p", "3212"], {
		cwd: `${import.meta.dirname}/..`,
		stdio: "ignore",
	});
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) throw new Error("next start exited: run `pnpm build` first");
		if (
			await fetch(origin).then(
				() => true,
				() => false,
			)
		)
			return;
		await new Promise((r) => setTimeout(r, 200));
	}
	throw new Error("next start did not answer");
});

afterAll(() => {
	server?.kill();
});

const callRun = (slug: string) =>
	GET(new Request(`${origin}/api/run/${slug}`), { params: Promise.resolve({ experiment: slug }) });

describe("Run endpoint", () => {
	it("runs The static shell and streams a Trace that is valid against the schema", async () => {
		const res = await callRun("the-static-shell");
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toBe("application/x-ndjson");

		const events: TraceEvent[] = [];
		const lines = (await res.text()).split("\n").filter(Boolean);
		for (const line of lines) events.push(JSON.parse(line));

		const entry = getExperiment("the-static-shell");
		if (!entry) throw new Error("The static shell is missing from the registry");
		const { steps, vocabulary } = entry.experiment;
		const trace = parseTrace({ events }, vocabulary);
		const resolved = resolveSteps(steps, trace, vocabulary);
		expect(resolved.map((s) => s.anchor)).toEqual(steps.map((s) => s.anchor));

		const shell = events.find((e) => e.type === "shell-received");
		const hole = events.find((e) => e.type === "hole-received");
		expect(events[0]?.data.url).toBe("localhost:3212/demos/the-static-shell");
		expect(shell?.data.product).toBe("Mechanical keyboard, 89 €");
		expect(hole?.data.stock).toMatch(/^\d+ left in stock$/);
		// The hole waits 600 ms on the server; the shell does not.
		expect((hole?.t ?? 0) - (shell?.t ?? 0)).toBeGreaterThan(500);
	});

	it("refuses a slug that is not a Live Experiment", async () => {
		expect((await callRun("not-an-experiment")).status).toBe(404);
	});
});
