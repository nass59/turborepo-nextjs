type Case = {
	id: string;
	text: string;
	choices: readonly [string, string];
	best: string;
	/** The first words about the other choice. */
	otherwise: string;
	why: string;
};

export const CASES = [
	{
		id: "fixed",
		text: "The seven days of the week, always in the same order",
		choices: ["The index is fine", "It needs an id"],
		best: "The index is fine",
		otherwise: "It works, but it isn’t needed.",
		why: "No row ever changes place, so each index always means the same day.",
	},
	{
		id: "sortable",
		text: "A to-do list to sort and trim, with a text box in each row",
		choices: ["The index is fine", "It needs an id"],
		best: "It needs an id",
		otherwise: "The text would change rows.",
		why: "Rows change place here, and what you typed must follow its own row.",
	},
	{
		id: "added",
		text: "A form where a visitor adds rows, which have no id yet",
		choices: ["Make the id when the row is created", "Make it while rendering"],
		best: "Make the id when the row is created",
		otherwise: "The text would disappear.",
		why: "An id made each time React draws the list is always new, like the random number above.",
	},
	{
		id: "contacts",
		text: "One message form, where you switch between two contacts",
		choices: ["Change the key to reset the form", "Keep the same key"],
		best: "Change the key to reset the form",
		otherwise: "The text would stay.",
		why: "With the same key, a message typed for one contact is still there for the other.",
	},
] as const satisfies readonly Case[];

type CaseId = (typeof CASES)[number]["id"];

/** The visitor's choices so far. */
export type Decisions = Partial<Record<CaseId, string>>;

/** The first words about a choice. */
export const verdictOn = ({ best, otherwise }: Pick<Case, "best" | "otherwise">, choice: string) =>
	choice === best ? "Good choice." : otherwise;

export const allDecided = (decisions: Decisions) => CASES.every(({ id }) => decisions[id]);
