import { type Case, UsingItWell as Frame } from "@workspace/design-system/components/using-it-well";

const CASES: Case[] = [
	{
		text: "The seven days of the week, always in the same order",
		choices: { first: "The index is fine", second: "It needs an id" },
		best: "first",
		otherwise: "It works, but it isn’t needed.",
		why: "No row ever changes place, so each index always means the same day.",
	},
	{
		text: "A to-do list to sort and trim, with a text box in each row",
		choices: { first: "The index is fine", second: "It needs an id" },
		best: "second",
		otherwise: "The text would change rows.",
		why: "Rows change place here, and what you typed must follow its own row.",
	},
	{
		text: "A form where a visitor adds rows, which have no id yet",
		choices: { first: "Make the id when the row is created", second: "Make it while rendering" },
		best: "first",
		otherwise: "The text would disappear.",
		why: "An id made each time React draws the list is always new, like the random number above.",
	},
	{
		text: "One message form, where you switch between two contacts",
		choices: { first: "Change the key to reset the form", second: "Keep the same key" },
		best: "first",
		otherwise: "The text would stay.",
		why: "With the same key, a message typed for one contact is still there for the other.",
	},
];

export function UsingItWell() {
	return (
		<Frame
			cases={CASES}
			question="Each of these four pages needs a decision about its key. What would you do?"
		>
			use an id that stays with the row. The index is fine only when no row changes place. To start
			again with empty boxes, change the key on purpose.
		</Frame>
	);
}
