import { writeFileSync } from "node:fs";
import type { Trace } from "@workspace/trace";
import { run } from "./run.ts";

// Asks the real model for one story through AI Gateway and records every token as it arrives.
// Needs AI_GATEWAY_API_KEY, read from apps/web/.env by the `record` script.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const events: Trace["events"] = [];

for await (const event of run()) {
	events.push(event);
}

writeFileSync(out, `${JSON.stringify({ events }, null, "\t")}\n`);

const first = events.find((e) => e.type === "chunk");
console.log(
	`Wrote ${out}: ${events.length} events, first chunk at ${first?.t} ms, last at ${events.at(-1)?.t} ms`,
);
