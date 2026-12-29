import { type BrowserContextOptions, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vite-plus/test";
import { chromiumArgs } from "./chromium";
import { isLocalNoise, startServer } from "./server";

// The one browser check (ADR 0016). A new page gets a line in PAGES.
const PAGES = [{ path: "/", title: "Small planes between small islands" }];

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

it("answers 404 at an unknown address, with a way back", async () => {
	const { page, status } = await open("/nope");

	expect(status).toBe(404);
	await page.getByRole("link", { name: "Go to the homepage" }).click();
	await page.waitForURL(`${origin}/`);
});

it("says that the airline is fictional", async () => {
	const { page } = await open("/");

	expect(await page.getByRole("contentinfo").textContent()).toContain("fictional");
});
