import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseTrace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { withPage } from "@workspace/trace/record";
import type { Page } from "playwright";
import experiment from "./experiment.ts";
import { likeEvents } from "./try-it/events.ts";

// Serves the two like buttons of the site in a small Next.js app, presses both hearts in headless Chromium, and
// writes the Trace the page measured itself.
// Usage: node record.ts [output file] [--refuse], defaults to reference-trace.json.
const args = process.argv.slice(2);
const refuse = args.includes("--refuse");
const file = args.find((arg) => !arg.startsWith("--"));
const out = file ? resolve(file) : join(import.meta.dirname, "reference-trace.json");
const app = join(import.meta.dirname, "recording");
const port = 3219;

/** Reloads the page, presses both hearts, and reads the Trace once it has every event. */
async function press(page: Page): Promise<TraceEvent[]> {
	await page.reload({ waitUntil: "networkidle" });

	if (refuse) {
		await page.getByRole("switch", { name: "The server refuses" }).click();
	}

	await page.getByRole("button", { name: "Press both hearts" }).click();
	await page.waitForFunction(
		() => {
			const trace = document.querySelector("#trace")?.textContent ?? "";

			return (
				trace.match(/"settled"/g)?.length === 2 &&
				['"left"', '"worked"'].every((type) => trace.includes(type))
			);
		},
		undefined,
		{ timeout: 5000 },
	);

	return JSON.parse((await page.locator("#trace").textContent()) ?? "");
}

await withPage({ app, port }, async (page) => {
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
	likeEvents(trace.events);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
});
