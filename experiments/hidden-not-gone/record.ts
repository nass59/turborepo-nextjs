import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseTrace, resolveSteps, type Trace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { type Browser, chromium, type Page } from "playwright";
import experiment from "./experiment.ts";
import { type Look, type Marks, rehearsalEvents } from "./rehearsal.ts";

// Builds the Demo, serves it with `next start`, and drives it in headless Chromium: type a note,
// go to the cast list, wait, and come back. The page's own clock times each moment.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3216;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const NOTE = "Juliet enters from the left";
const AWAY_MS = 2000; // how long the cast list stays on screen before coming back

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

/** Runs in the browser: reads the notes page, visible or hidden, straight from the DOM. */
function look(page: Page): Promise<Look> {
	return page.evaluate(() => {
		const area = document.querySelector("textarea");
		const notes = area?.closest("main");
		const seconds = document.querySelector("#seconds")?.textContent?.match(/\d+/)?.[0];

		return {
			t: performance.now(),
			path: location.pathname,
			note: area ? area.value : null,
			seconds: seconds === undefined ? null : Number(seconds),
			display: notes ? getComputedStyle(notes).display : null,
		};
	});
}

/** Runs in the browser: how many times the Effect has started and stopped, with their times. */
function marks(page: Page): Promise<Marks> {
	return page.evaluate(() => ({
		started: performance.getEntriesByName("timer-started").map((m) => m.startTime),
		stopped: performance.getEntriesByName("timer-stopped").map((m) => m.startTime),
	}));
}

const secondsAtLeast = (page: Page, n: number) =>
	page.waitForFunction(
		(n) => {
			const visible = [...document.querySelectorAll<HTMLElement>("#seconds")].find((el) =>
				el.checkVisibility(),
			);

			return Number(visible?.textContent?.match(/\d+/)?.[0] ?? -1) >= n;
		},
		n,
		{ timeout: 5000 },
	);

/** One rehearsal in a fresh browser context, so no route is left over from an earlier one. */
async function rehearse(browser: Browser): Promise<TraceEvent[]> {
	const context = await browser.newContext();

	try {
		const page = await context.newPage();
		await page.goto(url);
		// getByRole skips the hidden page, so each click lands on the page on screen.
		const note = page.getByRole("textbox", { name: "Note" });
		await note.waitFor();
		const shown = await look(page);

		await note.fill(NOTE);
		const typed = await look(page);
		await secondsAtLeast(page, 2);

		await page.getByRole("link", { name: "Cast list" }).click();
		await page.getByRole("heading", { name: "Cast list" }).waitFor();
		await page.waitForFunction(() => performance.getEntriesByName("timer-stopped").length > 0);
		const hidden = await look(page);
		await page.waitForTimeout(AWAY_MS);

		await page.getByRole("link", { name: "Rehearsal notes" }).click();
		await note.waitFor();
		await page.waitForFunction(() => performance.getEntriesByName("timer-started").length > 1);
		const restored = await look(page);

		await secondsAtLeast(page, (restored.seconds ?? 0) + 1);
		const ticked = await look(page);

		return rehearsalEvents({ shown, typed, hidden, restored, ticked }, await marks(page));
	} finally {
		await context.close();
	}
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
// The browser starts first: if it can't, no server is left holding the port.
const browser = await chromium.launch();
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: "ignore",
});

try {
	await waitForServer(server);
	await rehearse(browser); // warm-up: the first visit pays one-off startup costs
	const events = await rehearse(browser);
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
	console.log(`Wrote ${out}:`, JSON.stringify(trace.events));
} finally {
	// The server stops even if closing the browser fails.
	try {
		await browser.close();
	} finally {
		server.kill();
	}
}
