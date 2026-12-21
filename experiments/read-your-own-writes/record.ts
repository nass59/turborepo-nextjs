import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseTrace, type Trace } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import experiment from "./experiment.ts";
import { run } from "./run.ts";

// Builds the Demo, serves it with `next start`, and times one real Run: two sign-ups and the reads after each.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const port = 3211;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

async function measure(): Promise<Trace> {
	const events: Trace["events"] = [];

	for await (const event of run(new URL(url))) {
		events.push(event);
	}

	// Fails loudly on an event the Steps can't read, before anything is written.
	return parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, experiment.code),
			events,
		},
		experiment.vocabulary,
	);
}

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

		const ok = await fetch(url).then(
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

execFileSync(process.execPath, [next, "build"], { stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], { stdio: "ignore" });

try {
	await waitForServer(server);
	await measure(); // warm-up: the first Run pays one-off startup costs and fills both sheets
	const trace = await measure();
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	server.kill();
}
