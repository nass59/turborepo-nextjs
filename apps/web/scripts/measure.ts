import { gzipSync } from "node:zlib";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import { chromiumArgs } from "../tests/chromium.ts";
import { type Frame, installMeter } from "../tests/drawing-meter.ts";
import { forgetServedPages, startServer } from "../tests/server.ts";

// How heavy the pages are and how fast the map is, on this machine. docs/performance.md says how to read it.
//   pnpm turbo run build --filter=web && node apps/web/scripts/measure.ts
const PATHS = [
	"/",
	"/islands/maravelle",
	"/islands/isla-perdida",
	"/ticket",
	"/about",
	"/baggage",
	"/nope",
];
const PHONE = {
	viewport: { width: 390, height: 844 },
	deviceScaleFactor: 3,
	hasTouch: true,
	isMobile: true,
};
const MAPS: { view: string; options: BrowserContextOptions; slowdown: number }[] = [
	{
		view: "desktop",
		options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
		slowdown: 1,
	},
	{ view: "phone, processor 4 times slower", options: PHONE, slowdown: 4 },
];
/** Headless Chromium draws in software unless it is told to use the graphics card. */
const args = [...chromiumArgs, "--enable-gpu", "--ignore-gpu-blocklist"];

if (process.platform === "darwin") {
	args.push("--use-angle=metal");
}

const kB = (bytes: number) => Math.round(bytes / 1000);
const sorted = (values: number[]) => [...values].sort((a, b) => a - b);
const mean = (values: number[]) =>
	(values.reduce((all, value) => all + value, 0) / values.length).toFixed(1);
const at = (values: number[], share: number) =>
	(sorted(values)[Math.floor((values.length - 1) * share)] ?? 0).toFixed(1);

/** Runs `use` in its own browser, with nothing in its cache. */
async function inBrowser<T>(use: (browser: Browser) => Promise<T>) {
	const browser = await chromium.launch({ args });

	try {
		return await use(browser);
	} finally {
		await browser.close();
	}
}

type Vitals = { lcp: number; cls: number; inp: number };

declare global {
	interface Window {
		vitals: Vitals;
	}
}

/** Main content, layout shifts and the slowest answer to a press, as the browser itself reports them. */
function watchVitals() {
	const vitals: Vitals = { lcp: 0, cls: 0, inp: 0 };
	window.vitals = vitals;
	new PerformanceObserver((list) => {
		vitals.lcp = list.getEntries().at(-1)?.startTime ?? vitals.lcp;
	}).observe({ type: "largest-contentful-paint", buffered: true });
	new PerformanceObserver((list) => {
		for (const entry of list.getEntries()) {
			vitals.cls +=
				"value" in entry && !("hadRecentInput" in entry && entry.hadRecentInput)
					? Number(entry.value)
					: 0;
		}
	}).observe({ type: "layout-shift", buffered: true });
	// Safe: browsers know `durationThreshold`, its type does not.
	new PerformanceObserver((list) => {
		vitals.inp = Math.max(vitals.inp, ...list.getEntries().map(({ duration }) => duration));
	}).observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
}

async function measurePage(origin: string, path: string) {
	const html = Buffer.from(await (await fetch(origin + path)).arrayBuffer());

	return inBrowser(async (browser) => {
		const page = await browser.newPage(PHONE);
		await page.addInitScript(watchVitals);
		const sizes: Promise<{ type: string; size: number }>[] = [];
		page.on("requestfinished", (request) => {
			const type = new URL(request.url()).pathname.split(".").at(-1) ?? "";
			sizes.push(
				request.sizes().then(({ responseBodySize }) => ({ type, size: responseBodySize })),
			);
		});
		await page.goto(origin + path, { waitUntil: "networkidle" });
		await page.getByRole("switch", { name: "Night" }).click();
		await page.waitForTimeout(400);
		const loaded = await Promise.all(sizes);
		const sum = (type: string) =>
			kB(loaded.filter((one) => one.type === type).reduce((all, { size }) => all + size, 0));
		const vitals = await page.evaluate(() => window.vitals);

		return {
			page: path,
			"HTML kB": kB(html.length),
			"HTML gzip kB": kB(gzipSync(html).length),
			"JS gzip kB": sum("js"),
			"SVG gzip kB": sum("svg"),
			"LCP ms": Math.round(vitals.lcp),
			CLS: vitals.cls.toFixed(3),
			"INP ms": vitals.inp,
		};
	});
}

const framesOf = async (page: Page, waits: boolean) => {
	await page.evaluate((on) => {
		window.meter.waits = on;
		window.meter.frames.length = 0;
	}, waits);
	await page.waitForTimeout(2000);

	return page.evaluate((): Frame[] => window.meter.frames);
};

async function measureMap(origin: string, { view, options, slowdown }: (typeof MAPS)[number]) {
	return inBrowser(async (browser) => {
		const page = await browser.newPage(options);
		await page.addInitScript(installMeter);
		const session = await page.context().newCDPSession(page);
		await session.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
		await page.goto(origin);
		await page.waitForFunction(() => window.meter?.frames.length > 0, undefined, {
			timeout: 30_000,
		});
		const shownAfter = await page.evaluate(() => Math.round(performance.now()));
		await page.waitForTimeout(1500);
		const free = await framesOf(page, false);
		const timed = await framesOf(page, true);
		await session.send("Performance.enable");
		await session.send("HeapProfiler.collectGarbage");
		const { metrics } = await session.send("Performance.getMetrics");
		const card = await page.evaluate(() => {
			const gl = document.createElement("canvas").getContext("webgl2");

			return String(
				gl?.getParameter(
					gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
				),
			);
		});
		console.log(`${view}: ${card}`);
		const wholes = timed.map(({ whole }) => whole);
		const scripts = free.map(({ script }) => script);

		return {
			map: view,
			"draw calls": Math.max(...free.map(({ calls }) => calls)),
			"triangles k": Math.round(Math.max(...free.map(({ triangles }) => triangles)) / 1000),
			"images/s": Math.round(
				1000 / (free.reduce((all, { sinceLast }) => all + sinceLast, 0) / free.length),
			),
			"JS ms": mean(scripts),
			"JS + card ms": mean(wholes),
			"slowest 5% ms": at(wholes, 0.95),
			"shown after ms": shownAfter,
			"JS memory MB": Math.round(
				(metrics.find(({ name }) => name === "JSHeapUsedSize")?.value ?? 0) / 1e6,
			),
			"shapes MB": Number(((await page.evaluate(() => window.meter.bytes)) / 1e6).toFixed(1)),
		};
	});
}

forgetServedPages();
const { origin, stop } = await startServer(3216);

try {
	const pages = [];
	const maps = [];

	// One after the other: side by side, they would slow each other down.
	for (const path of PATHS) {
		pages.push(await measurePage(origin, path));
	}

	for (const map of MAPS) {
		maps.push(await measureMap(origin, map));
	}

	console.table(pages);
	console.table(maps);
} finally {
	stop();
}
