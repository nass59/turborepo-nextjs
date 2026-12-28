import { writeFileSync } from "node:fs";
import { parseTrace, type Trace } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { buildApp, withServer } from "@workspace/trace/record";
import experiment from "./experiment.ts";
import { run } from "./run.ts";

// Builds the Demo, serves it with `next start`, and times one real Run: two sign-ups and the reads after each.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const port = 3211;
const url = `http://localhost:${port}/`;

async function measure(): Promise<Trace> {
	const events: Trace["events"] = [];

	for await (const event of run(new URL(url))) {
		events.push(event);
	}

	// Fails loudly on an event the Steps can't read, before anything is written.
	return parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, experiment),
			events,
		},
		experiment.vocabulary,
	);
}

buildApp(import.meta.dirname);
await withServer({ app: import.meta.dirname, port }, async () => {
	await measure(); // warm-up: the first Run pays one-off startup costs and fills both sheets
	const trace = await measure();
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
});
