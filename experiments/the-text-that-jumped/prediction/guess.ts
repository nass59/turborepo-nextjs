/** What the note could do when a row is added and the key is a random number. */
export const GUESSES = [
	{ value: "stays", text: "It stays beside the same name" },
	{ value: "moves", text: "It moves to another name" },
	{ value: "disappears", text: "It disappears" },
] as const;

export type Guess = (typeof GUESSES)[number]["value"];

const RIGHT: Guess = "disappears";

/** What the visitor asked to see: a guess, or `null` if they skipped it. */
export type Asked = {
	guess: Guess | null;
	/** How many rows they had added with a random key when they asked. */
	presses: number;
};

/** Whether the visitor has added a row with a random key since they asked. */
export const hasSeenAnswer = (asked: Asked | undefined, presses: number): boolean =>
	asked !== undefined && presses > asked.presses;

/** The first words of the answer. Someone who skipped has nothing to be right or wrong about. */
export function verdictOn(guess: Guess | null): string | undefined {
	if (guess === null) {
		return undefined;
	}

	return guess === RIGHT ? "You guessed right." : "Not quite.";
}
