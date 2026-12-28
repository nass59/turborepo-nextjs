import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "playwright";
import { expect } from "vite-plus/test";

// What a visitor does on the page. The site's browser check plays each one on the real build (ADR 0019).

const NOTE = "Owes me 5 €";
const FULL_LIST = ["Farah", "Emil", "Dina", "Ada", "Bruno", "Chloé"];

/** The card with this title. Names, boxes and keys come back in several of them, so each query stays in its card. */
const card = (page: Page, title: string | RegExp) =>
	page.locator("section").filter({ has: page.getByRole("heading", { name: title }) });

const list = (page: Page) => card(page, "Who owes me what");
const timeline = (page: Page) => card(page, "What happened to each box");
/** Only with X-ray on: a query by role skips what CSS hides. */
const events = (page: Page) => card(page, /^The events of/);
const prediction = (page: Page) => card(page, "What if the key is a random number?");
const challenge = (page: Page) => card(page, "Can you repair this list?");

const xray = (page: Page) => page.getByRole("button", { name: "X-ray" });
const add = (page: Page) => page.getByRole("button", { name: "Add a row on top" });
const putBack = (page: Page) => page.getByRole("button", { name: "Put the list back" });
const key = (page: Page, name: string) =>
	card(page, "How does React recognise a row?").getByRole("radio", { name });
const box = (page: Page, name: string) =>
	list(page).getByRole("textbox", { name: `Note for ${name}` });
const status = (page: Page, text: string) =>
	list(page).getByRole("status").filter({ hasText: text });

/** Each row of a card from top to bottom, as "name: note". */
const rowsIn = (part: Locator) =>
	part
		.getByRole("textbox")
		.evaluateAll((inputs: HTMLInputElement[]) =>
			inputs.map((input) => `${input.name}: ${input.value}`),
		);

const rows = (page: Page) => rowsIn(list(page));

/** Runs in the browser: whether the top of the element is on the screen. */
function isOnScreen(element: Element) {
	const { top } = element.getBoundingClientRect();

	return top >= 0 && top < window.innerHeight;
}

/** The Prediction: a guess, the button that picks the random key, and the answer a screen reader hears. */
const guess = (page: Page, text: string) => prediction(page).getByRole("radio", { name: text });
const tryGuess = (page: Page) =>
	prediction(page).getByRole("button", { name: "Choose a random number, and try" });
const answer = (page: Page) =>
	prediction(page).getByRole("status").filter({ hasText: "The note disappeared" });

/** One Depth: the tab that opens it, and what it shows. */
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const panel = (page: Page, name: string) => page.getByRole("tabpanel", { name });

/** The lines of a file that runs on the page, without their indentation. */
const linesOf = (file: string) =>
	readFileSync(join(import.meta.dirname, "try-it", file), "utf8")
		.trimEnd()
		.split("\n")
		.map((line) => line.trim());

/** The lines of code in a card, or only the marked ones, without their indentation and their mark. */
async function shownLines(page: Page, name: string, only = "ins, pre code > span") {
	const lines = await page
		.getByRole("region", { name: `Code: ${name}` })
		.locator(only)
		.locator("> span:last-child")
		.allTextContents();

	return lines.map((line) => line.trim());
}

/** The Challenge: the key to try, and what the list looks like once Ada is removed. */
const change = (page: Page, text: string) => challenge(page).getByRole("radio", { name: text });
const removeAda = (page: Page) => challenge(page).getByRole("button", { name: "Remove Ada" });

async function removeAndRead(page: Page, verdict: string) {
	await removeAda(page).click();
	await challenge(page).getByRole("status").filter({ hasText: verdict }).waitFor();

	return rowsIn(challenge(page));
}

const LOAN = "Lent me a book";
const LOAN_LIST = ["Ada: ", `Bruno: ${LOAN}`, "Chloé: "];

/** Each way to finish the page (CONTEXT.md: Finished). The site checks that it remembers it after each one. */
export const finishes: Record<string, (page: Page) => Promise<void>> = {
	"repairing the list": async (page) => {
		await change(page, "The row’s id").click();

		await removeAndRead(page, "Repaired:");
	},

	"showing the solution": async (page) => {
		await challenge(page).getByRole("button", { name: "Show the solution" }).click();

		await challenge(page).getByRole("status").filter({ hasText: "The solution:" }).waitFor();
		expect(await change(page, "The row’s id").isChecked()).toBe(true);
	},
};

const START = [`Ada: ${NOTE}`, "Bruno: ", "Chloé: "];

/** Whether the page can scroll sideways. */
const overflows = (page: Page) =>
	page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

export const visits: Record<string, (page: Page) => Promise<void>> = {
	"leaves the note beside the new name, with the index": async (page) => {
		const before = await rows(page);

		await add(page).click();

		expect(before).toEqual(START);
		expect(await rows(page)).toEqual([`Dina: ${NOTE}`, "Ada: ", "Bruno: ", "Chloé: "]);
	},

	"loses the note, with a random number": async (page) => {
		await key(page, "A random number").click();
		const before = await rows(page);

		await add(page).click();

		expect(before).toEqual(START);
		expect(await rows(page)).toEqual(["Dina: ", "Ada: ", "Bruno: ", "Chloé: "]);
	},

	"keeps the note beside Ada, with the row's id": async (page) => {
		await key(page, "The row's id").click();

		await add(page).click();

		expect(await rows(page)).toEqual(["Dina: ", ...START]);
	},

	"moves a typed note too, and says so": async (page) => {
		await box(page, "Bruno").fill("Lent me a book");

		await add(page).click();

		expect(await rows(page)).toEqual([
			`Dina: ${NOTE}`,
			"Ada: Lent me a book",
			"Bruno: ",
			"Chloé: ",
		]);
		await timeline(page)
			.getByText("changed from Bruno to Ada. The box still says “Lent me a book”.")
			.waitFor();
	},

	"loses typed notes to a random number only when a row is added": async (page) => {
		await key(page, "A random number").click();
		await box(page, "Chloé").fill("Plays chess");

		// The page's own tools render parts of the page again, but never the list.
		await xray(page).click();
		await page.getByRole("radio", { name: "5 times slower" }).click();
		const during = await rows(page);
		await add(page).click();

		expect(during).toEqual([`Ada: ${NOTE}`, "Bruno: ", "Chloé: Plays chess"]);
		expect(await rows(page)).toEqual(["Dina: ", "Ada: ", "Bruno: ", "Chloé: "]);
	},

	"stops at six rows, however fast the presses": async (page) => {
		await add(page).click({ clickCount: 5, delay: 10 });
		await status(page, "The list is full").waitFor();
		// Forced: Playwright would wait until the button works again, and a visitor in a hurry doesn't.
		await add(page).click({ force: true });

		expect(await rows(page)).toEqual(FULL_LIST.map((name, i) => `${name}: ${i === 0 ? NOTE : ""}`));
		// The last press that added a row, not the ones that did nothing.
		await timeline(page).getByText("changed from Emil to Farah").waitFor();
	},

	"puts the list and the note back, and waits for another row": async (page) => {
		await timeline(page).getByText("Recorded earlier, on Next.js").waitFor();
		await box(page, "Bruno").fill("Lent me a book");
		await add(page).click();
		await timeline(page).getByText("Your last press").waitFor();

		await putBack(page).click();

		expect(await rows(page)).toEqual(START);
		await timeline(page).getByText("Key: the index. Add a row to see what happens.").waitFor();
	},

	"puts everything back when the key changes, and shows no result before a row is added": async (
		page,
	) => {
		await add(page).click();

		for (const [name, inSentence] of [
			["The row's id", "the row's id"],
			["A random number", "a random number"],
		] as const) {
			await key(page, name).click();

			expect(await rows(page)).toEqual(START);
			await timeline(page).getByText(`Key: ${inSentence}. Add a row`).waitFor();
			expect(
				await timeline(page)
					.getByText(/Box 1|React changed the page/)
					.count(),
			).toBe(0);
		}
	},

	"works with the keyboard alone, up to the full list and back": async (page) => {
		const hasFocus = (button: ReturnType<typeof add>) =>
			button.evaluate((element) => element === document.activeElement);

		await key(page, "The index").focus();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("ArrowDown");
		await add(page).focus();
		await page.keyboard.press("Enter");
		await page.keyboard.press("Space");
		await page.keyboard.press("Enter");
		const full = await rows(page);
		const stillThere = await hasFocus(add(page));
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");

		expect(full).toEqual(FULL_LIST.map((name) => `${name}: ${name === "Ada" ? NOTE : ""}`));
		expect(stillThere).toBe(true);
		expect(await rows(page)).toEqual(START);
		expect(await hasFocus(putBack(page))).toBe(true);
	},

	"says in words what the visitor's own press did, with each key": async (page) => {
		for (const [name, inSentence, words] of [
			["The index", "the index", "changed from Ada to Dina. The box still says “Owes me 5 €”."],
			["A random number", "a random number", "beside Ada, and “Owes me 5 €” went with it."],
			["The row's id", "the row's id", "Kept beside Ada. The box still says “Owes me 5 €”."],
		] as const) {
			await key(page, name).click();
			await add(page).click();

			await timeline(page)
				.getByText(`Your last press, measured in your browser, with ${inSentence}`)
				.waitFor();
			await timeline(page).getByText(words).waitFor();
			await timeline(page)
				.getByText(/React changed the page in (less than )?[\d.]+ ms/)
				.waitFor();
		}
	},

	"never scrolls sideways on a phone, even with a long note in the longest timeline": async (
		page,
	) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await key(page, "A random number").click();
		await add(page).click({ clickCount: 2, delay: 10 });
		await box(page, "Ada").fill("W".repeat(40));

		await add(page).click();
		await timeline(page)
			.getByText(`${"W".repeat(40)}” went with it`)
			.waitFor();

		expect(await overflows(page)).toBe(false);
	},

	"answers a right guess only once the visitor has added a row, and keeps the answer": async (
		page,
	) => {
		await guess(page, "It disappears").click();
		await tryGuess(page).click();
		const before = await answer(page).count();
		await prediction(page).getByRole("link", { name: "Go to the list" }).click();
		await expect.poll(() => list(page).evaluate(isOnScreen)).toBe(true);
		await box(page, "Bruno").fill("Plays chess");

		await add(page).click();
		await answer(page).waitFor();
		const emptied = await rows(page);
		await key(page, "The row's id").click();
		await add(page).click();

		expect(before).toBe(0);
		expect(emptied).toEqual(["Dina: ", "Ada: ", "Bruno: ", "Chloé: "]);
		expect(await answer(page).textContent()).toContain("You guessed right.");
	},

	"says that the two other guesses are wrong, and asks again after each new one": async (page) => {
		for (const text of ["It stays beside the same name", "It moves to another name"]) {
			await guess(page, text).click();
			expect(await answer(page).count()).toBe(0);

			await tryGuess(page).click();
			await add(page).click();
			await answer(page).waitFor();

			expect(await answer(page).textContent()).toContain("Not quite.");
		}
	},

	"shows the answer, without a verdict, to a visitor who skips the guess": async (page) => {
		await prediction(page).getByRole("button", { name: "Skip the guess, and try" }).click();

		await add(page).click();
		await answer(page).waitFor();

		expect(await answer(page).textContent()).toMatch(/^The note disappeared/);
	},

	"keeps the answer back after a row added with another key": async (page) => {
		await guess(page, "It disappears").click();
		await tryGuess(page).click();
		await key(page, "The index").click();

		await add(page).click();
		await timeline(page).getByText("with the index").waitFor();

		expect(await answer(page).count()).toBe(0);
	},

	"keeps the Prediction's button on a phone's screen, without the browser's help": async (page) => {
		await page.setViewportSize({ width: 360, height: 740 });
		// Not every browser corrects the scroll when something above the screen shrinks.
		await page.addStyleTag({ content: "* { overflow-anchor: none !important; }" });
		const button = prediction(page).getByRole("button", { name: /and try$/ });
		const heightOfTimeline = () =>
			timeline(page).evaluate((element) => Math.round(element.getBoundingClientRect().height));

		async function pressInMiddleOfScreen() {
			await button.evaluate((element) => element.scrollIntoView({ block: "center" }));
			const before = await heightOfTimeline();
			await button.click();
			await timeline(page).getByText("Key: a random number.").waitFor();

			expect(await button.evaluate(isOnScreen)).toBe(true);
			expect(await heightOfTimeline()).toBe(before);
		}

		// From the recorded press, then from a list that waits already.
		await pressInMiddleOfScreen();
		await pressInMiddleOfScreen();

		// From the visitor's own press: a random key draws the longest timeline.
		await add(page).click();
		await timeline(page).getByText("Your last press").waitFor();
		await pressInMiddleOfScreen();
	},

	"makes a guess and sees the answer with the keyboard alone": async (page) => {
		await guess(page, "It stays beside the same name").focus();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await add(page).press("Enter");
		await answer(page).waitFor();

		expect(await answer(page).textContent()).toContain("You guessed right.");
	},

	"shows the code of the two files that run, and marks only the lines the first one lacks": async (
		page,
	) => {
		const marked = await shownLines(page, "The row's id", "ins");

		expect(await shownLines(page, "The index")).toEqual(linesOf("by-index.tsx"));
		expect(await shownLines(page, "The row's id")).toEqual(linesOf("by-id.tsx"));
		expect(await shownLines(page, "The index", "ins")).toEqual([]);
		expect(marked).toContainEqual(expect.stringContaining("key={row.id}"));
		expect(marked.filter((line) => linesOf("by-index.tsx").includes(line))).toEqual([]);
	},

	"leads an expert straight to the code, Under the hood and the Challenge": async (page) => {
		const parts = {
			Code: "The code of the list",
			"Under the hood": "Go as deep as you like",
			Challenge: "Can you repair this list?",
		};

		for (const [link, title] of Object.entries(parts)) {
			await page.getByRole("link", { name: link }).press("Enter");
			const heading = page.getByRole("heading", { name: title });

			await expect.poll(() => heading.evaluate(isOnScreen)).toBe(true);
		}

		await panel(page, "Under the hood").waitFor();
	},

	"adds a row from the plain words, and reads which name the note ends beside": async (page) => {
		const words = panel(page, "In plain words");
		await key(page, "A random number").click();

		await words.getByRole("button", { name: "Add a row with the index" }).click();
		await words.getByText("“Owes me 5 €” moved from Ada to Dina.").waitFor();
		const withIndex = await rows(page);
		await words.getByRole("button", { name: "Add a row with the id" }).press("Enter");
		await words.getByText("“Owes me 5 €” stayed beside Ada.").waitFor();

		expect(withIndex).toEqual([`Dina: ${NOTE}`, "Ada: ", "Bruno: ", "Chloé: "]);
		expect(await rows(page)).toEqual(["Dina: ", ...START]);
		expect(await key(page, "The row's id").isChecked()).toBe(true);
	},

	"adds only one row for each hurried press from the plain words": async (page) => {
		await panel(page, "In plain words")
			.getByRole("button", { name: "Add a row with the index" })
			.click({ clickCount: 4, delay: 10 });

		expect(await rows(page)).toEqual([`Dina: ${NOTE}`, "Ada: ", "Bruno: ", "Chloé: "]);
	},

	"says why for each of the four cases, and keeps the choices": async (page) => {
		await tab(page, "Using it well").click();
		const cases = panel(page, "Using it well");

		for (const [question, choice, verdict] of [
			["The seven days", "The index is fine", "Good choice."],
			["A to-do list", "The index is fine", "The text would change rows."],
			["A form where", "Make it while rendering", "The text would disappear."],
			["One message form", "Change the key", "Good choice."],
		] as const) {
			const group = cases.getByRole("radiogroup", { name: question });
			await group.getByRole("radio", { name: choice }).click();
			await cases.getByRole("status").filter({ hasText: verdict }).last().waitFor();
		}

		await cases.getByText("To sum up:").waitFor();
		await tab(page, "In plain words").click();
		await tab(page, "Using it well").click();

		expect(await cases.getByRole("radio", { checked: true }).count()).toBe(4);
	},

	"opens each Depth and decides a case with the keyboard alone": async (page) => {
		await tab(page, "In plain words").focus();
		await page.keyboard.press("ArrowRight");
		await page.keyboard.press("Enter");
		const first = panel(page, "Using it well").getByRole("radio").first();
		await first.focus();
		await page.keyboard.press("Space");
		await panel(page, "Using it well").getByText("Good choice.").waitFor();

		await tab(page, "Using it well").focus();
		await page.keyboard.press("ArrowRight");
		await page.keyboard.press("Enter");

		await panel(page, "Under the hood").waitFor();
	},

	"shows the events of the recorded press, then of the visitor's own": async (page) => {
		const eventsOf = (text: string) => events(page).getByRole("listitem").filter({ hasText: text });
		const before = await events(page).count();
		await xray(page).click();
		await events(page).getByRole("heading", { name: "The events of a recorded press" }).waitFor();
		await events(page).getByRole("button", { name: "You added a row on top" }).press("Enter");
		await events(page).getByText("return row ? [row, ...rows] : rows;").waitFor();

		await key(page, "A random number").click();
		await timeline(page).getByText("Key: a random number.").waitFor();
		const waiting = await events(page).count();
		await add(page).click();
		await events(page).getByRole("heading", { name: "The events of your last press" }).waitFor();

		expect([before, waiting]).toEqual([0, 0]);
		expect(await events(page).getByText('pressed {"key":"random"}').count()).toBe(1);
		expect(await eventsOf("React removed").count()).toBe(3);
		expect(await eventsOf("React created").count()).toBe(4);

		await eventsOf("React created").first().getByRole("button").click();
		await eventsOf("React created").first().getByText("key={Math.random()}").waitFor();

		await box(page, "Bruno").fill("Plays chess");
		await xray(page).click();
		await events(page).waitFor({ state: "hidden" });

		expect(await box(page, "Bruno").inputValue()).toBe("Plays chess");
	},

	"keeps every note in place when rows are added at the bottom, however fast": async (page) => {
		await tab(page, "Under the hood").click();
		const hood = panel(page, "Under the hood");
		const button = hood.getByRole("button", { name: "Add a row at the bottom" });
		await hood.getByRole("textbox", { name: "Note for Chloé" }).fill("Plays chess");

		await button.press("Enter");
		const one = await rowsIn(hood);
		await button.click({ clickCount: 4, delay: 10 });
		await hood.getByText("6 rows, and the list is full.").waitFor();

		const kept = [`Ada: ${NOTE}`, "Bruno: ", "Chloé: Plays chess"];
		expect(one).toEqual([...kept, "Dina: "]);
		expect(await rowsIn(hood)).toEqual([...kept, "Dina: ", "Emil: ", "Farah: "]);
		// The list at the top is another one.
		expect(await rows(page)).toEqual(START);
	},

	"gives Bruno's note to Chloé in the broken list, then puts everything back": async (page) => {
		const before = await rowsIn(challenge(page));

		const after = await removeAndRead(page, "The note is beside Chloé now.");
		await challenge(page).getByRole("button", { name: "Put Ada back" }).click();

		expect(before).toEqual(LOAN_LIST);
		expect(after).toEqual(["Bruno: ", `Chloé: ${LOAN}`]);
		expect(await rowsIn(challenge(page))).toEqual(LOAN_LIST);
	},

	"starts a fresh list for each key of the Challenge, and says what it did": async (page) => {
		for (const [text, verdict, bruno] of [
			["A random number", "Not repaired:", ""],
			["The index and the name together", "Not repaired:", ""],
			["The row’s id", "Repaired:", LOAN],
		] as const) {
			await change(page, text).click();
			const fresh = await rowsIn(challenge(page));

			expect(fresh, text).toEqual(LOAN_LIST);
			expect(await removeAndRead(page, verdict), text).toEqual([`Bruno: ${bruno}`, "Chloé: "]);
		}
	},

	"repairs the list with the keyboard alone, and removes only Ada when hurried": async (page) => {
		await change(page, "A random number").focus();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("ArrowDown");
		await removeAda(page).focus();
		await page.keyboard.press("Enter");
		await page.keyboard.press("Enter");
		await page.keyboard.press("Space");
		await challenge(page).getByRole("status").filter({ hasText: "Repaired:" }).waitFor();

		expect(await rowsIn(challenge(page))).toEqual([`Bruno: ${LOAN}`, "Chloé: "]);
	},

	"opens and closes the hint": async (page) => {
		const button = challenge(page).getByRole("button", { name: "Hint" });
		const hint = challenge(page).getByText("What is the key of Bruno’s row");

		await button.press("Enter");
		await hint.waitFor();
		await button.press("Enter");

		await hint.waitFor({ state: "hidden" });
	},

	"never scrolls sideways on a small phone, in any part of the page": async (page) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await box(page, "Ada").fill("W".repeat(40));
		await add(page).click();
		const wide: string[] = [];

		for (const name of ["In plain words", "Using it well", "Under the hood"]) {
			await tab(page, name).click();

			if (await overflows(page)) {
				wide.push(name);
			}
		}

		await xray(page).click();
		await events(page).waitFor();

		if (await overflows(page)) {
			wide.push("X-ray");
		}

		await change(page, "The index and the name together").click();
		await removeAndRead(page, "Not repaired:");

		expect(wide).toEqual([]);
		expect(await overflows(page)).toBe(false);
	},
};
