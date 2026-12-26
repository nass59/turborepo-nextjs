import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { forgetServedPages, startServer } from "../tests/server.ts";

// Shoots each Experiment's scene at Step 1 into experiments/<slug>/thumbnail.png and
// thumbnail-dark.png: the homepage card in each theme, and the Open Graph image (#254). Needs `pnpm build` first. Pass slugs to shoot only those.
// Reduced motion keeps the scene still, so the shot is the Step's resting frame.
const only = process.argv.slice(2);
const root = join(import.meta.dirname, "../../../experiments");
const slugs = readdirSync(root, { withFileTypes: true })
	.filter((d) => d.isDirectory() && existsSync(join(root, d.name, "experiment.ts")))
	.map((d) => d.name)
	.filter((slug) => !only.length || only.includes(slug));
forgetServedPages();
const { origin, stop } = await startServer(3214);
// One browser per colour scheme: in the factory's sandbox, a browser runs in one process and can hold one page only.
const lightBrowser = await chromium.launch({ args: chromiumArgs });
const darkBrowser = await chromium.launch({ args: chromiumArgs });

/** Shoots one scene at Step 1 in one colour scheme into experiments/<slug>/<file>. */
async function shoot(page: Page, slug: string, file: string) {
	const errors: string[] = [];
	const onError = (error: Error) => errors.push(error.message);
	// Padded, because speech bubbles can sit just outside the drawing's box; everything but the
	// drawing is hidden, so the padding shows no legend or caption.
	const scene = page.locator("[data-scene] svg").first().locator("..");
	page.on("pageerror", onError);
	let drawn: boolean;

	// Errors are heard until the scene is drawn, so a late client error still explains a failure.
	try {
		await page.goto(`${origin}/${slug}/1`, { waitUntil: "networkidle" });
		// Measure only once the scene is laid out: a scene not drawn yet has no box (#308).
		drawn = await scene.waitFor({ state: "visible", timeout: 15_000 }).then(
			() => true,
			() => false,
		);
	} finally {
		page.off("pageerror", onError);
	}

	if (!drawn) {
		const why = errors.length ? `, page errors: ${errors.join(" | ")}` : ", no page error";
		throw new Error(`${slug}: no visible scene at Step 1${why}`);
	}

	await scene.evaluate((el) => el.setAttribute("data-shot", ""));
	await page.addStyleTag({
		content: "body * { visibility: hidden } [data-shot], [data-shot] * { visibility: visible }",
	});
	const box = await scene.boundingBox();

	if (!box) {
		throw new Error(`${slug}: the scene lost its box while being shot`);
	}

	const pad = 32;
	const shot = await page.screenshot({
		clip: {
			x: box.x - pad,
			y: box.y - pad,
			width: box.width + 2 * pad,
			height: box.height + 2 * pad,
		},
	});
	const { data } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
	// 1200x630 is the Open Graph size; `contain` pads the scene with its own corner colour.
	await sharp(shot)
		.resize(1200, 630, { fit: "contain", background: { r: data[0], g: data[1], b: data[2] } })
		.png()
		.toFile(join(root, slug, file));
}

try {
	const options = {
		viewport: { width: 1600, height: 1000 },
		deviceScaleFactor: 2,
		reducedMotion: "reduce",
	} as const;
	const light = await lightBrowser.newPage({ ...options, colorScheme: "light" });
	const dark = await darkBrowser.newPage({ ...options, colorScheme: "dark" });

	for (const slug of slugs) {
		await shoot(light, slug, "thumbnail.png");
		await shoot(dark, slug, "thumbnail-dark.png");
		console.log(`✓ ${slug}`);
	}
} finally {
	await Promise.all([lightBrowser.close(), darkBrowser.close()]);
	stop();
}
