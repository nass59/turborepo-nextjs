/** One line of the second file: `isNew` when the first file doesn't have it. */
export type ComparedLine = { text: string; isNew: boolean };

/**
 * How many lines two files still have in common, in order, from each pair of lines to the end.
 * O(n × m) in lines, in time and space; `by-index.tsx` and `by-id.tsx` have 9 each, a Challenge snippet has one.
 */
function countCommon(before: string[], after: string[]): number[][] {
	const common = Array.from({ length: before.length + 1 }, () =>
		Array.from({ length: after.length + 1 }, () => 0),
	);
	const at = (i: number, j: number) => common[i]?.[j] ?? 0;

	for (let i = before.length - 1; i >= 0; i--) {
		for (let j = after.length - 1; j >= 0; j--) {
			const row = common[i] ?? [];
			row[j] = before[i] === after[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
		}
	}

	return common;
}

const linesOf = (code: string) => code.trimEnd().split("\n");

/** Every line of `after`, with the ones `before` doesn't have. A line that only moved to the right is not new. */
export function compare(before: string, after: string): ComparedLine[] {
	const lines = linesOf(after);
	const old = linesOf(before).map((line) => line.trim());
	const common = countCommon(
		old,
		lines.map((line) => line.trim()),
	);
	let i = 0;

	return lines.map((text, j) => {
		// Skips the old lines that are gone: without them, as many lines still match.
		while (i < old.length && old[i] !== text.trim() && common[i + 1]?.[j] === common[i]?.[j]) {
			i++;
		}

		const isNew = old[i] !== text.trim();

		if (!isNew) {
			i++;
		}

		return { text, isNew };
	});
}
