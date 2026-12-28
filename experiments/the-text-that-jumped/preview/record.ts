import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { parseTrace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import experiment from "./experiment.ts";
import { boxEvents } from "./try-it/events.ts";

// Serves the list of the site in a small Next.js app, adds a row on top in headless Chromium, and writes the Trace the
// page measured itself.
// Usage: node preview/record.ts [output file] [--random | --id], defaults to the index and reference-trace.json.
const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
const out = file ? resolve(file) : join(import.meta.dirname, "reference-trace.json");
const app = join(import.meta.dirname, "recording");
const port = 3220;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

/** The name of the key to choose on the page. */
function keyName() {
	if (args.includes("--random")) {
		return "A random number";
	}

	return args.includes("--id") ? "The row's id" : "The index";
}

/** Whether anything answers on the port. Bounded, so a process that holds it but never answers can't stall the script. */
function portAnswers() {
	return fetch(url, { signal: AbortSignal.timeout(1000) }).then(
		() => true,
		() => false,
	);
}

async function waitForServer(server: ChildProcess) {
	for (let i = 0; i < 100; i++) {
		if (server.exitCode !== null) {
			throw new Error("next start exited");
		}

		if (await portAnswers()) {
			return;
		}

		await new Promise((r) => setTimeout(r, 200));
	}

	throw new Error("next start did not answer");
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

execFileSync(process.execPath, [next, "build"], { cwd: app, stdio: "inherit" });

// Another server here, such as one left by a stopped `record`, would be measured in place of this build.
if (await portAnswers()) {
	throw new Error(`Port ${port} is already in use: stop what runs there, then record again`);
}

// The browser starts first: if it can't, no server is left holding the port.
const browser = await chromium.launch({ args: chromiumArgs });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: app,
	stdio: "ignore",
});

try {
	await waitForServer(server);
	const page = await browser.newPage();
	await page.goto(url, { waitUntil: "networkidle" });
	await page.getByRole("radio", { name: keyName() }).click();
	await press(page); // warm-up: the first press pays one-off startup costs
	const trace = parseTrace(
		{
			// The versions come from the package, the Demo from its preview.
			testedOn: testedOn(join(import.meta.dirname, "..")),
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
} finally {
	// The server stops even if closing the browser fails.
	try {
		await browser.close();
	} finally {
		server.kill();
	}
}
