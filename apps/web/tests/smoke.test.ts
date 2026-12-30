import { type BrowserContextOptions, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vite-plus/test";
import { OPENING_MS } from "@/components/archipelago/opening";
import { ISLANDS } from "@/lib/islands";
import { chromiumArgs } from "./chromium";
import { isLocalNoise, startServer } from "./server";

// The one browser check (ADR 0016). A new page gets a line in PAGES.
const PAGES = [
	{ path: "/", title: "Fly between the six islands of the Tamarinds" },
	{ path: "/ticket", title: "One ticket, any two islands" },
	{ path: "/about", title: "Up, a look at the sea, and down" },
	{ path: "/baggage", title: "Three bags, one small plane" },
	...ISLANDS.map(({ slug, name }) => ({ path: `/islands/${slug}`, title: name })),
];

let origin = "";
let stop = () => {};

beforeAll(async () => {
	({ origin, stop } = await startServer(3213));
});

afterAll(() => stop());

/** An empty page in its own browser, closed when the test ends. */
async function newPage(options?: BrowserContextOptions, args: string[] = []) {
	const browser = await chromium.launch({ args: [...chromiumArgs, ...args] });
	onTestFinished(() => browser.close());

	return browser.newPage(options);
}

/** Opens a page in its own browser, and records its console errors. */
async function open(path: string, options?: BrowserContextOptions, args?: string[]) {
	const page = await newPage(options, args);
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

/** Drawn in software, so it is the same picture on every machine, with or without a graphics card. */
const IN_3D = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

/** Waits until the 3D drawing has faded in, or says what the browser answered. */
async function start3d(page: Page) {
	// Safe: the server always sends the page's canvas.
	const hasFadedIn = () => getComputedStyle(document.querySelector("canvas")!).opacity === "1";

	await page.waitForFunction(hasFadedIn, undefined, { timeout: 15_000 }).catch(async () => {
		const hasWebGl = await page.evaluate(
			() => document.createElement("canvas").getContext("webgl2") !== null,
		);
		const said = (await page.consoleMessages()).map((message) => message.text());

		throw new Error(`No 3D. WebGL: ${hasWebGl}. Console: ${said.join(" | ")}`);
	});
}

/** The share of the pixels that clearly differ between two pictures of the same size, from 0 to 1. */
const difference = (page: Page, pictures: Buffer[]) =>
	page.evaluate(
		async (sources) => {
			const [a, b] = await Promise.all(
				sources.map(async (source) => {
					const image = new Image();
					image.src = `data:image/png;base64,${source}`;
					await image.decode();
					// Safe: a new canvas always gives its first 2D context.
					const pen = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
					pen.drawImage(image, 0, 0);

					return pen.getImageData(0, 0, image.width, image.height).data;
				}),
			);
			// O(n) in colour values, 1.8 million: a few milliseconds.
			const changed = a?.reduce(
				(sum, value, i) => sum + Number(Math.abs(value - (b?.[i] ?? 0)) > 24),
				0,
			);

			return (changed ?? 0) / (a?.length ?? 1);
		},
		pictures.map((picture) => picture.toString("base64")),
	);

/** Without 3D, which is slow to draw in CI: for what the 3D changes nothing to. */
const FLAT = ["--disable-3d-apis"];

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
	const { page, status } = await open(path, undefined, FLAT);

	expect(status).toBe(expected);
	await page.getByRole("heading", { level: 1, name: "Page not found" }).waitFor();
	expect(await page.locator('meta[name="robots"][content="noindex"]').count()).toBeGreaterThan(0);
	await page.getByRole("link", { name: "Go to the homepage" }).click();
	await page.waitForURL(`${origin}/`);
});

it("opens an Island from anywhere on its ticket", async () => {
	const { page } = await open("/", undefined, FLAT);

	// The stub, far from the link's own text.
	const stub = page.getByText("MTB", { exact: true });
	await stub.scrollIntoViewIfNeeded();
	const box = await stub.boundingBox();
	await page.mouse.click((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);

	await page.waitForURL(`${origin}/islands/montalba`, { timeout: 5000 });
});

it("says that the airline is fictional", async () => {
	const { page } = await open("/", undefined, FLAT);

	expect(await page.getByRole("contentinfo").textContent()).toContain("fictional");
});

it.each([
	{ link: "About", path: "/about" },
	{ link: "Baggage rules", path: "/baggage" },
])("leads to $path from the footer", async ({ link, path }) => {
	const { page } = await open("/ticket");

	await page.getByRole("contentinfo").getByRole("link", { name: link }).click();

	await page.waitForURL(origin + path);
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
	// Safe: every page has a header with the airline's link.
	const colours = await page.evaluate(() =>
		["header a", "body"].map((part) => getComputedStyle(document.querySelector(part)!).color),
	);
	expect(new Set(colours).size, "the airline's name has the text's colour").toBe(1);
});

it("gives the header back its own colour after a dark Island", async () => {
	const { page } = await open("/islands/montalba", { colorScheme: "light" }, FLAT);
	// Safe: every page has a header with the airline's link.
	const colourOf = (part: string) =>
		page.evaluate((selector) => getComputedStyle(document.querySelector(selector)!).color, part);
	const text = await colourOf("body");
	expect(await colourOf("header a"), "light on the green of Montalba").not.toBe(text);

	await page.getByRole("link", { name: "Get a ticket" }).click();
	await page.waitForURL(`${origin}/ticket`);
	await page.getByRole("combobox", { name: "From" }).waitFor();

	expect(await colourOf("header a")).toBe(text);
});

it("gives the map's title a poster's size", async () => {
	const { page } = await open("/", { viewport: { width: 1440, height: 900 } }, FLAT);
	const drawing = page.getByRole("heading", { level: 1 }).locator("svg");

	expect(await drawing.evaluate((svg) => svg.clientWidth)).toBeCloseTo(662, -1);
});

it("opens the map's title once per visit, until a key is pressed", async () => {
	const { page } = await open("/", undefined, FLAT);
	const place = () =>
		page
			.getByRole("heading", { level: 1 })
			.evaluate((title) => new DOMMatrix(getComputedStyle(title).transform).isIdentity);
	// Holds the opening, which a slow machine could let end before the test looks at it.
	await page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			animation.pause();
			animation.currentTime = 900;
		}
	});
	expect(await place(), "it opens away from its place").toBe(false);

	await page.keyboard.press("Shift");
	await expect.poll(place, { message: "a key ends it" }).toBe(true);

	await page.setViewportSize({ width: 500, height: 900 });
	await page.setViewportSize({ width: 1200, height: 700 });
	expect(await place(), "turning the screen doesn't open it again").toBe(true);

	await page.reload({ waitUntil: "commit" });
	await page.getByRole("heading", { level: 1 }).waitFor();
	expect(await place(), "a reload shows it in its place at once").toBe(true);
});

it("keeps each Island's link free on a phone without 3D", async () => {
	const { page } = await open("/", { viewport: { width: 360, height: 740 } }, FLAT);
	const links = page.getByRole("region", { name: "Map of the Tamarinds" }).getByRole("listitem");

	const covered = await links.getByRole("link").evaluateAll((all) =>
		all.flatMap((link) => {
			const { left, top, width, height } = link.getBoundingClientRect();
			const isFree = [0.1, 0.5, 0.9].every((share) =>
				link.contains(document.elementFromPoint(left + width * share, top + height / 2)),
			);

			return isFree ? [] : [link.textContent];
		}),
	);

	expect(await links.count()).toBe(6);
	expect(covered).toEqual([]);
});

it("remembers a title that opened before React started", async () => {
	const page = await newPage(undefined, FLAT);
	let startReact = () => {};

	const opened = new Promise<void>((resolve) => {
		startReact = resolve;
	});
	await page.route("**/*.js", async (route) => {
		await opened;
		await route.continue();
	});
	const openings = () =>
		page
			.getByRole("heading", { level: 1 })
			.evaluate((title) => title.getAnimations().map(({ playState }) => playState));

	await page.goto(origin, { waitUntil: "commit" });
	await expect.poll(openings, { timeout: 10_000 }).toEqual(["finished"]);
	// What waits for the title ends a little after it.
	await page.waitForTimeout(500);
	startReact();

	await expect.poll(openings, { timeout: 10_000 }).toEqual([]);
	await page.reload({ waitUntil: "commit" });
	expect(await openings(), "a reload doesn't open it again").toEqual([]);
});

it("changes Island on a phone with the arrow keys, not with the time of day", async () => {
	const phone = { viewport: { width: 390, height: 640 }, reducedMotion: "reduce" } as const;
	const { page } = await open("/", phone, IN_3D);
	await start3d(page);
	const map = page.getByRole("region", { name: "Map of the Tamarinds" });
	const slider = map.getByRole("slider", { name: "Time of day" });
	const shown = () => map.getByRole("link").allTextContents();
	const before = await slider.inputValue();
	const thumb = await slider.boundingBox();

	// From the track, on the right of the thumb, to far on its left.
	const y = (thumb?.y ?? 0) + (thumb?.height ?? 0) / 2;
	await page.mouse.move((thumb?.x ?? 0) + 50, y);
	await page.mouse.down();
	await page.mouse.move((thumb?.x ?? 0) - 90, y, { steps: 5 });
	await page.mouse.up();

	await expect.poll(() => slider.inputValue()).not.toBe(before);
	expect(await shown(), "the slider doesn't swipe").toEqual(["Maravelle"]);

	// The slider has the focus, and its own arrow keys.
	await slider.blur();
	await page.keyboard.press("ArrowRight");
	await expect.poll(shown).toEqual(["Isla Perdida"]);
});

describe("the pool of a missing page", () => {
	/** Small, because the pool is slow to draw without a graphics card, as in CI. */
	const DESKTOP = { viewport: { width: 800, height: 640 } } as const;

	it("rests with reduced motion", async () => {
		const { page } = await open("/nope", { ...DESKTOP, reducedMotion: "reduce" }, IN_3D);
		await start3d(page);
		const first = await page.screenshot();

		await page.waitForTimeout(700);

		expect(await difference(page, [first, await page.screenshot()])).toBeLessThan(0.001);
		expect(await page.getByText("throw a float").count()).toBe(0);
	});

	it("shows its title and the link without WebGL or JavaScript", async () => {
		const flat = await open("/nope", undefined, FLAT);
		const plain = await open("/nope", { javaScriptEnabled: false });

		for (const { page } of [flat, plain]) {
			expect(await page.getByRole("heading", { level: 1 }).isVisible()).toBe(true);
			expect(await page.getByRole("link", { name: "Go to the homepage" }).isVisible()).toBe(true);
		}
	});
});

it("lets Escape stop a page that opens, and gives the keyboard back to the Island's name", async () => {
	const page = await newPage({ viewport: { width: 800, height: 640 } }, IN_3D);
	// CI draws slowly: with the real half second, the page would open before Escape is pressed.
	await page.addInitScript((opening) => {
		const start = window.setTimeout.bind(window);
		const slower = (run: () => void, delay?: number) => {
			if (delay === opening) {
				document.documentElement.dataset.opening = "";
			}

			return start(run, delay === opening ? 6000 : delay);
		};

		Object.assign(window, { setTimeout: slower });
	}, OPENING_MS);
	await page.goto(origin);
	await start3d(page);
	const map = page.getByRole("region", { name: "Map of the Tamarinds" });
	// Hidden too: once the Island is chosen, its name leaves the screen.
	const name = map.getByRole("link", { name: "Montalba", exact: true, includeHidden: true });
	await name.press("Enter");
	const visit = map.getByRole("link", { name: "Visit Montalba" });
	await visit.waitFor();
	await visit.press("Enter");
	await page.locator("html[data-opening]").waitFor();

	await page.keyboard.press("Escape");

	await visit.waitFor({ state: "detached" });
	expect(await name.evaluate((link) => link === document.activeElement)).toBe(true);
});

describe("the ticket", () => {
	const myTrips = (page: Page) => page.getByRole("region", { name: "My trips" });

	it("is filled in and torn with the keyboard, and its stub is kept until it is thrown away", async () => {
		const { page, errors } = await open("/ticket", { reducedMotion: "reduce" });

		await page.getByRole("combobox", { name: "From" }).focus();
		await page.keyboard.press("Enter");
		await page.getByRole("option", { name: "Maravelle" }).waitFor();
		await page.keyboard.type("Isla");
		await page.keyboard.press("Enter");
		await page.getByRole("combobox", { name: "From" }).getByText("Isla Perdida").waitFor();
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await page.keyboard.type("Ana");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");

		// Only Maravelle has a direct Flight from Isla Perdida.
		const stub = myTrips(page).getByRole("listitem").filter({ hasText: "From PRD" });
		await stub.getByRole("heading", { name: "Maravelle" }).waitFor();
		await page.reload();
		await stub.getByText("Ana").waitFor();
		await stub.getByRole("button", { name: /^Throw away/ }).press("Enter");
		await stub.waitFor({ state: "detached" });
		expect(errors).toEqual([]);
	});

	const STILL_DESKTOP = {
		viewport: { width: 1440, height: 900 },
		reducedMotion: "reduce",
	} as const;
	const stubs = (page: Page) => myTrips(page).getByRole("listitem");
	const seeTorn = (page: Page) =>
		page.getByRole("button", { name: "Print another ticket" }).waitFor({ timeout: 10_000 });

	/** Pulls the 3D stub, on the right of the ticket, to the right or to the left. */
	async function pull(page: Page, distance: number) {
		await page.mouse.move(1150, 600);
		await page.mouse.down();
		await page.mouse.move(1150 + distance, 600, { steps: 3 });
		await page.mouse.up();
	}

	it("tears by hand, once, when the stub is pulled far enough", async () => {
		const { page } = await open("/ticket", STILL_DESKTOP, IN_3D);
		await start3d(page);

		await pull(page, 60);
		expect(await stubs(page).count(), "a short pull lets the stub go back").toBe(0);

		await pull(page, 280);
		await seeTorn(page);
		expect(await stubs(page).count()).toBe(1);
	});

	it("doesn't tear when a second finger lands on the ticket", async () => {
		const { page } = await open("/ticket", { ...STILL_DESKTOP, hasTouch: true }, IN_3D);
		await start3d(page);
		const touch = await page.context().newCDPSession(page);
		const holding = { x: 1150, y: 600, id: 1 };
		const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: (typeof holding)[]) =>
			touch.send("Input.dispatchTouchEvent", { type, touchPoints });

		await send("touchStart", [holding]);
		await send("touchStart", [holding, { x: 850, y: 600, id: 2 }]);
		await send("touchMove", [holding, { x: 848, y: 600, id: 2 }]);
		await send("touchEnd", []);

		expect(await stubs(page).count()).toBe(0);

		await send("touchStart", [holding]);
		await send("touchMove", [{ ...holding, x: 1400 }]);
		await send("touchEnd", []);
		await seeTorn(page);
		expect(await stubs(page).count(), "one finger still tears it").toBe(1);
	});

	it("shows the Island after a pull that ends over the ticket", async () => {
		const { page } = await open("/ticket", STILL_DESKTOP, IN_3D);
		const ticket = () => page.screenshot({ clip: { x: 200, y: 200, width: 800, height: 560 } });
		await start3d(page);
		await page.getByRole("button", { name: "Tear off the stub" }).click();
		await seeTorn(page);
		const island = await ticket();

		await page.getByRole("button", { name: "Print another ticket" }).click();
		await page.getByRole("button", { name: "Tear off the stub" }).waitFor();
		await pull(page, -200);
		await seeTorn(page);

		// Not the exact same pixels: the edges of the paper can differ a little from one drawing to the next.
		expect(await difference(page, [await ticket(), island])).toBeLessThan(0.01);

		await page.mouse.click(600, 500);
		expect(
			await difference(page, [await ticket(), island]),
			"a click turns it over",
		).toBeGreaterThan(0.05);
	});

	it("stays torn when the 3D ticket starts after the tear", async () => {
		const page = await newPage(STILL_DESKTOP, IN_3D);
		let letThreeLoad = () => {};

		const isTorn = new Promise<void>((resolve) => {
			letThreeLoad = resolve;
		});
		await page.route("**/*.js", async (route) => {
			const response = await route.fetch();

			if ((await response.text()).includes("WebGLRenderer")) {
				await isTorn;
			}

			await route.fulfill({ response });
		});
		await page.goto(`${origin}/ticket`);

		await page.getByRole("button", { name: "Tear off the stub" }).click();
		await seeTorn(page);
		letThreeLoad();
		await start3d(page);
		await pull(page, 280);

		expect(await stubs(page).count()).toBe(1);
	});

	it("starts in 3D even when its fonts don't load", async () => {
		const page = await newPage(STILL_DESKTOP, IN_3D);
		await page.route("**/*.woff2", (route) => route.abort());

		await page.goto(`${origin}/ticket`);

		await start3d(page);
	});

	it("tears flat without WebGL, and a double click tears only one stub", async () => {
		const { page } = await open("/ticket", undefined, FLAT);

		await page.getByRole("button", { name: "Tear off the stub" }).dblclick();

		await seeTorn(page);
		expect(await stubs(page).count()).toBe(1);
	});
});
