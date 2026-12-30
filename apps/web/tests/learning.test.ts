import { type BrowserContextOptions, chromium } from "playwright";
import { afterAll, beforeAll, expect, it, onTestFinished } from "vite-plus/test";
import { chromiumArgs } from "./chromium";
import { isLocalNoise, startServer } from "./server";

// The learning layer's own checks, apart so that they leave with it (packages/learning/README.md).
let origin = "";
let stop = () => {};

beforeAll(async () => {
	({ origin, stop } = await startServer(3216));
});

afterAll(() => stop());

/** Opens a page in its own browser, without 3D, and records its console errors. */
async function open(path: string, options?: BrowserContextOptions) {
	const browser = await chromium.launch({ args: [...chromiumArgs, "--disable-3d-apis"] });
	onTestFinished(() => browser.close());
	const page = await browser.newPage(options);
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (msg) => {
		if (msg.type() === "error" && !isLocalNoise(origin, msg.location().url, msg.text())) {
			errors.push(msg.text());
		}
	});
	await page.goto(origin + path, { waitUntil: "networkidle" });

	return { page, errors, button: page.getByRole("button", { name: "Behind this page" }) };
}

it("tells the Story on a 320 px phone without a console error", async () => {
	const { page, errors } = await open("/story", { viewport: { width: 320, height: 640 } });

	expect(await page.getByRole("heading", { level: 1 }).textContent()).toBe(
		"How this airline got its site",
	);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
	expect(errors).toEqual([]);
});

it("opens the panel with the keyboard, and gives the focus back to its button", async () => {
	const { page, errors, button } = await open("/islands/montalba");
	const panel = page.getByRole("dialog", { name: "Behind this page" });

	await button.press("Enter");
	await panel.getByRole("heading", { name: "A page for each island" }).waitFor();
	await page.keyboard.press("Escape");
	await panel.waitFor({ state: "hidden" });

	expect(await button.evaluate((element) => element === document.activeElement)).toBe(true);
	expect(errors).toEqual([]);
});

it("leads from the panel to its Chapter, and Back shows the page with the panel closed", async () => {
	const { page, button } = await open("/");

	await button.click();
	await page.getByRole("link", { name: "See the code and why" }).click();
	await page.waitForURL(`${origin}/story#map`);
	await page.goBack();
	await button.waitFor();

	expect(await page.getByRole("dialog").count()).toBe(0);
});

it("leads to the Story from a page without a Chapter, which has no button", async () => {
	const { page, button } = await open("/about");

	expect(await button.count()).toBe(0);
	await page.getByRole("link", { name: "How this site is built" }).click();
	await page.waitForURL(`${origin}/story`);
});

it("opens the Story when the panel can't load", async () => {
	const { page, button } = await open("/islands/montalba");
	await page.route("**/*.js", (route) => route.abort());

	await button.click();

	await page.waitForURL(`${origin}/story`);
});

it("keeps the panel open when its link opens in another tab", async () => {
	const { page, button } = await open("/islands/montalba");
	await button.click();

	await page
		.getByRole("link", { name: "See the code and why" })
		.click({ modifiers: ["ControlOrMeta"] });
	// Longer than the panel takes to close.
	await page.waitForTimeout(800);

	expect(await page.getByRole("dialog").isVisible()).toBe(true);
});
