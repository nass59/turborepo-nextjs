import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parseTrace, type Trace } from "@workspace/trace";
import { demoHash, testedOn } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page, type Request } from "playwright";
import { code, STAGES, type Stage, type Visit, visitsEvents, vocabulary } from "./events.ts";

// Builds the Demo, serves it with `next start`, and visits each link once in headless Chromium: let
// the link prefetch, then click it. Notes which parts of the page arrive before the click.
// Usage: node record.ts [output file], defaults to reference-trace.json.
const out = process.argv[2] ?? "reference-trace.json";
const demo = join(import.meta.dirname, "demo");
const port = 3218;
const url = `http://localhost:${port}`;
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const QUIET_MS = 2000; // longer than the Demo's two Stand-ins together
const SETTLE_TIMEOUT_MS = 20_000;

/** The slug each link of the Demo leads to. Each is visited once per server, so its caches are cold. */
const slugs: Record<Stage, string> = { shell: "tuscany", prefetch: "norway", navigation: "japan" };
const WARM_UP_SLUG = "peru";

/** Text only that part of the page holds. */
const markers: Record<Stage, string> = {
	shell: "Your trip",
	prefetch: "Route map of",
	navigation: "Traveller reviews of",
};
const HOME_MARKER = "Pick a trip";

type ServerRender = { part: Stage; slug: string; t: number };

declare global {
	interface Window {
		/** When each text first appeared on screen, in epoch ms. */
		seen: Record<string, number>;
		clickedAt?: number;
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

/** Collects the line each cached function of the Demo logs when it really runs, not on a cache hit. */
function watchRenders(server: ChildProcess): ServerRender[] {
	const renders: ServerRender[] = [];

	if (!server.stdout) {
		throw new Error("next start has no output to read");
	}

	createInterface({ input: server.stdout }).on("line", (line) => {
		const [, stage, slug] = /^rendered (\w+) (\w+)$/.exec(line) ?? [];
		const part = STAGES.find((s) => s === stage);

		if (part && slug) {
			renders.push({ part, slug, t: Date.now() });
		}
	});

	return renders;
}

/** Runs in the browser, before the page's own code: lets only the link to `path` see that it is in view. */
function prefetchOnly(path: string) {
	const Native = window.IntersectionObserver;

	window.IntersectionObserver = class extends Native {
		constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
			super((entries, observer) => {
				const kept = entries.filter(
					({ target }) => target instanceof HTMLAnchorElement && target.pathname === path,
				);

				if (kept.length > 0) {
					callback(kept, observer);
				}
			}, options);
		}
	};
}

/** Runs in the browser, before the page's own code: notes when each text appears, and the click. */
function watchScreen(texts: string[]) {
	window.seen = {};
	const now = () => performance.timeOrigin + performance.now();

	new MutationObserver(() => {
		const onScreen = document.body?.innerText ?? "";

		for (const text of texts) {
			if (onScreen.includes(text)) {
				window.seen[text] ??= now();
			}
		}
	}).observe(document, { attributes: true, characterData: true, childList: true, subtree: true });

	document.addEventListener(
		"click",
		() => {
			window.clickedAt = now();
		},
		{ capture: true },
	);
}

/** Follows the page's requests, to know when they have all ended and when each one did. */
function watchNetwork(page: Page) {
	const requested: string[] = [];
	const finished: { request: Request; t: number }[] = [];
	const inFlight = new Set<Request>();
	let lastChange = Date.now();

	const ended = (request: Request) => {
		inFlight.delete(request);
		lastChange = Date.now();
	};

	page.on("request", (request) => {
		requested.push(new URL(request.url()).pathname);
		inFlight.add(request);
		lastChange = Date.now();
	});
	page.on("requestfailed", ended);
	page.on("requestfinished", (request) => {
		ended(request);
		finished.push({ request, t: lastChange });
	});

	/** Waits until no request has been in flight for `QUIET_MS`. */
	const settled = async () => {
		const deadline = Date.now() + SETTLE_TIMEOUT_MS;
		lastChange = Date.now();

		while (Date.now() < deadline) {
			if (inFlight.size === 0 && Date.now() - lastChange >= QUIET_MS) {
				return;
			}

			await new Promise((r) => setTimeout(r, 50));
		}

		throw new Error(`requests still in flight after ${SETTLE_TIMEOUT_MS} ms`);
	};

	return { requested, finished, settled };
}

type Network = ReturnType<typeof watchNetwork>;

/** When the first response holding each part finished, among the responses to `path` so far. */
async function downloads(
	finished: Network["finished"],
	path: string,
): Promise<Visit["downloaded"]> {
	const downloaded: Visit["downloaded"] = {};

	for (const { request, t } of finished) {
		if (new URL(request.url()).pathname !== path) {
			continue;
		}

		const body = (await (await request.response())?.text()) ?? "";

		for (const part of STAGES.filter((stage) => body.includes(markers[stage]))) {
			downloaded[part] ??= t;
		}
	}

	return downloaded;
}

/** Loads a page in a fresh browser, so nothing is left over from an earlier visit. */
async function inFreshBrowser<T>(use: (page: Page) => Promise<T>): Promise<T> {
	const browser = await chromium.launch({ args: chromiumArgs });

	try {
		return await use(await browser.newPage());
	} finally {
		await browser.close();
	}
}

/** The first visit pays one-off startup costs: pay them on a slug no link leads to. */
async function warmUp(page: Page) {
	await page.goto(`${url}/${WARM_UP_SLUG}`);
	await page.getByText(markers.navigation).waitFor();
}

async function visit(page: Page, link: Stage, renders: ServerRender[]): Promise<Visit> {
	const slug = slugs[link];
	const path = `/${slug}`;
	const network = watchNetwork(page);
	await page.addInitScript(prefetchOnly, path);
	await page.addInitScript(watchScreen, [HOME_MARKER, ...Object.values(markers)]);

	await page.goto(url);
	await network.settled(); // <Link> has prefetched all it wants
	const downloaded = await downloads(network.finished, path);

	await page.locator(`a[href="${path}"]`).click();
	await network.settled();
	const { seen, clicked } = await page.evaluate(() => ({
		seen: window.seen,
		clicked: window.clickedAt,
	}));

	const others = Object.values(slugs).filter(
		(s) => s !== slug && network.requested.includes(`/${s}`),
	);
	const shown = seen[HOME_MARKER];

	if (others.length > 0) {
		throw new Error(`prefetch="${link}": also requested ${others.join(", ")}`);
	}

	if (shown === undefined || clicked === undefined) {
		throw new Error(`prefetch="${link}": the home page was never shown or never clicked`);
	}

	return {
		link,
		shown,
		clicked,
		rendered: renders.filter((r) => r.slug === slug),
		downloaded,
		onScreen: {
			shell: seen[markers.shell],
			prefetch: seen[markers.prefetch],
			navigation: seen[markers.navigation],
		},
	};
}

execFileSync(process.execPath, [next, "build"], { cwd: demo, stdio: "inherit" });
const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
	cwd: demo,
	stdio: ["ignore", "pipe", "inherit"],
});

try {
	const renders = watchRenders(server);
	await waitForServer(server);
	await inFreshBrowser(warmUp);
	const visits: Visit[] = [];

	// One at a time: a visit must not slow down another one's timings.
	for (const link of STAGES) {
		visits.push(await inFreshBrowser((page) => visit(page, link, renders)));
	}

	// Fails loudly on an event the vocabulary doesn't know, before anything is written.
	const trace: Trace = parseTrace(
		{
			testedOn: testedOn(import.meta.dirname),
			demoHash: demoHash(import.meta.dirname, { code }),
			events: visitsEvents(visits),
		},
		vocabulary,
	);
	writeFileSync(out, `${JSON.stringify(trace, null, "\t")}\n`);
	console.log(`Wrote ${out}:`, JSON.stringify(trace.events));
} finally {
	server.kill();
}
