import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseTrace, type Trace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import { code, type Moment, type Transition, visitEvents, vocabulary } from "./events.ts";

// Builds the Demo, serves it with `next start`, and drives it in headless Chromium: click the
// photo, let it fly, and press Back. The page's own clock times each moment.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3217;
const url = `http://localhost:${port}/`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const LATE_MS = 1000; // how long a navigation gets to start a late transition

declare global {
	interface Window {
		transitions: Transition[];
	}
}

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

/** Runs in the browser, before the page's own code: notes when each view transition reaches each stage. */
function watchTransitions() {
	window.transitions = [];
	const native = document.startViewTransition.bind(document);
	const now = () => ({ t: performance.now(), path: location.pathname });

	document.startViewTransition = (argument) => {
		// React passes an object; the older form is the update function alone.
		const { update, ...options } =
			typeof argument === "function" ? { update: argument } : (argument ?? {});
		const seen: Transition = { called: performance.now(), photoAnimated: false };
		window.transitions.push(seen);

		const transition = native({
			...options,
			update: () => {
				seen.captured = now();

				return update?.();
			},
		});

		const failed = (error: unknown) => {
			seen.error ??= String(error);
		};

		transition.updateCallbackDone.then(() => {
			seen.rendered = now();
		}, failed);
		transition.ready.then(() => {
			seen.started = now();
			seen.photoAnimated = document
				.getAnimations()
				.some(
					({ effect }) =>
						effect instanceof KeyframeEffect && effect.pseudoElement?.includes("(photo-1)"),
				);
		}, failed);
		transition.finished.then(() => {
			seen.finished = now();
		}, failed);

		return transition;
	};
}

const now = (page: Page): Promise<Moment> =>
	page.evaluate(() => ({ t: performance.now(), path: location.pathname }));

/** Gives a late transition time to start, then waits until every one has finished or failed. */
async function transitionsSettled(page: Page) {
	await page.waitForTimeout(LATE_MS);
	await page.waitForFunction(() => window.transitions.every((t) => t.finished || t.error), null, {
		timeout: 5000,
	});
}

/** One visit in a fresh browser, so no page is left over from an earlier one. */
async function visit(): Promise<TraceEvent[]> {
	const browser = await chromium.launch({ args: chromiumArgs });

	try {
		const page = await browser.newPage();
		await page.addInitScript(watchTransitions);
		await page.goto(url);
		const gallery = page.getByRole("heading", { name: "Gallery" });
		await gallery.waitFor();
		const shown = await now(page);
		await page.waitForLoadState("networkidle"); // <Link> has prefetched the photo page

		const { t: clicked } = await now(page);
		await page.getByRole("link", { name: "A hill at sunset" }).click();
		await page.getByRole("heading", { name: "A hill at sunset" }).waitFor();
		await transitionsSettled(page);

		const { t: left } = await now(page);
		await page.goBack();
		await gallery.waitFor();
		const back = await now(page);
		await transitionsSettled(page);

		const transitions = await page.evaluate(() => window.transitions);

		return visitEvents({ shown, clicked, left, back, transitions });
	} finally {
		await browser.close();
	}
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: "ignore",
});

try {
	await waitForServer(server);
	await visit(); // warm-up: the first visit pays one-off startup costs
	const events = await visit();
	// Fails loudly on an event the vocabulary doesn't know, before anything is written.
	const trace: Trace = parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, { code }),
			events,
		},
		vocabulary,
	);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, JSON.stringify(trace.events));
} finally {
	server.kill();
}
