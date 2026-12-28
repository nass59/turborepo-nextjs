/** Where the visitor is in a Challenge. */
export type Progress<Id extends string> = {
	/** Counts the fresh starts. As the `key` of the broken thing, it puts a new one in place. */
	attempt: number;
	/** The change the visitor chose, or `null` while the thing is as broken as it came. */
	repair: Id | null;
	/** The visitor has seen what this attempt does. */
	tested: boolean;
	solutionShown: boolean;
	/** Repaired, or the solution shown (CONTEXT.md: Finished). It stays so. */
	isFinished: boolean;
};

export const START: Progress<never> = {
	attempt: 0,
	repair: null,
	tested: false,
	solutionShown: false,
	isFinished: false,
};

/** A fresh attempt with this change, or with none. */
export const startAgain = <Id extends string>(
	progress: Progress<Id>,
	repair: Id | null,
): Progress<Id> => ({ ...progress, attempt: progress.attempt + 1, repair, tested: false });

export const showSolution = <Id extends string>(
	progress: Progress<Id>,
	right: Id,
): Progress<Id> => ({ ...startAgain(progress, right), solutionShown: true, isFinished: true });

type Result<Id extends string> = { attempt: number; tested: boolean; right: Id };

/** What a test says about the attempt it began in. One that ends after a fresh start says nothing. */
export function setTested<Id extends string>(
	progress: Progress<Id>,
	{ attempt, tested, right }: Result<Id>,
): Progress<Id> {
	if (progress.attempt !== attempt) {
		return progress;
	}

	const isRepaired = tested && progress.repair === right;

	return { ...progress, tested, isFinished: progress.isFinished || isRepaired };
}
