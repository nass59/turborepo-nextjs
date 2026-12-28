import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseTrace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { withPage } from "@workspace/trace/record";
import type { Page } from "playwright";
import experiment from "./experiment.ts";
import { boxEvents } from "./try-it/events.ts";

// Serves the list of the site in a small Next.js app, adds a row on top in headless Chromium, and writes the Trace the
// page measured itself.
// Usage: node record.ts [output file] [--random | --id], defaults to the index and reference-trace.json.
const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
const out = file ? resolve(file) : join(import.meta.dirname, "reference-trace.json");
const app = join(import.meta.dirname, "recording");
const port = 3220;

/** The name of the key to choose on the page. */
function keyName() {
	if (args.includes("--random")) {
		return "A random number";
	}

	return args.includes("--id") ? "The row's id" : "The index";
}

/** Puts the list back, adds a row on top, and reads the Trace of that press. */
async function press(page: Page): Promise<TraceEvent[]> {
	const trace = page.locator("#trace");

	await page.getByRole("button", { name: "Put the list back" }).click();
	await trace.filter({ hasText: /^\[\]$/ }).waitFor();
	await page.getByRole("button", { name: "Add a row on top" }).click();
	await trace.filter({ hasText: "pressed" }).waitFor();

	return JSON.parse((await trace.textContent()) ?? "");
}

await withPage({ app, port }, async (page) => {
	await page.getByRole("radio", { name: keyName() }).click();
	await press(page); // warm-up: the first press pays one-off startup costs
	const trace = parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, experiment),
			events: await press(page),
		},
		experiment.vocabulary,
	);
	// Fails loudly on an event the timeline can't draw, before anything is written.
	boxEvents(trace.events);
	mkdirSync(dirname(out), { recursive: true });
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
});
