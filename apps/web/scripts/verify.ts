import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromiumArgs } from "@workspace/trace/chromium";
import { type BrowserContextOptions, chromium, type Page } from "playwright";
import { forgetServedPages, isLocalNoise, startServer } from "../tests/server.ts";

// Uses the given pages like a visitor, for the `verify` skill (.claude/skills/verify), which says when and how.
//   node scripts/verify.ts /experiments "/before-you-click/2" [--do /abs/path/scenario.mjs]
const PORT = 3215;
const root = join(import.meta.dirname, "../../..");
const out = join(import.meta.dirname, "../test-results/verify");

const phone = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true };
const desktop = { viewport: { width: 1440, height: 900 } };
const looks = {
	"phone-light": { ...phone, colorScheme: "light" },
	"phone-dark": { ...phone, colorScheme: "dark" },
	"desktop-light": { ...desktop, colorScheme: "light" },
	"desktop-dark": { ...desktop, colorScheme: "dark" },
} as const satisfies Record<string, BrowserContextOptions>;

type Visit = {
	page: Page;
	path: string;
	view: string;
	/** Saves a screenshot named after the page, the view and `name`: the whole page, or only the screen. */
	shot: (name: string, area?: "page" | "screen") => Promise<void>;
	/** Adds a line to the report: something tried that worked, or something broken. */
	ok: (text: string) => void;
	broken: (text: string) => void;
};

type Scenario = (visit: Visit) => Promise<void>;
type Result = {
	path: string;
	view: string;
	seconds: number;
	tried: string[];
	broken: string[];
	shots: string[];
};

const pathOf = (page: Page) => {
	const { pathname, search } = new URL(page.url());

	return pathname + search;
};

/** Opens `path` in its own browser, runs `use` on it, and reports what broke, console errors included. */
async function visit(
	origin: string,
	path: string,
	view: string,
	options: BrowserContextOptions,
	use: Scenario,
): Promise<Result> {
	const start = Date.now();
	const result: Result = { path, view, seconds: 0, tried: [], broken: [], shots: [] };
	const broken = (text: string) => result.broken.push(text);
	// One browser per page: in Claude Code's sandbox a browser can hold one page only (see chromiumArgs).
	const browser = await chromium.launch({ args: chromiumArgs });

	try {
		const page = await browser.newPage(options);
		page.on("pageerror", (error) => broken(`page error: ${error.message}`));
		page.on("console", (msg) => {
			if (msg.type() === "error" && !isLocalNoise(origin, msg.location().url, msg.text())) {
				broken(`console error: ${msg.text()}`);
			}
		});

		// The visitor comes from another page, so Back has somewhere wrong to go.
		await page.goto(`${origin}${path === "/factory" ? "/" : "/factory"}`);
		const res = await page.goto(origin + path, { waitUntil: "networkidle" });

		if (!res?.ok()) {
			broken(`answered ${res?.status()}`);
		}

		const shot: Visit["shot"] = async (name, area = "page") => {
			const file = `${path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}--${view}--${name}.png`;
			await page.screenshot({ path: join(out, file), fullPage: area === "page" });
			result.shots.push(file);
		};

		const ok = (text: string) => result.tried.push(text);
		await use({ page, path, view, shot, ok, broken });
	} catch (error) {
		// A round that stops early is a finding, not a crash: the other rounds still run.
		broken(`stopped: ${error instanceof Error ? error.message : String(error)}`);
	} finally {
		await browser.close();
		result.seconds = Math.round((Date.now() - start) / 1000);
	}

	return result;
}

/** Scrolls to the end so lazy parts load, then checks the width and takes the picture. */
const look: Scenario = async ({ page, shot, ok, broken }) => {
	const screens = await page.evaluate(() =>
		Math.min(Math.ceil(document.documentElement.scrollHeight / innerHeight), 30),
	);

	for (let i = 0; i < screens; i++) {
		await page.mouse.wheel(0, 700);
		await page.waitForTimeout(100);
	}

	// The wheel scrolls smoothly and may still be moving: go up at once, and only when it has stopped.
	await page.waitForTimeout(500);
	await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
	await page.waitForFunction(() => scrollY === 0, undefined, { timeout: 5000 });
	const extra = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);

	if (extra > 0) {
		broken(`scrolls sideways by ${extra} px`);
	}

	await shot("first-screen", "screen");
	await shot("look");
	ok("opened, scrolled to the end and photographed");
};

/** The focused element, and how it, its parents and its children are painted. */
function readFocus() {
	const el = document.activeElement;

	if (!el || el === document.body) {
		return null;
	}

	const parents = [el.parentElement, el.parentElement?.parentElement].filter((p) => p != null);
	const paint = () =>
		[el, ...parents, ...el.children]
			.map((part) => {
				const css = getComputedStyle(part);

				return [
					css.outline,
					css.boxShadow,
					css.border,
					css.background,
					css.color,
					css.textDecoration,
					css.opacity,
					css.fill,
					css.stroke,
					css.strokeWidth,
				].join();
			})
			.join("|");
	const focused = paint();
	const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 50);
	const { width, height } = el.getBoundingClientRect();

	if (el instanceof HTMLElement || el instanceof SVGElement) {
		el.blur();
		const visible = width > 0 && height > 0 && paint() !== focused;
		el.focus({ preventScroll: true });

		return { name: `${el.tagName.toLowerCase()} “${name}”`, visible };
	}

	return { name: el.tagName, visible: true };
}

/** Tabs through the page: every stop must look different from when it isn't focused. */
const tabThrough: Scenario = async ({ page, shot, ok, broken }) => {
	// A focus ring that fades in would still look unfocused when it is read.
	await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important }" });
	const hidden = new Set<string>();
	let stops = 0;

	for (; stops < 80; stops++) {
		await page.keyboard.press("Tab");
		const focus = await page.evaluate(readFocus);

		if (!focus) {
			break;
		}

		if (!focus.visible && !hidden.has(focus.name)) {
			hidden.add(focus.name);
			await shot(`no-focus-${hidden.size}`);
		}
	}

	if (stops === 0) {
		broken("Tab reaches nothing");
	}

	for (const name of hidden) {
		broken(`keyboard focus can't be seen on ${name}`);
	}

	ok(`pressed Tab through ${stops} stops`);
};

const stepLinks = (page: Page) => page.getByRole("navigation", { name: "Steps" }).getByRole("link");

/** On a Step, waits until the URL, the marked Step and the Step's text agree. False if they never do. */
async function stepsAgree(page: Page) {
	return page
		.waitForFunction(
			() => {
				const link = document.querySelector('nav[aria-label="Steps"] a[aria-current="step"]');
				const title = document.querySelector("#step-title")?.textContent;

				return link?.getAttribute("href") === location.pathname && title
					? link.textContent?.includes(title)
					: false;
			},
			undefined,
			{ timeout: 5000 },
		)
		.then(
			() => true,
			() => false,
		);
}

const keyboard: Scenario = async (visited) => {
	const { page, ok, broken } = visited;
	const { pathname } = new URL(page.url());

	if ((await stepLinks(page).count()) > 1) {
		const [there, back] = pathname.endsWith("/1")
			? ["ArrowRight", "ArrowLeft"]
			: ["ArrowLeft", "ArrowRight"];
		await page.keyboard.press(there);
		await page.waitForURL((url) => url.pathname !== pathname, { timeout: 5000 });
		await page.keyboard.press(back);
		await page.waitForURL((url) => url.pathname === pathname, { timeout: 5000 });

		if (!(await stepsAgree(page))) {
			broken("after the arrow keys, the URL and the Step shown differ");
		}

		ok("moved between Steps with the arrow keys");
	}

	await tabThrough(visited);
};

/** With reduced motion, the page must come to rest: two pictures a second apart are the same. */
async function stillness({ page, shot, ok, broken }: Visit, when: "at-first" | "after-scenario") {
	await page.waitForTimeout(3000);
	const before = await page.screenshot();
	await page.waitForTimeout(1000);
	const after = await page.screenshot();

	if (!before.equals(after)) {
		const names = await page.evaluate(() =>
			document
				.getAnimations()
				.filter((animation) => animation.playState === "running")
				.map((animation) =>
					animation instanceof CSSAnimation ? animation.animationName : "a transition or script",
				),
		);
		broken(`still moves with reduced motion: ${[...new Set(names)].join(", ") || "cause unknown"}`);
	}

	await shot(when);
	ok(`waited for the page to rest with reduced motion, ${when.replace("-", " ")}`);
}

/** Goes back once and expects the page the visitor was on just before. */
async function goBackTo(page: Page, expected: string, broken: Visit["broken"]) {
	await page.goBack({ waitUntil: "commit" });
	const arrived = await page
		.waitForURL((url) => url.pathname + url.search === expected, { timeout: 5000 })
		.then(
			() => true,
			() => false,
		);

	if (!arrived) {
		broken(`Back went to ${pathOf(page)} instead of ${expected}`);
	}

	return arrived;
}

/** Reloads and lets the page wake up. Not "networkidle": a reload can leave a prefetch open for 30 s. */
async function reload(page: Page) {
	await page.reload({ waitUntil: "load" });
	await page.waitForTimeout(500);
}

/** On a Step: Next clicked fast, then Back, then a reload in the middle of a move. */
async function hurryThroughSteps({ page, shot, ok, broken }: Visit) {
	const visited = [pathOf(page)];
	page.on("framenavigated", (frame) => {
		if (frame === page.mainFrame() && pathOf(page) !== visited.at(-1)) {
			visited.push(pathOf(page));
		}
	});
	// The last Step's button leads to the next Experiment instead: a visitor in a hurry clicks it all the same.
	const next = page.getByRole("link", { name: /^Next(?: Experiment)?: / });

	if ((await next.count()) === 0) {
		broken(`${pathOf(page)} has no Next link: fast clicks, Back and reload weren't tried`);

		return;
	}

	await next.click({ clickCount: 3, delay: 20 });
	await page.waitForTimeout(1500);

	if (visited.length === 1) {
		broken("clicking Next fast did nothing");

		return;
	}

	if (!(await stepsAgree(page))) {
		broken(`after fast clicks on Next, ${pathOf(page)} shows another Step`);
	}

	ok(`clicked Next 3 times fast: ${visited.join(" → ")}`);
	const arrived = await goBackTo(page, visited.at(-2) ?? "", broken);
	await shot("after-back");
	ok("went Back");

	if (!arrived) {
		return;
	}

	await next.click({ noWaitAfter: true });
	await reload(page);

	if (!(await stepsAgree(page))) {
		broken(`after a reload in the middle of a move, ${pathOf(page)} shows another Step`);
	}

	ok("clicked Next and reloaded at once");
}

/** On any page: each button clicked 3 times fast, then a link double-clicked, Back, and a reload. */
async function hurryAround({ page, path, shot, ok, broken }: Visit) {
	const buttons = await page.locator("button:visible:enabled").elementHandles();
	let clicked = 0;

	// A page can have dozens of buttons of the same kind: the first 12 are enough.
	for (const button of buttons.slice(0, 12)) {
		// An earlier click may have removed or disabled this one: that isn't a fault.
		if ((await button.isVisible()) && (await button.isEnabled())) {
			await button.click({ clickCount: 3, delay: 20, timeout: 5000 });
			clicked++;
			await page.keyboard.press("Escape");
			await page.waitForTimeout(200);
		}
	}

	await shot("after-fast-clicks");
	ok(`clicked ${clicked} of ${buttons.length} buttons 3 times fast`);
	await page.goto(new URL(path, page.url()).href, { waitUntil: "load" });
	await page.waitForTimeout(500);
	const heading = await page.locator("h1").first().textContent();
	const link = page.locator('main a[href^="/"]:visible').first();

	if ((await link.count()) > 0) {
		await link.dblclick();
		await page.waitForURL((url) => url.pathname + url.search !== path, { timeout: 5000 });
		await goBackTo(page, path, broken);
		ok("double-clicked the first link and went Back");
	}

	await reload(page);

	if ((await page.locator("h1").first().textContent()) !== heading) {
		broken("the title changed after Back and a reload");
	}

	ok("reloaded");
}

const hurry: Scenario = async (visited) => {
	const onStep = (await stepLinks(visited.page).count()) > 0;
	await (onStep ? hurryThroughSteps(visited) : hurryAround(visited));
};

/** Every round of one page, ready to start. */
function roundsOf(origin: string, path: string, scenario?: Scenario) {
	const round = (view: string, options: BrowserContextOptions, use: Scenario) => () =>
		visit(origin, path, view, options, use);
	const lookThenPlay: Scenario = async (visited) => {
		await look(visited);

		if (scenario) {
			await scenario(visited);
			await visited.shot("after-scenario");
			visited.ok("played the scenario");
		}
	};

	const still = { ...looks["desktop-light"], reducedMotion: "reduce" } as const;

	return [
		...Object.entries(looks).map(([view, options]) => round(view, options, lookThenPlay)),
		round("keyboard", looks["desktop-light"], keyboard),
		round("reduced-motion", still, async (visited) => {
			await stillness(visited, "at-first");

			if (scenario) {
				await scenario(visited);
				visited.ok("played the scenario");
				await stillness(visited, "after-scenario");
			}
		}),
		round("hurry", looks["phone-light"], hurry),
	];
}

/** Runs the rounds side by side, on half the processors at most, and keeps their order. */
async function runAll(rounds: (() => Promise<Result>)[]) {
	const results: Result[] = [];
	const queue = rounds.entries();
	const worker = async () => {
		for (const [i, round] of queue) {
			results[i] = await round();
		}
	};

	const workers = Math.max(1, Math.floor(availableParallelism() / 2));
	await Promise.all(Array.from({ length: workers }, worker));

	return results;
}

function report(results: Result[], seconds: number) {
	const lines = results.flatMap(({ path, view, seconds, tried, broken, shots }) => [
		`\n### ${path} · ${view} (${seconds} s)`,
		...broken.map((text) => `- ✗ ${text}`),
		...tried.map((text) => `- tried: ${text}`),
		...shots.map((file) => `- screenshot: ${relative(root, join(out, file))}`),
	]);
	const count = results.reduce((sum, { broken }) => sum + broken.length, 0);

	return [
		`${count} problem${count === 1 ? "" : "s"} found by the script in ${seconds} s.`,
		"The script can't judge how a page looks: open the screenshots before you conclude.",
		...lines,
		"",
	].join("\n");
}

function build() {
	const { status } = spawnSync("pnpm", ["turbo", "run", "build", "--filter=web"], {
		cwd: root,
		stdio: ["ignore", "ignore", "inherit"],
	});

	if (status !== 0) {
		throw new Error("the build failed: run `pnpm turbo run build --filter=web` to see why");
	}
}

/** Fails while another run is using the port: called first, so that run keeps its build and its screenshots. */
async function checkPort() {
	const taken = await fetch(`http://localhost:${PORT}`).then(
		() => true,
		() => false,
	);

	if (taken) {
		throw new Error(`port ${PORT} is taken: wait for the other run, or stop what runs there`);
	}
}

/** Serves the site so that fast clicks on Run live cost nothing: AI Demos play a Replay. */
async function serve() {
	forgetServedPages();

	// Next.js lets a variable that is already set win over .env. The AI key is wrong, not empty: without a key, the
	// AI client would use the Vercel login of a linked checkout, and the Run would be real and paid for.
	process.env.AI_GATEWAY_API_KEY = "verify-never-pays";
	process.env.KV_REST_API_URL = "";

	return startServer(PORT);
}

/** Fails on a file without a scenario: skipped silently, it would look tried and found fine. */
async function loadScenario(file: string): Promise<Scenario> {
	const { default: scenario } = await import(pathToFileURL(resolve(file)).href);

	if (typeof scenario !== "function") {
		throw new Error(`${file} must have a function as its default export`);
	}

	return scenario;
}

const { values, positionals: paths } = parseArgs({
	allowPositionals: true,
	options: { do: { type: "string" } },
});

if (paths.length === 0 || paths.some((path) => !path.startsWith("/"))) {
	throw new Error("usage: node scripts/verify.ts /path [/path …] [--do scenario.mjs]");
}

const started = Date.now();
const scenario = values.do ? await loadScenario(values.do) : undefined;
await checkPort();
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
build();
// Before the server starts: startServer stops it on exit, and Ctrl+C or a kill must count as one.
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));
const { origin } = await serve();

const results = await runAll(paths.flatMap((path) => roundsOf(origin, path, scenario)));

const text = report(results, Math.round((Date.now() - started) / 1000));
writeFileSync(join(out, "report.md"), text);
console.log(text);
process.exit(results.some(({ broken }) => broken.length > 0) ? 1 : 0);
