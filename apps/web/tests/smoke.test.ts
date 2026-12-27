import { type Browser, chromium, type Page } from "playwright";
import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
	afterAll,
	aroundEach,
	beforeAll,
	describe,
	expect,
	it,
	type TestContext,
} from "vite-plus/test";
import { captionProblems } from "@workspace/trace/steps-writing";
import { siteConfig } from "@/config/site";
import { handsOnRegistry } from "@/generated/experiments";
import {
	demoPath,
	experimentLink,
	experimentPath,
	listExperimentLinks,
	listStepsExperiments,
} from "@/lib/experiments";
import { pagesOf } from "@/lib/navigation";
import { isFinished, KEY, parseVisitor } from "@/lib/visitor";
import { isLocalNoise, startServer } from "./server";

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

// Tests run several at once, and Vitest's global hooks can't tell which one called them: keep each test's own.
const running = new AsyncLocalStorage<TestContext>();
aroundEach((runTest, context) => running.run(context, runTest));

/** Opens a page that records console errors and saves a screenshot if the test fails. Closed when its test ends. */
async function open(name: string) {
	const test = running.getStore();

	if (!test) {
		throw new Error("open() must be called inside a test");
	}

	const page = await browser.newPage();
	const errors: string[] = [];
	page.on("console", (msg) => {
		if (msg.type() === "error" && !isLocalNoise(origin, msg.location().url, msg.text())) {
			errors.push(msg.text());
		}
	});
	page.on("pageerror", (error) => errors.push(error.message));
	// One hook for both: a separate "failed" hook would run after the page is closed.
	test.onTestFinished(async ({ task }) => {
		try {
			if (task.result?.state === "fail") {
				await page.screenshot({ path: `test-results/${name}.png`, fullPage: true });
			}
		} finally {
			await page.close();
		}
	});

	return { page, errors };
}

/** Loads a Step and waits for hydration, so buttons and arrow keys work. */
async function goto(page: Page, path: string) {
	const res = await page.goto(origin + path, { waitUntil: "networkidle" });

	return res?.status();
}

// Without this, every check below could pass on the pages of an earlier build.
it("serves the pages of the build under test", async () => {
	const buildId = readFileSync(`${import.meta.dirname}/../.next/BUILD_ID`, "utf8");
	const stale: string[] = [];

	for (const path of ["/", "/experiments", "/factory", ...listExperimentLinks().flatMap(pagesOf)]) {
		const html = await (await fetch(origin + path)).text();

		if (!html.includes(buildId)) {
			stale.push(path);
		}
	}

	expect(stale).toEqual([]);
});

// ui-sdk's web.css delays a button's transitions by 0.3 s, which globals.css undoes.
it("buttons react at once", async () => {
	const { page } = await open("button-delay");
	const live = listStepsExperiments().find((entry) => entry.live);
	const late: string[] = [];

	for (const path of ["/experiments", ...(live ? [`/${live.slug}/1`] : [])]) {
		await goto(page, path);
		late.push(
			...(await page.getByRole("button").evaluateAll((buttons) =>
				buttons
					.filter((button) =>
						// One delay for each property, such as "0s, 0.3s".
						getComputedStyle(button)
							.transitionDelay.split(",")
							.some((delay) => parseFloat(delay) > 0),
					)
					.map((button) => button.ariaLabel ?? button.textContent),
			)),
		);
	}

	expect(late).toEqual([]);
});

describe.concurrent.each(listStepsExperiments())("$slug", ({ slug, experiment, live }) => {
	it.each(experiment.steps.map((step, i) => ({ n: i + 1, title: step.title })))(
		"Step $n renders without console errors",
		async ({ n, title }) => {
			const { page, errors } = await open(`${slug}-${n}`);
			expect(await goto(page, `/${slug}/${n}`)).toBe(200);
			expect(await page.locator("#step-title").textContent()).toBe(title);
			const visualization = page.locator('section[aria-label="Visualization"] > div').last();
			expect(await visualization.evaluate((el) => el.childElementCount)).toBeGreaterThan(0);
			// The caption is drawn from the Trace, so its limits are checked on the rendered text.
			const caption = page.locator(".iso-caption");

			if (await caption.count()) {
				expect(captionProblems((await caption.textContent()) ?? "")).toEqual([]);
			}

			expect(errors).toEqual([]);
		},
	);

	it("a shared Step names its own page and shows the Experiment's scene", async () => {
		const path = `/${slug}/${experiment.steps.length}`;
		const html = await (await fetch(`${origin}${path}`)).text();
		const meta = (pattern: RegExp) => html.match(pattern)?.[1];

		expect(meta(/<link rel="canonical" href="([^"]+)"/)).toMatch(new RegExp(`${path}$`));
		expect(meta(/<meta property="og:url" content="([^"]+)"/)).toMatch(new RegExp(`${path}$`));
		expect(meta(/<meta property="og:image" content="([^"]+)"/)).toContain("thumbnail");
	});

	// Without AI credentials (CI, a fresh clone) an AI Demo answers with a labelled Replay: that passes too.
	it.runIf(live)("Run live reaches the Visualization and stays on the next Step", async () => {
		const { page, errors } = await open(`${slug}-run`);
		expect(await goto(page, `/${slug}/1`)).toBe(200);
		await page.getByRole("button", { name: "Run live" }).click();
		const shown = page.locator('[data-trace="run"], [data-trace="replay"]');
		const done = shown.or(page.getByText(/^Run failed/));
		await done.first().waitFor({ timeout: 20_000 });
		expect(await page.getByText(/^Run failed/).count()).toBe(0);

		// A one-Step Experiment has nowhere to move to; the Run is still checked above.
		if (experiment.steps.length > 1) {
			await page.keyboard.press("ArrowRight");
			await page.waitForURL(`${origin}/${slug}/2`);
			expect(await shown.count()).toBe(1);
		}

		expect(errors).toEqual([]);
	});
});

type Visits = Record<string, (page: Page) => Promise<void>>;

/** What a visitor does on a Hands-on page, and each way to finish it, from the `visits.ts` of its package. A page may have none yet. */
async function visitsOf({ slug, preview }: { slug: string; preview: boolean }) {
	const dir = join(import.meta.dirname, "../../../experiments", slug, preview ? "preview" : "");
	const file = join(dir, "visits.ts");

	if (!existsSync(file)) {
		return { visits: [], finishes: [] };
	}

	const { visits, finishes = {} }: { visits: Visits; finishes?: Visits } = await import(
		pathToFileURL(file).href
	);

	return { visits: Object.entries(visits), finishes: Object.entries(finishes) };
}

const handsOnPages = await Promise.all(
	handsOnRegistry.map(async (entry) => ({ ...entry, ...(await visitsOf(entry)) })),
);

describe.concurrent.each(handsOnPages)("$slug, Hands-on", ({ visits, finishes, ...entry }) => {
	const { slug, preview, experiment } = entry;
	const path = preview ? `/preview/${slug}` : experimentPath(entry);
	const name = `${slug}-hands-on${preview ? "-preview" : ""}`;

	it("renders its page alone, without the site's header, side menu or footer", async () => {
		const { page, errors } = await open(name);
		// Wide enough for the side menu to show on the site's other pages.
		await page.setViewportSize({ width: 1600, height: 900 });

		expect(await goto(page, path)).toBe(200);
		await page.getByRole("heading", { level: 1, name: experiment.title }).waitFor();
		expect(await page.getByRole("banner").count()).toBe(0);
		expect(await page.getByRole("navigation", { name: "Experiments" }).count()).toBe(0);
		expect(await page.getByRole("contentinfo").count()).toBe(0);
		expect(errors).toEqual([]);
	});

	it("has a way back to every question, and Find lists them all", async () => {
		const { page, errors } = await open(`${name}-find`);
		await goto(page, path);

		await page.keyboard.press("ControlOrMeta+k");
		const find = page.getByRole("dialog", { name: "Every question" });
		const listed = await find.getByRole("option").count();
		await find.getByRole("switch", { name: "Dark theme" }).click();
		await page.locator("html.dark").waitFor();
		await find.getByRole("button", { name: "Close" }).click();
		await page.getByRole("link", { name: "All questions" }).click();
		await page.waitForURL(`${origin}/`);

		expect(listed).toBe(listExperimentLinks().length);
		expect(errors).toEqual([]);
	});

	it.for(visits)("%s", async ([title, visit]) => {
		const { page, errors } = await open(`${name}-${title.replaceAll(/\W+/g, "-")}`);
		await goto(page, path);

		await visit(page);

		// A visit may cut the network: the browser logs that by itself.
		expect(errors.filter((error) => !error.includes("net::ERR_FAILED"))).toEqual([]);
	});

	it.for(finishes)("is Finished after %s, and not before", async ([title, finish], { expect }) => {
		const { page, errors } = await open(`${name}-${title.replaceAll(/\W+/g, "-")}`);
		const link = experimentLink(entry);
		const finished = async () =>
			isFinished(parseVisitor(await page.evaluate((key) => localStorage.getItem(key), KEY)), link);
		await goto(page, path);
		const before = await finished();

		await finish(page);

		await expect.poll(finished).toBe(true);
		expect(before).toBe(false);
		expect(errors).toEqual([]);
	});

	it("keeps its tools on the screen of a phone, and off the end of its content", async () => {
		const { page } = await open(`${name}-phone`);
		await page.setViewportSize({ width: 360, height: 640 });
		await goto(page, path);

		const tools = page.getByRole("region", { name: "Page tools" });
		const buttons = await tools.getByRole("button").all();
		const boxes = await Promise.all(buttons.map((button) => button.boundingBox()));
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		const covered = await tools.evaluate(
			(bar) =>
				bar.getBoundingClientRect().top <
				(bar.previousElementSibling?.getBoundingClientRect().bottom ?? 0) - 1,
		);

		expect(boxes).toHaveLength(2);
		expect(boxes.every((box) => box && box.x >= 0 && box.x + box.width <= 360)).toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
		expect(covered).toBe(false);
	});

	it("ends with its Sources, a link to discuss it and a bookmark that survives a reload", async () => {
		const { page, errors } = await open(`${name}-end`);
		await goto(page, path);
		const end = page.getByRole("region", { name: "Sources" });
		const bookmark = (pressed: boolean) => end.getByRole("button", { name: "Bookmark", pressed });
		const sources = await end
			.getByRole("listitem")
			.getByRole("link")
			.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
		const discuss = await end.getByRole("link", { name: "Discuss on GitHub" }).getAttribute("href");

		await bookmark(false).click();
		await bookmark(true).waitFor();
		await page.reload();
		await bookmark(true).click();
		await bookmark(false).waitFor();

		expect(sources).toEqual(experiment.sources.map((source) => source.url));
		expect(discuss).toMatch(/\/discussions\?/);
		expect(errors).toEqual([]);
	});

	it.runIf(preview)("stays hidden while it is in preview", async () => {
		const text = async (from: string) => (await fetch(origin + from)).text();

		expect(await text(path)).toMatch(/<meta name="robots" content="noindex/);
		expect(await text("/sitemap.xml")).not.toContain("/preview/");
		expect(await text("/feed.xml")).not.toContain("/preview/");
	});

	it.runIf(!preview)("names its own address as the canonical one", async () => {
		const html = await (await fetch(origin + path)).text();

		expect(html).toContain(`<link rel="canonical" href="${siteConfig.url}${path}"`);
	});

	it.runIf(!preview && experiment.formerSteps)("sends its old Step links to its page", async () => {
		const res = await fetch(`${origin}${path}/${experiment.formerSteps}`, { redirect: "manual" });

		expect(res.status).toBe(307);
		expect(new URL(res.headers.get("location") ?? "", origin).pathname).toBe(path);
	});
});

it("keeps the Hands-on tools off the site's other pages", async () => {
	const { page } = await open("no-tools");
	const steps = listStepsExperiments()[0];

	for (const path of ["/", "/experiments", ...(steps ? [`/${steps.slug}/1`] : [])]) {
		await goto(page, path);

		expect(await page.getByRole("region", { name: "Page tools" }).count(), path).toBe(0);
	}
});

describe.concurrent("Navigation", () => {
	// Every Experiment, as the lists show them; and the Steps ones, for what only Steps have.
	const links = listExperimentLinks();
	const experiments = listStepsExperiments();
	const newest = experiments[0];
	// The PRD's walk-through runs on the newest Live Experiment with several Steps.
	const walk = experiments.find((e) => e.live && e.experiment.steps.length > 1);

	it.runIf(walk)(
		"→ moves to Step 2, progress survives a reload, Run live shows a Run or a Replay",
		async () => {
			const { page, errors } = await open("walk-through");
			// The progress shows in the sidebar, which needs 1536 px.
			await page.setViewportSize({ width: 1600, height: 900 });
			await goto(page, `/${walk?.slug}/1`);
			await page.keyboard.press("ArrowRight");
			await page.waitForURL(`${origin}/${walk?.slug}/2`);
			const progress = page.locator(`[data-progress="${walk?.slug}"]`);
			await progress.waitFor();
			// The progress is read from storage after hydration, so once it shows, Run live works too.
			await page.reload();
			await progress.waitFor();
			expect(page.url()).toBe(`${origin}/${walk?.slug}/2`);
			expect(await progress.textContent()).toContain(`2/${walk?.experiment.steps.length}`);
			await page.getByRole("button", { name: "Run live" }).click();
			// Without AI credentials (as in CI), an AI Experiment plays a labelled Replay instead.
			await page.locator('[data-trace="run"], [data-trace="replay"]').waitFor({ timeout: 20_000 });
			expect(errors).toEqual([]);
		},
	);

	it.runIf(newest)("bookmarks survive a reload and can be removed", async () => {
		const { page, errors } = await open("bookmark");
		// The sidebar shows from 1536 px; below that the same list opens from the top bar's menu.
		await page.setViewportSize({ width: 1600, height: 900 });
		await goto(page, `/${newest?.slug}/1`);
		const bookmark = page.getByRole("button", { name: "Bookmark", exact: true });
		const marked = page.getByRole("navigation", { name: "Experiments" }).getByRole("img", {
			name: "Bookmarked",
		});
		expect(await bookmark.getAttribute("aria-pressed")).toBe("false");
		await bookmark.click();
		await marked.waitFor();
		// Reloading the current URL leaves its RSC prefetch open, so wait for the page, not the network.
		await page.reload();
		await marked.waitFor();
		// The sidebar hydrates before the Experiment view: wait for the button's own state, don't read it once.
		await page.getByRole("button", { name: "Bookmark", exact: true, pressed: true }).waitFor();
		await bookmark.click();
		await marked.waitFor({ state: "detached" });
		expect(await bookmark.getAttribute("aria-pressed")).toBe("false");
		expect(errors).toEqual([]);
	});

	it.runIf(newest)(
		"links each Experiment to GitHub Discussions and the top bar to /feed.xml",
		async () => {
			const { page, errors } = await open("links");
			await goto(page, `/${newest?.slug}/1`);
			const discuss = page.getByRole("link", { name: "Discuss on GitHub" });
			expect(await discuss.getAttribute("href")).toMatch(/\/discussions\?/);
			expect(await page.getByRole("link", { name: "RSS feed" }).getAttribute("href")).toBe(
				"/feed.xml",
			);
			const feed = await fetch(`${origin}/feed.xml`);
			expect(feed.status).toBe(200);
			expect(feed.headers.get("content-type")).toContain("application/rss+xml");
			expect(await feed.text()).toContain(`<link>`);
			expect(errors).toEqual([]);
		},
	);

	it.runIf(newest)(
		"/ shows New, links each stack, and loads the Factory only near it",
		async () => {
			const { page, errors } = await open("home");
			expect(await goto(page, "/")).toBe(200);
			expect(page.url()).toBe(`${origin}/`);
			const cards = page.getByRole("region", { name: "New" }).getByRole("link");
			expect(await cards.count()).toBeGreaterThanOrEqual(Math.min(3, links.length));

			const stacks = page.getByRole("region", { name: "Explore by stack" }).getByRole("link");
			const tags = new Set(links.flatMap((e) => e.tags));
			expect(await stacks.count()).toBe(tags.size);
			expect(await stacks.first().getAttribute("href")).toMatch(/^\/experiments\?tag=/);

			const factory = page.getByRole("group", { name: /A factory floor/ });
			expect(await factory.count()).toBe(0);
			await page.getByRole("heading", { name: /this site builds itself/ }).scrollIntoViewIfNeeded();
			await factory.waitFor();

			const href = await cards.first().getAttribute("href");
			await cards.first().click();
			await page.waitForURL(`${origin}${href}`);
			expect(errors).toEqual([]);
		},
	);

	it.runIf(newest)(
		"/ tallies each stack's Finished Experiments once the visitor has started one",
		async () => {
			const tally = (page: Page) =>
				page
					.getByRole("region", { name: "Explore by stack" })
					.getByText(/\d+ of \d+ Finished/)
					.first();

			// A new visitor sees no tally: "0 of 7" would mean nothing to them.
			const fresh = await open("home-new-visitor");
			expect(await goto(fresh.page, "/")).toBe(200);
			// The server markup hides it too: wait until the browser has read stored progress.
			await fresh.page.locator("[data-loaded]").first().waitFor({ state: "attached" });
			expect(await tally(fresh.page).isVisible()).toBe(false);

			const { page, errors } = await open("home-tallies");
			const progress = Object.fromEntries(links.map((e) => [e.slug, e.finishedAt]));
			await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
				KEY,
				JSON.stringify({ progress, bookmarks: [] }),
			] as const);
			expect(await goto(page, "/")).toBe(200);
			await tally(page).waitFor();

			const tiles = page.getByRole("region", { name: "Explore by stack" }).getByRole("link");

			for (const tile of await tiles.all()) {
				expect(await tile.textContent()).toMatch(/(\d+) of \1 Finished/);
			}

			expect([...fresh.errors, ...errors]).toEqual([]);
		},
	);

	it.runIf(newest)("on a phone, the title and the Step's text open with the scene", async () => {
		const e = experiments.find((x) => x.experiment.steps.length > 1) ?? newest;
		const { page, errors } = await open("phone-step");
		await page.setViewportSize({ width: 390, height: 664 });
		expect(await goto(page, `/${e?.slug}/1`)).toBe(200);

		// The first screen: title, Step title, the scene's top, and Back/Next.
		const onFirstScreen = async (locator: ReturnType<Page["locator"]>) => {
			const box = await locator.boundingBox();

			return box !== null && box.y >= 0 && box.y < 664;
		};

		const top = page.locator("#step-title-top");
		expect(await top.textContent()).toBe(e?.experiment.steps[0]?.title);
		expect(
			await onFirstScreen(
				page
					.locator("p", { hasText: /^Experiments/ })
					.getByText(e?.experiment.title ?? "", { exact: true }),
			),
		).toBe(true);
		expect(await onFirstScreen(top)).toBe(true);
		expect(await onFirstScreen(page.locator('section[aria-label="Visualization"]'))).toBe(true);

		// Next swaps the text in place: the page stays at the top, with the scene below the text.
		await page.getByRole("link", { name: /^Next:/ }).click();
		await page.waitForURL(/\/2$/);
		await expect.poll(() => top.textContent()).toBe(e?.experiment.steps[1]?.title);
		expect(await page.evaluate(() => scrollY)).toBe(0);
		expect(await onFirstScreen(top)).toBe(true);
		expect(errors).toEqual([]);
	});

	it.runIf(newest)("ends the last Step with the Takeaway and a Next Experiment", async () => {
		const { page, errors } = await open("takeaway");
		const last = newest?.experiment.steps.length;
		await goto(page, `/${newest?.slug}/${last}`);
		const takeaway = page.getByRole("region", { name: "Takeaway" });
		await takeaway.getByText("Use it when").waitFor();
		await takeaway
			.getByRole("link", { name: newest?.experiment.takeaway.notWhen.source.title })
			.first()
			.waitFor();

		const next = page.getByRole("link", { name: /^Next Experiment:/ });
		const href = await next.getAttribute("href");
		await next.click();
		await page.waitForURL(`${origin}${href}`);
		expect(page.url()).not.toContain(`/${newest?.slug}/`);
		expect(errors).toEqual([]);
	});

	const predicting = experiments.find((e) => e.experiment.steps.some((step) => step.predict));

	it.runIf(predicting)("asks the Prediction, then answers it on the next Step", async () => {
		const { page, errors } = await open("prediction");
		const n = predicting?.experiment.steps.findIndex((step) => step.predict) ?? 0;
		const predict = predicting?.experiment.steps[n]?.predict;
		const wrong = predict?.choices.find((choice) => choice !== predict.answer) ?? "";
		await goto(page, `/${predicting?.slug}/${n + 1}`);
		await page.getByRole("button", { name: wrong }).click();
		await page.getByRole("link", { name: /^Next: / }).click();
		// The Step text is in the DOM twice (above the scene on a phone, in the side panel): check the one shown.
		const answer = page.getByRole("region", { name: "Prediction answered" });
		await answer.getByText("Not quite").waitFor();
		await answer.getByText(predict?.answer ?? "", { exact: true }).waitFor();
		await answer.getByText(`You guessed “${wrong}”.`).waitFor();
		expect(errors).toEqual([]);
	});

	it.runIf(newest)("/experiments filters by Tag from the URL and sorts by Topic", async () => {
		const { page, errors } = await open("experiments");
		const tag = newest?.experiment.tags[0] ?? "";
		const tagged = links.filter((e) => e.tags.some((t) => t === tag));
		expect(await goto(page, `/experiments?tag=${tag}`)).toBe(200);
		const cards = page.getByRole("region", { name: /Experiments/ }).getByRole("listitem");
		await page.getByRole("button", { name: tag, pressed: true }).waitFor();
		expect(await cards.count()).toBe(tagged.length);

		await page.getByRole("radio", { name: "A–Z" }).click();
		await page.waitForURL(`${origin}/experiments?tag=${tag}&sort=topic`);
		const sorted = tagged.map((e) => e.topic).sort((a, b) => a.localeCompare(b));
		// The URL changes before React re-renders the list, so wait for the order, don't read it once.
		await expect
			.poll(async () =>
				(await cards.locator("[data-topic]").allTextContents()).map((t) => t.trim()),
			)
			.toEqual(sorted);
		expect(errors).toEqual([]);
	});

	it.runIf(newest)("search finds an Experiment by its Topic and by its former title", async () => {
		const { page, errors } = await open("search-topic");
		const renamed = links.find((e) => e.formerTitle);
		expect(await goto(page, "/experiments")).toBe(200);
		await page.getByRole("button", { name: /Search Experiments/ }).click();
		const input = page.getByRole("combobox", { name: /Search Experiments/ });

		for (const query of [renamed?.topic ?? "", renamed?.formerTitle ?? ""]) {
			await input.fill(query);
			await page
				.getByRole("group", { name: "Experiments" })
				.getByRole("option", { name: renamed?.title })
				.waitFor();
		}

		expect(errors).toEqual([]);
	});

	it("/experiments filters by Level, and an Experiment page says what to know first", async () => {
		const { page, errors } = await open("levels");
		const advanced = links.filter((e) => e.level === "Advanced");
		expect(await goto(page, "/experiments?level=Advanced")).toBe(200);
		await page.getByRole("button", { name: "Advanced", pressed: true }).waitFor();
		const cards = page.getByRole("region", { name: /Experiments/ }).getByRole("listitem");
		await expect.poll(() => cards.count()).toBe(advanced.length);

		const linked = experiments.find((e) => e.experiment.prerequisite?.experiment);
		const first = links.find((e) => e.slug === linked?.experiment.prerequisite?.experiment);
		await goto(page, `/${linked?.slug}/1`);
		await page.getByRole("tab", { name: "About" }).click();
		const before = page.getByRole("tabpanel", { name: "About" });
		expect(await before.getByRole("link", { name: "Retest history" }).getAttribute("href")).toBe(
			`https://github.com/nass59/turborepo-nextjs/commits/main/experiments/${linked?.slug}/reference-trace.json`,
		);
		await before.getByRole("link", { name: first?.title }).click();
		await page.waitForURL(`${origin}${first?.path}`);
		expect(errors).toEqual([]);
	});

	it.runIf(newest)("lists every Experiment once in the sidebar", async () => {
		const { page, errors } = await open("sidebar");
		await page.setViewportSize({ width: 1600, height: 900 });
		await goto(page, `/${newest?.slug}/1`);
		const sidebar = page.getByRole("navigation", { name: "Experiments" });
		const titles = await sidebar.getByRole("listitem").allTextContents();
		expect(titles).toHaveLength(links.length);
		expect(errors).toEqual([]);
	});

	it.runIf(newest)(
		"opens the Experiments menu on a laptop screen and closes it on a link",
		async () => {
			const { page, errors } = await open("menu");
			await goto(page, `/${newest?.slug}/1`);
			const menu = page.getByRole("navigation", { name: "Experiments" });
			expect(await menu.isVisible()).toBe(false);
			await page.getByRole("button", { name: "Experiments", exact: true }).click();
			expect(await menu.getByRole("listitem").count()).toBe(links.length);
			const last = links.at(-1);
			await menu.getByRole("link", { name: new RegExp(last?.title ?? "") }).click();
			await page.waitForURL(`${origin}${last?.path}`);
			await menu.waitFor({ state: "hidden" });
			expect(errors).toEqual([]);
		},
	);

	it.runIf(newest && newest.experiment.steps.length > 1)(
		"⌘K search opens a Step by its title",
		async () => {
			const { page, errors } = await open("search");
			await goto(page, `/${newest?.slug}/1`);
			await page.keyboard.press("ControlOrMeta+k");
			const input = page.getByRole("combobox", {
				name: "Search Experiments, topics, Tags and Steps",
			});
			await input.waitFor();
			const last = newest?.experiment.steps.length ?? 1;
			await input.fill(newest?.experiment.steps[last - 1]?.title ?? "");
			await page.keyboard.press("Enter");
			await page.waitForURL(`${origin}/${newest?.slug}/${last}`);
			expect(errors).toEqual([]);
		},
	);
});

it.concurrent.each(
	["/", "/factory"].flatMap((path) => [320, 360].map((width) => ({ path, width }))),
)(
	"the header names the site as Beta on $path and fits a $width px phone",
	async ({ path, width }) => {
		const { page, errors } = await open(`beta-${path.slice(1) || "home"}-${width}`);
		await page.setViewportSize({ width, height: 640 });

		expect(await goto(page, path)).toBe(200);
		// Only the site's top bar is a banner: pages have their own <header> inside <main>.
		const header = page.getByRole("banner");
		const home = header.getByRole("link", { name: /beta/i });

		expect(await home.getAttribute("href")).toBe("/");
		// Every child of the flex link counts as a block, so the name may hold a space before the comma.
		expect(await home.ariaSnapshot()).toMatch(/link "Turborepo Next\.js ?, Beta"/);
		expect(await header.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
		expect(await header.evaluate((el) => el.getBoundingClientRect().height)).toBe(56);
		expect(errors).toEqual([]);
	},
);

it.concurrent.each(
	["/factory", ...listStepsExperiments().map(({ slug }) => `/${slug}/1`)].flatMap((path) =>
		[320, 360].map((width) => ({ path, width })),
	),
)("the figure title on $path stays readable on a $width px phone", async ({ path, width }) => {
	const { page, errors } = await open(`figure${path.replaceAll("/", "-")}-${width}`);
	await page.setViewportSize({ width, height: 640 });

	expect(await goto(page, path)).toBe(200);
	const plate = page.locator(".iso-plate").filter({ visible: true });
	const fig = plate.locator('[data-corner="fig"]');
	const title = plate.locator('[data-corner="title"]');
	await title.waitFor();
	const box = (el: Element) => {
		const { left, right, top, bottom } = el.getBoundingClientRect();

		return { left, right, top, bottom };
	};

	const plateBox = await plate.evaluate(box);
	const figBox = await fig.evaluate(box);
	const titleBox = await title.evaluate(box);
	const drawingTop =
		plateBox.top +
		(await plate.evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingTop)));

	const overlaps =
		figBox.left < titleBox.right &&
		titleBox.left < figBox.right &&
		figBox.top < titleBox.bottom &&
		titleBox.top < figBox.bottom;
	expect(overlaps).toBe(false);

	expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
	expect(titleBox.left).toBeGreaterThanOrEqual(plateBox.left);
	expect(titleBox.right).toBeLessThanOrEqual(plateBox.right);
	expect(titleBox.top).toBeGreaterThanOrEqual(plateBox.top);
	expect(titleBox.bottom).toBeLessThanOrEqual(drawingTop);

	const { scrollWidth, clientWidth } = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
	expect(errors).toEqual([]);
});

type Box = { left: number; right: number; top: number; bottom: number };

const intersects = (a: Box, b: Box) =>
	a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** The shown figure's boxes: its plate, its two top corners, and each speech bubble of the current Step. */
function readBubbles(plate: Element) {
	const box = (el: Element) => {
		const { left, right, top, bottom } = el.getBoundingClientRect();

		return { left, right, top, bottom };
	};

	const corners = [...plate.querySelectorAll('[data-corner="title"], [data-corner="fig"]')];
	const shown = [...plate.querySelectorAll<HTMLElement>('[data-say][aria-hidden="false"]')].filter(
		(el) => el.getClientRects().length > 0,
	);

	return {
		plate: box(plate),
		corners: corners.map(box),
		bubbles: shown.map((el) => {
			// On a phone the bubble's wrapper is positioned in the scene, so its offset parent is the scene.
			const scene = (el.parentElement?.offsetParent ?? plate).getBoundingClientRect();

			return {
				...box(el),
				text: el.textContent,
				speaker: scene.left + (scene.width * Number(el.dataset.say)) / 100,
				clipped: el.scrollWidth > el.clientWidth,
			};
		}),
	};
}

/** What is wrong with a Step's bubbles, in words, so a failure names the bubble. */
function bubbleProblems({ plate, corners, bubbles }: ReturnType<typeof readBubbles>) {
	// The browser rounds layout to fractions of a pixel.
	const slack = 0.5;

	// O(n²) in bubbles; a Step shows two at most.
	return bubbles.flatMap((bubble, i) => {
		const inside =
			bubble.left >= plate.left - slack &&
			bubble.right <= plate.right + slack &&
			bubble.top >= plate.top - slack &&
			bubble.bottom <= plate.bottom + slack;
		const overSpeaker =
			bubble.left <= bubble.speaker + slack && bubble.speaker <= bubble.right + slack;
		const checks = {
			"covers the figure's title": corners.some((corner) => intersects(bubble, corner)),
			"leaves the figure": !inside,
			"clips its text": bubble.clipped,
			"is not over its speaker": !overSpeaker,
			"overlaps another bubble": bubbles.slice(i + 1).some((other) => intersects(bubble, other)),
		};

		return Object.entries(checks)
			.filter(([, failed]) => failed)
			.map(([problem]) => `“${bubble.text}” ${problem}`);
	});
}

describe("Speech bubbles on a phone", () => {
	let found = 0;

	it.concurrent.each(
		listStepsExperiments().flatMap(({ slug, experiment }) =>
			[320, 360].map((width) => ({ slug, width, steps: experiment.steps.length })),
		),
	)(
		"$slug keeps them clear of the title and over their speaker at $width px",
		{ timeout: 60_000 },
		async ({ slug, width, steps }) => {
			const { page, errors } = await open(`bubbles-${slug}-${width}`);
			await page.setViewportSize({ width, height: 640 });
			const problems: string[] = [];

			for (let n = 1; n <= steps; n++) {
				expect(await goto(page, `/${slug}/${n}`)).toBe(200);
				const plate = page.locator(".iso-plate").filter({ visible: true });
				const step = await plate.evaluate(readBubbles);

				found += step.bubbles.length;
				problems.push(...bubbleProblems(step).map((problem) => `Step ${n}: ${problem}`));
			}

			expect(problems).toEqual([]);
			expect(errors).toEqual([]);
		},
	);

	// Without this, a renamed attribute would make every check above pass on nothing.
	it("finds bubbles to check", () => {
		expect(found).toBeGreaterThan(0);
	});
});

describe.concurrent("Footer", () => {
	const pages = ["/", "/experiments", "/factory"];
	const experiments = listStepsExperiments();
	const newest = experiments[0];
	// Only a Live Experiment with a Demo page has a /demos route; the others are a 404.
	const withDemo = experiments.find((e) => e.live?.Demo);
	const fileName = (path: string) => path.slice(1) || "home";

	it.each(pages)("%s ends with the site's name, tagline and links", async (path) => {
		const { page, errors } = await open(`footer-${fileName(path)}`);

		expect(await goto(page, path)).toBe(200);
		const footer = page.getByRole("contentinfo");
		await footer.waitFor();

		expect(await footer.count()).toBe(1);
		expect(await footer.getByText(siteConfig.name, { exact: true }).isVisible()).toBe(true);
		expect(await footer.getByText(siteConfig.tagline, { exact: true }).isVisible()).toBe(true);

		const nav = footer.getByRole("navigation", { name: "Footer", exact: true });
		const links = {
			"All Experiments": "/experiments",
			"How this site builds itself": "/factory",
			"RSS feed": "/feed.xml",
			GitHub: siteConfig.links.github,
			Discussions: siteConfig.links.discussions,
			X: siteConfig.links.twitter,
		};

		for (const [name, href] of Object.entries(links)) {
			const link = nav.getByRole("link", { name, exact: true });
			expect(await link.getAttribute("href")).toBe(href);
		}

		expect(errors).toEqual([]);
	});

	it.each(
		pages.flatMap((path) =>
			(["light", "dark"] as const).map((colorScheme) => ({ path, colorScheme })),
		),
	)("$path fits a 390 px phone in $colorScheme", async ({ path, colorScheme }) => {
		const { page, errors } = await open(`footer-${fileName(path)}-390-${colorScheme}`);
		await page.setViewportSize({ width: 390, height: 664 });
		await page.emulateMedia({ colorScheme });

		expect(await goto(page, path)).toBe(200);
		// The footer is streamed in a Suspense chunk, so it can appear just after the page loads.
		await page.getByRole("contentinfo").waitFor();
		const { scrollWidth, clientWidth } = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			clientWidth: document.documentElement.clientWidth,
		}));

		expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
		expect(errors).toEqual([]);
	});

	it("stays at the bottom of a screen taller than the page", async () => {
		const { page, errors } = await open("footer-tall");
		await page.setViewportSize({ width: 1280, height: 8000 });

		expect(await goto(page, "/experiments")).toBe(200);
		const footer = page.getByRole("contentinfo");
		await footer.waitFor();
		const { bottom, height } = await footer.evaluate((el) => ({
			bottom: el.getBoundingClientRect().bottom,
			height: innerHeight,
		}));

		expect(bottom).toBeGreaterThanOrEqual(height - 1);
		expect(errors).toEqual([]);
	});

	it.runIf(newest)("is not on an Experiment's Step", async () => {
		const { page, errors } = await open("footer-step");

		expect(await goto(page, `/${newest?.slug}/1`)).toBe(200);
		expect(await page.getByRole("contentinfo").count()).toBe(0);
		expect(errors).toEqual([]);
	});

	it.runIf(withDemo)("is not on a Demo page", async () => {
		const { page, errors } = await open("footer-demo");

		expect(await goto(page, demoPath(withDemo?.slug ?? ""))).toBe(200);
		expect(await page.getByRole("contentinfo").count()).toBe(0);
		expect(errors).toEqual([]);
	});

	// In order: two that match /[experiment]/[step], with the name of a page that has a footer as the
	// Experiment; one that matches /[experiment]; and one that matches no route.
	it.each(["/experiments/nope", "/factory/1", "/nope", "/nope/deeper/still"])(
		"is not on the 404 at %s",
		async (path) => {
			const { page, errors } = await open(`footer-404${path.replaceAll("/", "-")}`);
			const main = page.getByRole("main");

			await goto(page, path);
			await main.getByRole("heading", { level: 1, name: "Page not found", exact: true }).waitFor();

			const allExperiments = main.getByRole("link", { name: "All Experiments", exact: true });
			const homepage = main.getByRole("link", { name: "Homepage", exact: true });
			expect(await allExperiments.getAttribute("href")).toBe("/experiments");
			expect(await homepage.getAttribute("href")).toBe("/");
			expect(await page.getByRole("contentinfo").count()).toBe(0);
			// The browser logs the page's own 404 as a console error.
			expect(errors.filter((text) => !text.includes("404"))).toEqual([]);
		},
	);

	it.runIf(newest)("goes away when a card opens an Experiment", async () => {
		const { page, errors } = await open("footer-client-navigation");
		const footer = page.getByRole("contentinfo");
		await goto(page, "/experiments");
		await footer.waitFor();

		const cards = page.getByRole("region", { name: /Experiments/ }).getByRole("listitem");
		const card = cards.first().getByRole("link");
		const href = await card.getAttribute("href");
		await card.click();
		await page.waitForURL(`${origin}${href}`);

		await footer.waitFor({ state: "detached" });
		expect(errors).toEqual([]);
	});
});

it.concurrent.each(["light", "dark"] as const)(
	"the 404 page fits a 320 px phone in %s",
	async (colorScheme) => {
		const { page, errors } = await open(`404-320-${colorScheme}`);
		await page.setViewportSize({ width: 320, height: 640 });
		await page.emulateMedia({ colorScheme });

		await goto(page, "/nope/deeper/still");
		const main = page.getByRole("main");
		await main.getByRole("heading", { level: 1, name: "Page not found", exact: true }).waitFor();
		const { scrollWidth, clientWidth } = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			clientWidth: document.documentElement.clientWidth,
		}));

		expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
		// The browser logs the page's own 404 as a console error.
		expect(errors.filter((text) => !text.includes("404"))).toEqual([]);
	},
);

it("the Factory page renders its scene without console errors", async () => {
	const { page, errors } = await open("factory");
	expect(await goto(page, "/factory")).toBe(200);
	expect(await page.locator("figure.iso svg").count()).toBe(1);
	expect(errors).toEqual([]);
});
