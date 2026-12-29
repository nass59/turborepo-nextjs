// The pool's surface as a grid of heights, without three.js. What presses it makes waves that spread and fade.

/** Cells on each side of the grid, and the distance they cover. */
export const CELLS = 160;
export const SPAN = 40;

const FADE = 0.978;

const cellOf = (distance: number) => (distance / SPAN + 0.5) * CELLS;

export function createRipples() {
	let now = new Float32Array(CELLS * CELLS);
	let before = new Float32Array(CELLS * CELLS);
	const at = (cell: number) => now[cell] ?? 0;

	return {
		/** The height of every cell, row by row. */
		heights: () => now,

		/** Pushes the water down in a circle around x, z. O(cells in the circle), at most a few hundred. */
		press(x: number, z: number, radius: number, depth: number) {
			const column = cellOf(x);
			const row = cellOf(z);
			const reach = (radius / SPAN) * CELLS;
			const from = (middle: number) => Math.max(1, Math.ceil(middle - reach));
			const to = (middle: number) => Math.min(CELLS - 2, Math.floor(middle + reach));

			for (let j = from(row); j <= to(row); j++) {
				for (let i = from(column); i <= to(column); i++) {
					const out = Math.min(1, Math.hypot(i - column, j - row) / reach);
					const cell = j * CELLS + i;
					now[cell] = at(cell) - depth * (0.5 + 0.5 * Math.cos(out * Math.PI));
				}
			}
		},

		/** Moves the waves on by a 60th of a second. O(cells): 25,600 sums. */
		spread() {
			for (let j = 1; j < CELLS - 1; j++) {
				for (let i = 1; i < CELLS - 1; i++) {
					const cell = j * CELLS + i;
					const around = at(cell - 1) + at(cell + 1) + at(cell - CELLS) + at(cell + CELLS);
					before[cell] = (around / 2 - (before[cell] ?? 0)) * FADE;
				}
			}

			[now, before] = [before, now];
		},
	};
}
