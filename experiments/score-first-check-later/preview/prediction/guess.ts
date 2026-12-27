/** What the heart that shows a guess first could do when the server refuses. */
export const GUESSES = [
	{ value: "stays", text: "It changes, and stays changed" },
	{ value: "back", text: "It changes, then goes back" },
	{ value: "never", text: "It doesn't change at all" },
] as const;

export type Guess = (typeof GUESSES)[number]["value"];

const RIGHT: Guess = "back";

/** What the visitor asked to see: a guess, or `null` if they skipped it. */
type Asked = {
	guess: Guess | null;
	/** How many refusals they had seen when they asked. */
	refusals: number;
};

/** Whether the server has refused, and the heart has gone back, since the visitor asked. */
export const hasSeenAnswer = (asked: Asked | undefined, refusals: number): asked is Asked =>
	asked !== undefined && refusals > asked.refusals;

/** The first words of the answer. Someone who skipped has nothing to be right or wrong about. */
export function verdictOn(guess: Guess | null): string | undefined {
	if (guess === null) {
		return undefined;
	}

	return guess === RIGHT ? "You guessed right." : "Not quite.";
}
