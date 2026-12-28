import type { Repair } from "@workspace/design-system/components/challenge";

// The code is the `press` of the file each button is in: a test compares them.

export const BROKEN = {
	code: `function press() {
	startTransition(async () => {
		showGuess(!liked);
		await save();
	});
}`,
	verdict: "And the like is gone.",
	why: "Nothing refused it. Which change keeps it?",
};

/** The changes the visitor can try on the broken button. */
export const REPAIRS = [
	{
		id: "longer",
		text: "Keep the guess one second longer",
		code: `function press() {
	startTransition(async () => {
		showGuess(!liked);
		await save();
		await oneSecond();
	});
}`,
		verdict: "Not repaired: the like stayed longer, then disappeared.",
		why: "React drops the guess when the action ends. A longer action only moves that moment.",
	},
	{
		id: "late",
		text: "Show the guess after the server’s yes",
		code: `function press() {
	startTransition(async () => {
		await save();
		startTransition(() => showGuess(!liked));
	});
}`,
		verdict: "Not repaired: now the like never stays, and nothing shows at first.",
		why: "The guess comes when the action is ending, so React drops it at once.",
	},
	{
		id: "save",
		text: "Keep the guess, and save the like after a yes",
		code: `function press() {
	startTransition(async () => {
		showGuess(!liked);
		const { ok } = await save();

		if (ok) {
			startTransition(() => setLiked(!liked));
		}
	});
}`,
		verdict: "Repaired: the like shows at once, and stays.",
		why: "When the action ends, React drops the guess and shows the real state, which now says “liked” too.",
	},
	{
		id: "no-guess",
		text: "Save the like, and remove the guess",
		code: `function press() {
	startTransition(async () => {
		const { ok } = await save();

		if (ok) {
			startTransition(() => setLiked(!liked));
		}
	});
}`,
		verdict: "Almost: the like stays, but the heart waits for the server again.",
		why: "Saving it was right. The guess was not the problem: it is what makes the heart feel instant.",
	},
] as const satisfies readonly Repair[];

export type RepairId = (typeof REPAIRS)[number]["id"];

export const RIGHT: RepairId = "save";
