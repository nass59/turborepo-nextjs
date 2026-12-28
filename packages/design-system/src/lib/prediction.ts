/** What the visitor asked to see: a guess, or `null` if they skipped it. */
export type Asked<Guess extends string> = {
	guess: Guess | null;
	/** How many times they had seen the answer happen when they asked. */
	seen: number;
};

/** Whether the answer has happened again since the visitor asked. */
export const hasSeenAnswer = (asked: Asked<string> | undefined, seen: number): boolean =>
	asked !== undefined && seen > asked.seen;

/** The first words of the answer. Someone who skipped has nothing to be right or wrong about. */
export function verdictOn<Guess extends string>(guess: Guess | null, right: Guess) {
	if (guess === null) {
		return undefined;
	}

	return guess === right ? "You guessed right." : "Not quite.";
}
