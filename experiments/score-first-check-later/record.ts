import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseTrace, resolveSteps, type Trace, type TraceEvent } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import { type BoardState, shotEvents } from "./board.ts";
import experiment from "./experiment.ts";

// Builds the Demo, serves it with `next start`, and opens it in headless Chromium. Two shots are
// timed in the page itself: one the server accepts, then one it rejects as offside.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3214;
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

/**
 * Runs in the browser: submits the form, then notes the time of each change to the scoreboard,
 * as the DOM changes, until `done` holds. Times are in ms from `start`.
 */
function shoot(page: Page, start: number, offside: boolean) {
	return page.evaluate(
		({ start, offside }) =>
			new Promise<BoardState[]>((resolve, reject) => {
				const score = document.querySelector<HTMLOutputElement>("#score");
				const call = document.querySelector("#call");
				const form = document.querySelector("form");
				const box = document.querySelector<HTMLInputElement>('input[name="offside"]');

				if (!score || !call || !form || !box) {
					reject(new Error("the Demo has no #score, #call, form or offside box"));

					return;
				}

				const read = () => ({
					t: Math.round((performance.now() - start) * 10) / 10,
					score: score.textContent ?? "",
					pending: score.dataset.pending === "true",
					call: call.textContent ?? "",
				});
				const seen = [read()];
				const before = seen[0]?.call;
				const observer = new MutationObserver(() => {
					const now = read();
					const last = seen.at(-1);

					if (now.score === last?.score && now.pending === last.pending && now.call === last.call) {
						return;
					}

					seen.push(now);

					// Settled: the server's call is on the page and nothing is pending.
					if (!now.pending && now.call !== before) {
						observer.disconnect();
						resolve(seen);
					}
				});
				observer.observe(form, {
					subtree: true,
					childList: true,
					characterData: true,
					attributes: true,
				});
				box.checked = offside;
				seen[0] = read();
				form.requestSubmit();
				setTimeout(() => reject(new Error("the shot did not settle within 5 s")), 5000);
			}),
		{ start, offside },
	);
}

/** Two shots in a row: a good one, then an offside one. */
async function match(page: Page): Promise<TraceEvent[]> {
	await page.goto(url);
	await page.waitForSelector("#score");
	const start = await page.evaluate(() => performance.now());
	const goal = await shoot(page, start, false);
	const offside = await shoot(page, start, true);

	return shotEvents(goal, offside);
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
// The browser starts first: if it can't, no server is left holding the port.
const browser = await chromium.launch({ args: chromiumArgs });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: "ignore",
});

try {
	await waitForServer(server);
	const page = await browser.newPage();
	await match(page); // warm-up: the first shots pay one-off startup costs
	const events = await match(page);
	// Fails loudly on an event or a Step the Trace can't serve, before anything is written.
	const trace: Trace = parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, experiment),
			events,
		},
		experiment.vocabulary,
	);
	resolveSteps(experiment.steps, trace, experiment.vocabulary);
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
