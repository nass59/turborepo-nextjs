import { Vector2 } from "three";

/** What a mouse, a pen and a finger have in common. */
export type Pointed = { clientX: number; clientY: number };

/** Where it is on the canvas as three.js counts: from -1 to 1, to the right and up. */
export function pointerOn(canvas: HTMLCanvasElement, { clientX, clientY }: Pointed) {
	const { left, top, width, height } = canvas.getBoundingClientRect();

	return new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
}
