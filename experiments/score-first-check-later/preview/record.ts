import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseTrace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import experiment from "./experiment.ts";
import { likeEvents } from "./try-it/events.ts";

// Serves the two like buttons of the site in a small Next.js app, presses both hearts in headless Chromium, and
// writes the Trace the page measured itself.
// Usage: node preview/record.ts [output file] [--refuse], defaults to preview/reference-trace.json.
const args = process.argv.slice(2);
const refuse = args.includes("--refuse");
const file = args.find((arg) => !arg.startsWith("--"));
const out = file ? resolve(file) : join(import.meta.dirname, "reference-trace.json");
const app = join(import.meta.dirname, "recording");
const port = 3217;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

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

/** Opens the page, presses both hearts, and reads the Trace once both show what the server decided. */
async function press(page: Page): Promise<TraceEvent[]> {
	await page.goto(url, { waitUntil: "networkidle" });

	if (refuse) {
		await page.getByRole("switch", { name: "The server refuses" }).click();
	}

	await page.getByRole("button", { name: "Press both hearts" }).click();
	await page.waitForFunction(
		() => document.querySelector("#trace")?.textContent?.match(/"settled"/g)?.length === 2,
		undefined,
		{ timeout: 5000 },
	);

	return JSON.parse((await page.locator("#trace").textContent()) ?? "");
}

execFileSync(process.execPath, [next, "build"], { cwd: app, stdio: "inherit" });
// The browser starts first: if it can't, no server is left holding the port.
const browser = await chromium.launch({ args: chromiumArgs });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: app,
	stdio: "ignore",
});

try {
	await waitForServer(server);
	const page = await browser.newPage();
	await press(page); // warm-up: the first press pays one-off startup costs
	const trace = parseTrace(
		{
			testedOn: testedOn(join(import.meta.dirname, "..")),
			demoHash: demoHash(import.meta.dirname, experiment),
			events: await press(page),
		},
		experiment.vocabulary,
	);
	// Fails loudly on an event the timeline can't draw, before anything is written.
	likeEvents(trace.events);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	// The server stops even if closing the browser fails.
	try {
		await browser.close();
	} finally {
		server.kill();
	}
}
