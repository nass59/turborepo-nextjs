import { writeFileSync } from "node:fs";
import type { Trace } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import experiment from "./experiment.ts";
import { run } from "./run.ts";

// Asks the real model for one story through AI Gateway and records every token as it arrives.
// Needs AI_GATEWAY_API_KEY, read from apps/web/.env by the `record` script.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const events: Trace["events"] = [];

for await (const event of run()) {
	events.push(event);
}

const trace: Trace = {
	testedOn: testedOn(import.meta.dirname),
	demoHash: demoHash(import.meta.dirname, experiment.code),
	events,
};
writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);

const first = events.find((e) => e.type === "first-chunk");
console.log(
	`Wrote ${out}: ${events.length} events, first chunk at ${first?.t} ms, last at ${events.at(-1)?.t} ms`,
);
