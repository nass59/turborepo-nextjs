import { type Browser, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it, onTestFailed } from "vite-plus/test";
import { listExperiments } from "@/lib/experiments";
import { startServer } from "./server";

// ADR 0016: one generic browser check, built from the registry. Adding an Experiment needs no edit here.
let origin = "";
let stop = () => {};
let browser: Browser;

beforeAll(async () => {
	({ origin, stop } = await startServer(3213));
	browser = await chromium.launch();
});

afterAll(async () => {
	await browser?.close();
	stop();
});

/** Every local `next start` 404s on the Vercel Analytics script; nothing else is allowed. */
const allowed = (url: string, text: string) =>
	url === `${origin}/_vercel/insights/script.js` && text.includes("404");

/** Opens a page that records console errors and saves a screenshot if the test fails. Closed with the browser. */
async function open(name: string) {
	const page = await browser.newPage();
	const errors: string[] = [];
	page.on("console", (msg) => {
		if (msg.type() === "error" && !allowed(msg.location().url, msg.text())) errors.push(msg.text());
	});
	page.on("pageerror", (error) => errors.push(error.message));
	onTestFailed(async () => {
		await page.screenshot({ path: `test-results/${name}.png`, fullPage: true });
	});
	return { page, errors };
}

/** Loads a Step and waits for hydration, so buttons and arrow keys work. */
async function goto(page: Page, path: string) {
	const res = await page.goto(origin + path, { waitUntil: "networkidle" });
	return res?.status();
}

describe.each(listExperiments())("$slug", ({ slug, experiment, live }) => {
	it.each(experiment.steps.map((step, i) => ({ n: i + 1, title: step.title })))(
		"Step $n renders without console errors",
		async ({ n, title }) => {
			const { page, errors } = await open(`${slug}-${n}`);
			expect(await goto(page, `/${slug}/${n}`)).toBe(200);
			expect(await page.locator("#step-title").textContent()).toBe(title);
			const visualization = page.locator('section[aria-label="Visualization"] > div').last();
			expect(await visualization.evaluate((el) => el.childElementCount)).toBeGreaterThan(0);
			expect(errors).toEqual([]);
		},
	);

	it.runIf(live)("Run live reaches the Visualization and stays on the next Step", async () => {
		const { page, errors } = await open(`${slug}-run`);
		expect(await goto(page, `/${slug}/1`)).toBe(200);
		await page.getByRole("button", { name: "Run live" }).click();
		const done = page.locator('[data-trace="run"]').or(page.getByText(/^Run failed/));
		await done.first().waitFor({ timeout: 20_000 });
		expect(await page.getByText(/^Run failed/).count()).toBe(0);

		// A one-Step Experiment has nowhere to move to; the Run is still checked above.
		if (experiment.steps.length > 1) {
			await page.keyboard.press("ArrowRight");
			await page.waitForURL(`${origin}/${slug}/2`);
			expect(await page.locator('[data-trace="run"]').count()).toBe(1);
		}
		expect(errors).toEqual([]);
	});
});
