/** `id` is given once, when the row is created: unlike the row's place, it never changes. */
export type Row = { id: number; name: string };

export type ListProps = { rows: Row[] };

export const FIRST_ROWS: Row[] = [
	{ id: 1, name: "Ada" },
	{ id: 2, name: "Bruno" },
	{ id: 3, name: "Chloé" },
];

/** The names of the added rows, in order. The list is full when none is left. */
const ADDED_NAMES = ["Dina", "Emil", "Farah"];

export const MAX_ROWS = FIRST_ROWS.length + ADDED_NAMES.length;

/** The next row to add, or undefined if the list is full. */
function nextRow(rows: Row[]): Row | undefined {
	const name = ADDED_NAMES[rows.length - FIRST_ROWS.length];

	return name ? { id: rows.length + 1, name } : undefined;
}

/** The rows with a new one on top, or the same rows if the list is full. */
export function addOnTop(rows: Row[]): Row[] {
	const row = nextRow(rows);

	return row ? [row, ...rows] : rows;
}

/** The rows with a new one at the bottom, or the same rows if the list is full. */
export function addAtBottom(rows: Row[]): Row[] {
	const row = nextRow(rows);

	return row ? [...rows, row] : rows;
}
