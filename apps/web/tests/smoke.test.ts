import { type BrowserContextOptions, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vite-plus/test";
import { ISLANDS } from "@/lib/islands";
import { chromiumArgs } from "./chromium";
import { isLocalNoise, startServer } from "./server";

// The one browser check (ADR 0016). A new page gets a line in PAGES.
const PAGES = [
	{ path: "/", title: "Fly between the six islands of the Tamarinds" },
	...ISLANDS.map(({ slug, name }) => ({ path: `/islands/${slug}`, title: name })),
];

let origin = "";
let stop = () => {};

beforeAll(async () => {
	({ origin, stop } = await startServer(3213));
});

afterAll(() => stop());

/** Opens a page in its own browser, closed when the test ends, and records its console errors. */
async function open(path: string, options?: BrowserContextOptions) {
	const browser = await chromium.launch({ args: chromiumArgs });
	onTestFinished(() => browser.close());

	const page = await browser.newPage(options);
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (msg) => {
		if (msg.type() === "error" && !isLocalNoise(origin, msg.location().url, msg.text())) {
			errors.push(msg.text());
		}
	});

	const response = await page.goto(origin + path, { waitUntil: "networkidle" });

	return { page, errors, status: response?.status() };
}

describe.each(PAGES)("$path", ({ path, title }) => {
	it("shows its title without a console error", async () => {
		const { page, errors, status } = await open(path);

		expect(status).toBe(200);
		expect(await page.getByRole("heading", { level: 1 }).textContent()).toBe(title);
		expect(errors).toEqual([]);
	});

	it.each(["light", "dark"] as const)("fits a 320 px phone in %s", async (colorScheme) => {
		const { page } = await open(path, { viewport: { width: 320, height: 640 }, colorScheme });

		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
	});
});

// An unknown Island keeps the status 200, because Next.js has already started to send the page. `noindex` is what
// keeps it out of search results.
it.each([
	{ path: "/nope", expected: 404 },
	{ path: "/islands/nope", expected: 200 },
])("says there is no page at $path, with a way back", async ({ path, expected }) => {
	const { page, status } = await open(path);

	expect(status).toBe(expected);
	await page.getByRole("heading", { level: 1, name: "Page not found" }).waitFor();
	expect(await page.locator('meta[name="robots"][content="noindex"]').count()).toBeGreaterThan(0);
	await page.getByRole("link", { name: "Go to the homepage" }).click();
	await page.waitForURL(`${origin}/`);
});

it("opens an Island from anywhere on its ticket", async () => {
	const { page } = await open("/");

	// The stub, far from the link's own text.
	const stub = page.getByText("MTB", { exact: true });
	await stub.scrollIntoViewIfNeeded();
	const box = await stub.boundingBox();
	await page.mouse.click((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);

	await page.waitForURL(`${origin}/islands/montalba`, { timeout: 5000 });
});

it("says that the airline is fictional", async () => {
	const { page } = await open("/");

	expect(await page.getByRole("contentinfo").textContent()).toContain("fictional");
});

it("links every Island from the map without JavaScript", async () => {
	const { page } = await open("/", { javaScriptEnabled: false });
	const map = page.getByRole("region", { name: "Map of the Tamarinds" });

	for (const { slug, name } of ISLANDS) {
		const link = map.getByRole("link", { name, exact: true });

		expect(await link.isVisible(), name).toBe(true);
		expect(await link.getAttribute("href")).toBe(`/islands/${slug}`);
	}
});

it("turns the site to night with the window's shade, and keeps it on the next visit", async () => {
	const { page } = await open("/islands/soleya", { colorScheme: "light" });

	await page.getByRole("switch", { name: "Night", checked: false }).click();

	await page.getByRole("switch", { name: "Night", checked: true }).waitFor();
	await page.reload();
	await page.getByRole("switch", { name: "Night", checked: true }).waitFor();
	expect(await page.locator("html").getAttribute("class")).toContain("dark");
	const colours = await page.evaluate(() =>
		["header a", "body"].map((part) => getComputedStyle(document.querySelector(part)!).color),
	);
	expect(new Set(colours).size, "the airline's name has the text's colour").toBe(1);
});

it("gives the map's title a poster's size", async () => {
	const { page } = await open("/", { viewport: { width: 1440, height: 900 } });
	const title = page.getByRole("heading", { level: 1 });

	expect(
		await title.evaluate((h1) => Number.parseFloat(getComputedStyle(h1).fontSize)),
	).toBeCloseTo(66.24, 1);
});
