import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseTrace, type Trace, type TraceEvent } from "@workspace/trace";
import { testedOn } from "@workspace/trace/check";
import { chromium, type Page } from "playwright";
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

		const ok = await fetch(url).then(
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
			new Promise<{ t: number; score: string; pending: boolean; call: string }[]>(
				(resolve, reject) => {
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

						if (
							now.score === last?.score &&
							now.pending === last.pending &&
							now.call === last.call
						) {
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
				},
			),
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
	const changes = (states: typeof goal) => states.slice(1);
	const [goalShown, confirmed, ...extraGoal] = changes(goal);
	const [offsideShown, rolledBack, ...extraOffside] = changes(offside);

	// Exactly two changes per shot: the guess, then the call. A flicker in between would show here.
	if (
		!goalShown ||
		!confirmed ||
		!offsideShown ||
		!rolledBack ||
		extraGoal.length ||
		extraOffside.length
	) {
		throw new Error(`unexpected scoreboard changes: ${JSON.stringify({ goal, offside })}`);
	}

	const event = (type: string, s: (typeof goal)[number]) => ({
		type,
		t: s.t,
		data: { score: s.score, pending: s.pending, call: s.call },
	});

	return [
		{ type: "shot", t: 0, data: { offside: false } },
		event("goal-shown", goalShown),
		event("goal-confirmed", confirmed),
		{ type: "offside-shot", t: offside[0]?.t ?? 0, data: { offside: true } },
		event("offside-shown", offsideShown),
		event("rolled-back", rolledBack),
	];
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: "ignore",
});
const browser = await chromium.launch();

try {
	await waitForServer(server);
	const page = await browser.newPage();
	await match(page); // warm-up: the first shots pay one-off startup costs
	const events = await match(page);
	// Fails loudly on an event the Steps can't read, before anything is written.
	const trace: Trace = parseTrace(
		{ testedOn: testedOn(import.meta.dirname), events },
		experiment.vocabulary,
	);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, trace.events.map((e) => `${e.type} ${e.t}ms`).join(", "));
} finally {
	await browser.close();
	server.kill();
}
