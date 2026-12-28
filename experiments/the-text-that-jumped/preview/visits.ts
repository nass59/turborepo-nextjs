import type { Page } from "playwright";
import { expect } from "vite-plus/test";

// What a visitor does on the page. The site's browser check plays each one on the real build (ADR 0019).

const NOTE = "Owes me 5 €";
const FULL_LIST = ["Farah", "Emil", "Dina", "Ada", "Bruno", "Chloé"];

const add = (page: Page) => page.getByRole("button", { name: "Add a row on top" });
const putBack = (page: Page) => page.getByRole("button", { name: "Put the list back" });
const key = (page: Page, name: string) => page.getByRole("radio", { name });
const box = (page: Page, name: string) => page.getByRole("textbox", { name: `Note for ${name}` });
const status = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

/** The timeline's card. */
const timeline = (page: Page) =>
	page.locator("section").filter({ hasText: "What happened to each box" });

/** Each row from top to bottom, as "name: note". */
const rows = (page: Page) =>
	page
		.getByRole("textbox")
		.evaluateAll((inputs: HTMLInputElement[]) =>
			inputs.map((input) => `${input.name}: ${input.value}`),
		);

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
		await page.getByRole("button", { name: "X-ray" }).click();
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

	"puts the list, the note and the recorded press back": async (page) => {
		await box(page, "Bruno").fill("Lent me a book");
		await add(page).click();
		await timeline(page).getByText("Your last press").waitFor();

		await putBack(page).click();

		expect(await rows(page)).toEqual(START);
		await timeline(page).getByText("Recorded earlier, on Next.js").waitFor();
	},

	"puts everything back when the key changes": async (page) => {
		await add(page).click();

		await key(page, "The row's id").click();

		expect(await rows(page)).toEqual(START);
		await timeline(page).getByText("Recorded earlier, on Next.js").waitFor();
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
};
