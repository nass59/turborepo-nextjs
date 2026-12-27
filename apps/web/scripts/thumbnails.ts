import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isHandsOn, hasVersion, loadExperiment, previewDir } from "@workspace/trace/check";
import { chromiumArgs } from "@workspace/trace/chromium";
import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { forgetServedPages, startServer } from "../tests/server.ts";

// Shoots each Experiment into experiments/<slug>/thumbnail.png and thumbnail-dark.png: the homepage card in
// each theme, and the Open Graph image (#254). It shoots the scene at Step 1 or, on a Hands-on page, the element
// marked `data-thumbnail`. Needs `pnpm build` first. Pass slugs to shoot only those, with their version in preview
// if they have one. Reduced motion keeps the page still, so the shot is its resting frame.
const only = process.argv.slice(2);
const root = join(import.meta.dirname, "../../../experiments");
const slugs = readdirSync(root, { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => d.name)
	.filter((slug) => (only.length ? only.includes(slug) : hasVersion(join(root, slug))));
forgetServedPages();
const { origin, stop } = await startServer(3214);
// One browser per colour scheme: in the factory's sandbox, a browser runs in one process and can hold one page only.
const lightBrowser = await chromium.launch({ args: chromiumArgs });
const darkBrowser = await chromium.launch({ args: chromiumArgs });

/** Where to shoot an Experiment, and the folder its thumbnails go to. */
type Target = { dir: string; path: string };

/** An Experiment's live version, if it has one, and the one in preview when the Experiment was asked for by name. */
async function targetsOf(slug: string): Promise<Target[]> {
	const dir = join(root, slug);
	const preview = only.length ? previewDir(dir) : undefined;
	const targets: Target[] = [];

	if (hasVersion(dir)) {
		targets.push({ dir, path: isHandsOn(await loadExperiment(dir)) ? `/${slug}` : `/${slug}/1` });
	}

	if (preview) {
		targets.push({ dir: preview, path: `/preview/${slug}` });
	}

	return targets;
}

/** Shoots one page in one colour scheme into the target's folder. */
async function shoot(page: Page, { dir, path }: Target, file: string) {
	const errors: string[] = [];
	const onError = (error: Error) => errors.push(error.message);
	// Padded, because speech bubbles can sit just outside the drawing's box; everything but the
	// drawing is hidden, so the padding shows no legend or caption.
	const drawing = page.locator("[data-scene] svg").first().locator("..");
	const scene = page.locator("[data-thumbnail]").or(drawing).first();
	page.on("pageerror", onError);
	let drawn: boolean;

	// Errors are heard until the scene is drawn, so a late client error still explains a failure.
	try {
		await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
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
		throw new Error(`${path}: nothing to shoot is visible${why}`);
	}

	await scene.evaluate((el) => el.setAttribute("data-shot", ""));
	await page.addStyleTag({
		content: "body * { visibility: hidden } [data-shot], [data-shot] * { visibility: visible }",
	});
	const box = await scene.boundingBox();

	if (!box) {
		throw new Error(`${path}: the scene lost its box while being shot`);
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
		.toFile(join(dir, file));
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
		for (const target of await targetsOf(slug)) {
			await shoot(light, target, "thumbnail.png");
			await shoot(dark, target, "thumbnail-dark.png");
			console.log(`✓ ${target.path}`);
		}
	}
} finally {
	await Promise.all([lightBrowser.close(), darkBrowser.close()]);
	stop();
}
