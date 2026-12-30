import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { afterAll, beforeAll, expect, it, onTestFinished } from "vite-plus/test";
import { drawingFile } from "@/components/island-model/file";
import { ISLANDS } from "@/lib/islands";
import { chromiumArgs } from "./chromium";
import { installMeter } from "./drawing-meter";
import { startServer } from "./server";

// What a page may cost: docs/performance.md says where the numbers come from, and what to do when one is passed.
const PAGE_KB = { "/": 33, "/ticket": 11, "/about": 14, "/baggage": 15, island: 18 };
const SCRIPTS_KB = 250;
const DRAWING_KB = 3;
const MAP = { calls: 170, triangles: 130_000 };

let origin = "";
let stop = () => {};

beforeAll(async () => {
	({ origin, stop } = await startServer(3214));
});

afterAll(() => stop());

const zippedKb = async (path: string) => {
	const response = await fetch(origin + path);
	expect(response.status, path).toBe(200);

	return gzipSync(Buffer.from(await response.arrayBuffer())).length / 1000;
};

it.each([
	{ path: "/", most: PAGE_KB["/"] },
	{ path: "/ticket", most: PAGE_KB["/ticket"] },
	{ path: "/about", most: PAGE_KB["/about"] },
	{ path: "/baggage", most: PAGE_KB["/baggage"] },
	...ISLANDS.map(({ slug }) => ({ path: `/islands/${slug}`, most: PAGE_KB.island })),
])("keeps $path under $most kB of HTML", async ({ path, most }) => {
	expect(await zippedKb(path)).toBeLessThan(most);
});

it("keeps the scripts every page starts with under their budget", async () => {
	const html = await (await fetch(`${origin}/islands/soleya`)).text();
	const files = [...html.matchAll(/<script src="(\/_next\/[^"]+\.js[^"]*)"/g)].map(
		([, path = ""]) => path,
	);

	const sizes = await Promise.all([...new Set(files)].map(zippedKb));

	expect(sizes.length).toBeGreaterThan(0);
	expect(sizes.reduce((all, size) => all + size, 0)).toBeLessThan(SCRIPTS_KB);
});

it.each(ISLANDS)("keeps the drawing of $name under its budget", async ({ slug }) => {
	expect(await zippedKb(`/drawings/${drawingFile(slug)}`)).toBeLessThan(DRAWING_KB);
});

it("draws the whole map within its budget", async () => {
	const args = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
	const browser = await chromium.launch({ args: [...chromiumArgs, ...args] });
	onTestFinished(() => browser.close());
	// Small, because it is drawn without a graphics card: the size changes neither number.
	const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
	await page.addInitScript(installMeter);

	await page.goto(origin);
	await page.waitForFunction(() => window.meter.frames.length > 1, undefined, { timeout: 15_000 });
	const [frame] = await page.evaluate(() => window.meter.frames);

	expect(frame?.calls).toBeGreaterThan(0);
	expect(frame?.calls).toBeLessThan(MAP.calls);
	expect(frame?.triangles).toBeLessThan(MAP.triangles);
});
