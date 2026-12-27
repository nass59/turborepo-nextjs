/** What a page can do while the server decides. */
export const CHOICES = [
	{ value: "guess", text: "Show a guess" },
	{ value: "wait", text: "Wait for the server" },
] as const;

export type Choice = (typeof CHOICES)[number]["value"];

type Case = { id: string; text: string; best: Choice; why: string };

export const CASES = [
	{
		id: "like",
		text: "A visitor likes a post",
		best: "guess",
		why: "The server nearly always says yes, and a heart that goes back harms nobody.",
	},
	{
		id: "payment",
		text: "A customer pays for an order",
		best: "wait",
		why: "Someone who reads “Paid” may leave, and never learn that the bank said no.",
	},
	{
		id: "rename",
		text: "Someone renames a file of their own",
		best: "guess",
		why: "It rarely fails, and the old name can come back without harm.",
	},
	{
		id: "booking",
		text: "A traveller books the last seat",
		best: "wait",
		why: "Someone else may have taken it. A seat shown as theirs, then taken back, is a broken promise.",
	},
] as const satisfies readonly Case[];

export type CaseId = (typeof CASES)[number]["id"];

/** The visitor's choices so far. */
export type Decisions = Partial<Record<CaseId, Choice>>;

/** The first words about a choice. Waiting where a guess was safe is slower, not wrong. */
export function verdictOn({ best }: Pick<Case, "best">, choice: Choice): string {
	if (choice === best) {
		return "Good choice.";
	}

	return choice === "guess" ? "Risky." : "It works, but it feels slower.";
}

export const allDecided = (decisions: Decisions) => CASES.every(({ id }) => decisions[id]);
