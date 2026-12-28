import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "playwright";
import { expect } from "vite-plus/test";

// What a visitor does on the page. The site's browser check plays each one on the real build (ADR 0019).

const WAITS = "Waits for the server";
const GUESSES = "Shows a guess first";

const heart = (page: Page, name: string) => page.getByRole("button", { name: `${name}: like` });
const note = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });
const both = (page: Page) => page.getByRole("button", { name: "Press both hearts" });

/** Both hearts, as a visitor sees them now: liked or not. */
const liked = (page: Page) =>
	Promise.all(
		[WAITS, GUESSES].map(
			async (name) => (await heart(page, name).getAttribute("aria-pressed")) === "true",
		),
	);

/** Counts the requests to the Server Action. */
function countRequests(page: Page) {
	const sent = { count: 0 };
	page.on("request", (request) => {
		if (request.headers()["next-action"]) {
			sent.count++;
		}
	});

	return sent;
}

/** Long enough to look at the page while the server waits, however slow the machine. */
const slowDown = (page: Page) => page.getByRole("radio", { name: "5 times slower" }).click();

/** Makes the requests to the Server Action fail, until the function it returns is called. */
async function cutTheNetwork(page: Page) {
	await page.route("**/*", (route) =>
		route.request().headers()["next-action"] ? route.abort() : route.continue(),
	);

	return () => page.unroute("**/*");
}

/** Runs in the browser: whether the whole element is on the screen. */
function isOnScreen(element: Element) {
	const { top, bottom } = element.getBoundingClientRect();

	return top >= 0 && bottom <= window.innerHeight;
}

/** The timeline's card. */
const timeline = (page: Page) =>
	page.locator("section").filter({ hasText: "What happened, and when" });

const xray = (page: Page) => page.getByRole("button", { name: "X-ray" });

/** The events' card. A query by role skips what CSS hides, so there is none while X-ray is off. */
const eventsCard = (page: Page) =>
	page.locator("section").filter({ has: page.getByRole("heading", { name: /^The events of/ }) });

const guess = (page: Page, text: string) => page.getByRole("radio", { name: text });
const watch = (page: Page) => page.getByRole("button", { name: "Make it refuse, and watch" });

/** The answer to the Prediction, where a screen reader hears it. */
const answer = (page: Page) => note(page, "The heart changed at once, then went back");

/** One Depth: the tab that opens it, and what it shows. */
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const panel = (page: Page, name: string) => page.getByRole("tabpanel", { name });

/** The lines of a file that runs on the page, without their indentation. */
const linesOf = (file: string) =>
	readFileSync(join(import.meta.dirname, "try-it", file), "utf8")
		.trimEnd()
		.split("\n")
		.map((line) => line.trim());

/** The card that shows the code of one heart. */
const codeOf = (page: Page, name: string) => page.getByRole("region", { name: `Code: ${name}` });

/** The lines of code in a card, or only the marked ones, without their indentation and their mark. */
async function shownLines(page: Page, name: string, only = "ins, pre code > span") {
	const lines = await codeOf(page, name)
		.locator(only)
		.locator("> span:last-child")
		.allTextContents();

	return lines.map((line) => line.trim());
}

/** Makes a guess, watches the server refuse, and gives the answer the page shows. */
async function guessAndWatch(page: Page, text: string) {
	await guess(page, text).click();
	await watch(page).click();
	await note(page, "Refused. The heart went back").waitFor();
	await answer(page).waitFor();

	return answer(page).textContent();
}

/** The Challenge: its heart, what happened to it, and the change the visitor chooses. */
const challenge = (page: Page) => page.locator("section").filter({ hasText: "Can you repair" });
const repairHeart = (page: Page) => challenge(page).getByRole("button", { name: /: like/ });
const change = (page: Page, text: string) => challenge(page).getByRole("radio", { name: text });

/**
 * Presses the heart of the Challenge, and reads what a visitor sees: whether it is liked while the server checks, and
 * once the verdict shows.
 */
async function pressToRepair(page: Page, verdict: string) {
	const isLiked = async () => (await repairHeart(page).getAttribute("aria-pressed")) === "true";

	await repairHeart(page).click();
	await challenge(page).getByText("The server is checking").waitFor();
	const during = await isLiked();
	await challenge(page).getByRole("status").filter({ hasText: verdict }).waitFor();

	return { during, after: await isLiked() };
}

const REPAIR = "Keep the guess, and save the like after a yes";

/** Each way to finish the page (CONTEXT.md: Finished). The site checks that it remembers it after each one. */
export const finishes: Record<string, (page: Page) => Promise<void>> = {
	"repairing the button": async (page) => {
		await change(page, REPAIR).click();

		await pressToRepair(page, "Repaired:");
	},

	"showing the solution": async (page) => {
		await challenge(page).getByRole("button", { name: "Show the solution" }).click();

		await challenge(page).getByRole("status").filter({ hasText: "The solution:" }).waitFor();
		expect(await change(page, REPAIR).isChecked()).toBe(true);
	},
};

export const visits: Record<string, (page: Page) => Promise<void>> = {
	"shows one like at once and the other after the server's answer, with one request": async (
		page,
	) => {
		const sent = countRequests(page);
		await slowDown(page);

		await both(page).click();
		await note(page, "Nothing has changed yet").waitFor();
		const during = await liked(page);
		await note(page, `${WAITS}: Saved`).waitFor();
		await note(page, `${GUESSES}: Saved`).waitFor();

		expect(during).toEqual([false, true]);
		expect(await liked(page)).toEqual([true, true]);
		expect(sent.count).toBe(1);
	},

	"takes the guess back when the server refuses": async (page) => {
		await slowDown(page);
		await page.getByRole("switch", { name: "The server refuses" }).click();

		await both(page).click();
		await note(page, "Nothing has changed yet").waitFor();
		const during = await liked(page);
		await note(page, "Refused. The heart went back").waitFor();

		expect(during).toEqual([false, true]);
		expect(await liked(page)).toEqual([false, false]);
	},

	"counts fast repeated presses as one": async (page) => {
		const sent = countRequests(page);
		await slowDown(page);

		await heart(page, GUESSES).click({ clickCount: 5, delay: 10 });
		await heart(page, WAITS).click({ clickCount: 5, delay: 10 });
		// Forced: Playwright would wait until the button works again, and a visitor in a hurry doesn't.
		await both(page).click({ force: true });
		await note(page, `${GUESSES}: Saved`).waitFor();
		await note(page, `${WAITS}: Saved`).waitFor();

		expect(await liked(page)).toEqual([true, true]);
		expect(sent.count).toBe(2);
	},

	"goes back when the request fails, then saves when tried again": async (page) => {
		const sent = countRequests(page);
		const reconnect = await cutTheNetwork(page);

		await both(page).click();
		await note(page, "nothing was saved").waitFor();
		const failed = await liked(page);
		await reconnect();
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await note(page, `${WAITS}: Saved`).waitFor();
		await note(page, `${GUESSES}: Saved`).waitFor();

		expect(failed).toEqual([false, false]);
		expect(await liked(page)).toEqual([true, true]);
		expect(sent.count).toBe(2);
		expect(await both(page).evaluate((button) => button === document.activeElement)).toBe(true);
	},

	"tries only the failed heart again, and leaves the other one alone": async (page) => {
		await heart(page, WAITS).click();
		await note(page, `${WAITS}: Saved`).waitFor();
		const reconnect = await cutTheNetwork(page);

		await heart(page, GUESSES).press("Enter");
		await note(page, "Not saved. The heart went back").waitFor();
		await reconnect();
		await page.getByRole("button", { name: "Try again" }).click();
		await note(page, `${GUESSES}: Saved`).waitFor();

		expect(await liked(page)).toEqual([true, true]);
	},

	"shows the recorded press, then the visitor's own at real speed, whatever Slow time adds": async (
		page,
	) => {
		await timeline(page).getByText("Recorded earlier, on Next.js").waitFor();
		await slowDown(page);

		await both(page).click();
		await timeline(page).getByText("The server is still checking").waitFor();
		await note(page, `${GUESSES}: Saved`).waitFor();
		const words = await timeline(page).getByText("The server said yes at").allTextContents();
		const times = words.map((text) => Number(/said yes at (\d+) ms/.exec(text)?.[1]));

		expect(await timeline(page).getByText("Recorded earlier").count()).toBe(0);
		expect(times).toHaveLength(2);
		expect(times[0]).toBe(times[1]);
		// The server really waited 2000 ms. Only the 1600 ms of Slow time are left out.
		expect(times[0]).toBeGreaterThanOrEqual(399);
		expect(times[0]).toBeLessThan(1600);
	},

	"answers a right guess only once the visitor has watched the server refuse": async (page) => {
		await slowDown(page);
		await guess(page, "It changes, then goes back").click();
		const before = await answer(page).count();

		await watch(page).click();
		await note(page, "Nothing has changed yet").waitFor();
		const during = await answer(page).count();
		const heartsShow = await heart(page, GUESSES).evaluate(isOnScreen);
		await answer(page).waitFor();

		expect([before, during]).toEqual([0, 0]);
		expect(heartsShow).toBe(true);
		expect(await answer(page).textContent()).toContain("You guessed right.");
		expect(await liked(page)).toEqual([false, false]);
	},

	"says that staying changed is a wrong guess": async (page) => {
		expect(await guessAndWatch(page, "It changes, and stays changed")).toContain("Not quite.");
	},

	"says that not changing is a wrong guess": async (page) => {
		expect(await guessAndWatch(page, "It doesn't change at all")).toContain("Not quite.");
	},

	"shows the answer, without a verdict, to a visitor who skips the guess": async (page) => {
		await page.getByRole("button", { name: "Skip the guess, and watch" }).click();
		await answer(page).waitFor();

		expect(await answer(page).textContent()).toMatch(/^The heart changed at once/);
	},

	"presses both hearts as promised, even if the visitor presses one just before": async (page) => {
		await slowDown(page);
		await guess(page, "It changes, then goes back").click();

		await watch(page).click();
		// Forced: Playwright would wait until the page stops scrolling.
		await heart(page, WAITS).click({ force: true });
		await answer(page).waitFor({ timeout: 8000 });

		expect(await answer(page).textContent()).toContain("You guessed right.");
	},

	"keeps the answer back when the request fails, then gives it when tried again": async (page) => {
		const reconnect = await cutTheNetwork(page);
		await guess(page, "It changes, then goes back").click();

		await watch(page).click();
		await note(page, "nothing was saved").waitFor();
		const failed = await answer(page).count();
		await reconnect();
		await page.getByRole("button", { name: "Try again" }).click();
		await answer(page).waitFor();

		expect(failed).toBe(0);
	},

	"asks again after a new guess, with the keyboard alone": async (page) => {
		await guessAndWatch(page, "It changes, and stays changed");

		await guess(page, "It changes, and stays changed").press("ArrowDown");
		const changed = await answer(page).count();
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await answer(page).waitFor();

		expect(changed).toBe(0);
		expect(await answer(page).textContent()).toContain("You guessed right.");
	},

	"shows the code of the two files that run, and marks only the lines the first one lacks": async (
		page,
	) => {
		const marked = await shownLines(page, GUESSES, "ins");

		expect(await shownLines(page, WAITS)).toEqual(linesOf("waits.tsx"));
		expect(await shownLines(page, GUESSES)).toEqual(linesOf("guesses.tsx"));
		expect(await shownLines(page, WAITS, "ins")).toEqual([]);
		expect(marked).toContainEqual(expect.stringContaining("useOptimistic(liked)"));
		expect(marked.filter((line) => linesOf("waits.tsx").includes(line))).toEqual([]);
	},

	"leads an expert straight to the code and the challenge": async (page) => {
		const parts = {
			Code: "The code of both hearts",
			Challenge: "Can you repair this button?",
		};

		for (const [link, title] of Object.entries(parts)) {
			await page.getByRole("link", { name: link }).press("Enter");
			const heading = page.getByRole("heading", { name: title });

			await expect.poll(() => heading.evaluate(isOnScreen)).toBe(true);
		}
	},

	"opens Under the hood from its link, also after the visitor chose another Depth": async (
		page,
	) => {
		const link = page.getByRole("link", { name: "Under the hood" });
		await link.press("Enter");
		await panel(page, "Under the hood").waitFor();
		await expect.poll(() => tab(page, "Under the hood").evaluate(isOnScreen)).toBe(true);

		await tab(page, "Using it well").click();
		await panel(page, "Using it well").waitFor();
		await link.press("Enter");

		await panel(page, "Under the hood").waitFor();
	},

	"presses both hearts from the plain words, and says how soon each one changed": async (page) => {
		await page.getByRole("switch", { name: "The server refuses" }).click();
		await page.getByRole("button", { name: "Press both, and compare" }).click();

		await page.getByRole("link", { name: "Read the difference" }).click();
		const words = await panel(page, "In plain words").getByRole("status").textContent();

		expect(words).toMatch(/“Shows a guess first” changed after [\d.]+ ms/);
		expect(await liked(page)).toEqual([true, true]);
	},

	"says why for each of the four cases, and keeps the choices and the hearts": async (page) => {
		await both(page).click();
		await note(page, `${WAITS}: Saved`).waitFor();
		await tab(page, "Using it well").click();
		const cases = panel(page, "Using it well");

		for (const [question, choice, verdict] of [
			["A visitor likes a post", "Show a guess", "Good choice."],
			["A customer pays for an order", "Show a guess", "Risky."],
			["Someone renames a file of their own", "Wait for the server", "It works, but"],
			["A traveller books the last seat", "Wait for the server", "Good choice."],
		] as const) {
			await cases
				.getByRole("radiogroup", { name: question })
				.getByRole("radio", { name: choice })
				.click();
			await cases.getByRole("status").filter({ hasText: verdict }).last().waitFor();
		}

		await cases.getByText("To sum up:").waitFor();
		await tab(page, "In plain words").click();
		await tab(page, "Using it well").click();

		expect(await cases.getByRole("radio", { checked: true }).count()).toBe(4);
		expect(await liked(page)).toEqual([true, true]);
	},

	"sends one request for a fast double press on the same heart": async (page) => {
		const sent = countRequests(page);
		const events = eventsCard(page);
		await xray(page).click();
		await events.getByRole("heading", { name: "The events of a recorded press" }).waitFor();
		await tab(page, "Under the hood").click();
		const hood = panel(page, "Under the hood");

		await hood.getByRole("button", { name: "The same heart twice" }).click();
		await hood.getByText("Your other press sent nothing").waitFor();
		await events.getByRole("heading", { name: "The events of your last press" }).waitFor();

		expect(await events.getByText('ignored {"side":"guesses"}').count()).toBe(1);
		await events.getByRole("button", { name: "the heart did nothing" }).press("Enter");
		await events.getByText("onIgnored();").waitFor();
		expect(await liked(page)).toEqual([false, true]);
		expect(sent.count).toBe(1);
	},

	"shows the events only with X-ray on, and changes nothing else": async (page) => {
		const refuses = page.getByRole("switch", { name: "The server refuses" });
		await both(page).click();
		await note(page, `${WAITS}: Saved`).waitFor();
		await note(page, `${GUESSES}: Saved`).waitFor();
		await refuses.click();
		const before = await eventsCard(page).count();

		await xray(page).click();
		await eventsCard(page).waitFor();
		await xray(page).click();
		await eventsCard(page).waitFor({ state: "hidden" });

		expect(before).toBe(0);
		expect(await refuses.isChecked()).toBe(true);
		expect(await liked(page)).toEqual([true, true]);
	},

	"lists how long the server worked, without the wait that Slow time adds": async (page) => {
		const events = eventsCard(page);
		await xray(page).click();
		await slowDown(page);

		await heart(page, WAITS).click();
		await events.getByRole("heading", { name: "The events of your last press" }).waitFor();
		await events.getByText("The request left").waitFor();
		const words = await events.getByText(/^took \d+ ms$/).allTextContents();
		const times = words.map((text) => Number(/\d+/.exec(text)?.[0]));
		await events.getByRole("button", { name: "The server worked" }).press("Enter");
		await events.getByText("SERVER_WAIT * slower").waitFor();

		expect(times).toHaveLength(1);
		// The server really waited 2000 ms. A timer may end a little early.
		expect(times[0]).toBeGreaterThanOrEqual(399);
		expect(times[0]).toBeLessThan(1600);
	},

	"sends the second heart's request only once the first one has ended": async (page) => {
		const sent = countRequests(page);
		const events = eventsCard(page);
		await xray(page).click();
		await tab(page, "Under the hood").click();
		const hood = panel(page, "Under the hood");

		await hood.getByRole("button", { name: "One heart, then the other" }).click();
		const words = await hood.getByRole("status").filter({ hasText: "Two requests" }).textContent();
		const [, first, second] = /ended at (\d+) ms, the second at (\d+) ms/.exec(words ?? "") ?? [];

		// The second one is listed just after its heart changes, when the browser has told that it left.
		await events.getByText('left {"sides":["guesses"]}').waitFor();

		expect(await events.getByText('left {"sides":["waits"]}').count()).toBe(1);
		expect(await events.getByText("The request left").count()).toBe(2);
		expect(await events.getByText("The request waited behind another one").count()).toBe(1);
		// The server waits 400 ms for each. Sent together, both would end at about the same time.
		expect(Number(second) - Number(first)).toBeGreaterThanOrEqual(399);
		expect(await liked(page)).toEqual([true, true]);
		expect(sent.count).toBe(2);
	},

	"loses the like of the broken button, although the server said yes": async (page) => {
		await slowDown(page);

		const liked = await pressToRepair(page, "And the like is gone.");

		expect(liked).toEqual({ during: true, after: false });
	},

	"changes what the broken button does with each change, and says why": async (page) => {
		await slowDown(page);

		for (const [text, verdict, expected] of [
			["Keep the guess one second longer", "Not repaired:", { during: true, after: false }],
			["Show the guess after the server’s yes", "Not repaired:", { during: false, after: false }],
			["Save the like, and remove the guess", "Almost:", { during: false, after: true }],
			[REPAIR, "Repaired:", { during: true, after: true }],
		] as const) {
			await change(page, text).click();

			expect(await pressToRepair(page, verdict), text).toEqual(expected);
		}
	},

	"forgets a press when the visitor chooses another change before the answer": async (page) => {
		await slowDown(page);
		await repairHeart(page).click();
		await challenge(page).getByText("The server is checking").waitFor();

		await change(page, "Save the like, and remove the guess").click();
		await challenge(page).getByText("Press the heart.").waitFor();
		const liked = await pressToRepair(page, "Almost:");

		expect(liked).toEqual({ during: false, after: true });
	},

	"gives no verdict when the request fails, and lets the visitor press again": async (page) => {
		await change(page, REPAIR).click();
		const reconnect = await cutTheNetwork(page);

		await repairHeart(page).click();
		await challenge(page).getByText("The request failed").waitFor();
		expect(await challenge(page).getByText("Repaired:").count()).toBe(0);

		await reconnect();
		expect(await pressToRepair(page, "Repaired:")).toEqual({ during: true, after: true });
	},

	"opens and closes the hint": async (page) => {
		const button = challenge(page).getByRole("button", { name: "Hint" });
		const hint = challenge(page).getByText("When the action ends, React drops the guess and");

		await button.press("Enter");
		await hint.waitFor();
		await button.press("Enter");

		await hint.waitFor({ state: "hidden" });
	},
};
