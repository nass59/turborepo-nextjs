// node shoot.mjs <folder for pictures> <prototype> ... : a desktop and a phone picture of each, and its errors.
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { chromiumArgs } from "../apps/web/tests/chromium.ts";

const { chromium } = createRequire(new URL("../apps/web/package.json", import.meta.url))(
	"playwright",
);
const [out, ...names] = process.argv.slice(2);
const steps = {
	"1-archipelago": async (page) =>
		page.getByRole("button", { name: "Montalba" }).dispatchEvent("click"),
	"2-departures": async (page) =>
		page
			.getByRole("button", { name: /to Montalba/ })
			.first()
			.click(),
	"3-window-seat": async (page) => page.getByRole("button", { name: "Montalba" }).click(),
	"4-ticket": async (page) => page.getByRole("button", { name: /Tear/ }).click(),
	"5-pool": async (page) => page.getByRole("button", { name: "Montalba" }).click(),
};
await Promise.all(
	names.map(async (name) => {
		for (const [size, width, height] of [
			["desktop", 1440, 900],
			["phone", 390, 844],
		]) {
			const browser = await chromium.launch({
				args: [...chromiumArgs, "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
			});
			const page = await browser.newPage({ viewport: { width, height } });
			page.setDefaultTimeout(5000);
			page.on("pageerror", (e) => console.log(`${name} ${size} error: ${e.message}`));
			page.on(
				"console",
				(m) =>
					["error", "warning"].includes(m.type()) &&
					console.log(`${name} ${size} ${m.type()}: ${m.text().slice(0, 400)}`),
			);
			await page.goto(pathToFileURL(`${process.cwd()}/dist/${name}.html`).href);
			await page.waitForTimeout(3500);
			await page.screenshot({ path: `${out}/${name}-${size}.png` });
			const rate = await page.evaluate(
				() =>
					new Promise((done) => {
						let n = 0;
						const s = performance.now();
						const f = () =>
							performance.now() - s > 1000 ? done(n) : (n++, requestAnimationFrame(f));
						f();
					}),
			);
			await steps[name](page).catch((e) =>
				console.log(`${name} ${size} step: ${e.message.slice(0, 300)}`),
			);
			await page.waitForTimeout(6000);
			await page.screenshot({ path: `${out}/${name}-${size}-after.png` });
			console.log(`${name} ${size}: ${rate} frames a second`);
			await browser.close();
		}
	}),
);
