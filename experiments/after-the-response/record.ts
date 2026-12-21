import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { writeFileSync } from "node:fs";
import { parseTrace, resolveSteps, type Trace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import experiment from "./experiment.ts";
import { choreEvent, CHORES } from "./chores.ts";

// Builds the Demo, serves it with `next start`, sends one order, and times the response against the
// two `after()` chores, which the server reports on its log once the response is gone.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3213;
const url = `http://localhost:${port}/api/order`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const round = (ms: number) => Math.round(ms * 10) / 10;

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

		// Any answer will do, even a 405: the server is listening.
		// Bounded, so a process that holds the port but never answers can't stall the loop.
		const ok = await fetch(url, { signal: AbortSignal.timeout(1000) }).then(
			() => true,
			() => false,
		);

		if (ok) {
			return;
		}

		await new Promise((r) => setTimeout(r, 200));
	}

	throw new Error("next start did not answer");
}

/** Sends one order and resolves with its events once every chore has reported, or throws after 5 s. */
function order(lines: AsyncIterator<string>): Promise<TraceEvent[]> {
	const start = Date.now();
	const events: TraceEvent[] = [{ type: "order-sent", t: 0, data: { url: "POST /api/order" } }];

	const chores = (async () => {
		const seen: TraceEvent[] = [];

		while (seen.length < CHORES.length) {
			const { value, done } = await lines.next();

			if (done) {
				throw new Error("next start closed its log before every chore reported");
			}

			const event = choreEvent(value, start);

			if (event) {
				seen.push(event);
			}
		}

		return seen;
	})();

	const response = (async () => {
		const res = await fetch(url, { method: "POST" });

		if (!res.ok) {
			throw new Error(`the Demo answered ${res.status}`);
		}

		const body = await res.json();

		return {
			type: "response-received",
			t: round(Date.now() - start),
			data: { status: res.status, body },
		};
	})();

	const timeout = new Promise<never>((_, reject) =>
		setTimeout(() => reject(new Error("the chores did not report within 5 s")), 5000).unref(),
	);

	return Promise.race([Promise.all([response, chores]), timeout]).then(([res, done]) =>
		[...events, res, ...done].sort((a, b) => a.t - b.t),
	);
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: ["ignore", "pipe", "inherit"],
});
const lines = createInterface({ input: server.stdout as NodeJS.ReadableStream })[
	Symbol.asyncIterator
]();

try {
	await waitForServer(server);
	await order(lines); // warm-up: the first request pays one-off startup costs
	const events = await order(lines);
	// Fails loudly on an event or a Step the Trace can't serve, before anything is written.
	const trace: Trace = parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, experiment.code),
			events,
		},
		experiment.vocabulary,
	);
	resolveSteps(experiment.steps, trace, experiment.vocabulary);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.kill();
}
