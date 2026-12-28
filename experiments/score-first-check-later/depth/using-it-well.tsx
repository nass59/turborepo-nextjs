import { Code } from "@workspace/design-system/components/code";
import { type Case, UsingItWell as Frame } from "@workspace/design-system/components/using-it-well";

/** What a page can do while the server decides. */
const choices = { first: "Show a guess", second: "Wait for the server" };

/** Waiting where a guess was safe is slower, not wrong. */
const GUESS = { choices, best: "first", otherwise: "It works, but it feels slower." } as const;
const WAIT = { choices, best: "second", otherwise: "Risky." } as const;

const CASES: Case[] = [
	{
		...GUESS,
		text: "A visitor likes a post",
		why: "The server nearly always says yes, and a heart that goes back harms nobody.",
	},
	{
		...WAIT,
		text: "A customer pays for an order",
		why: "Someone who reads “Paid” may leave, and never learn that the bank said no.",
	},
	{
		...GUESS,
		text: "Someone renames a file of their own",
		why: "It rarely fails, and the old name can come back without harm.",
	},
	{
		...WAIT,
		text: "A traveller books the last seat",
		why: "Someone else may have taken it. A seat shown as theirs, then taken back, is a broken promise.",
	},
];

export function UsingItWell() {
	return (
		<Frame
			cases={CASES}
			question="Four pages ask a server. While it decides, what should each one do?"
		>
			show a guess when the server nearly always agrees and going back harms nobody. Otherwise, show
			that the page is waiting: React’s <Code>useActionState</Code> tells you while it is.
		</Frame>
	);
}
