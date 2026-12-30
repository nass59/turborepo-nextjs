import type { IslandSlug } from "@/lib/islands";

// The shape of the land, as plain numbers: no three.js here.

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A number from 0 to 1 that is always the same for the same place. */
export function hash(x: number, y: number) {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;

	return s - Math.floor(s);
}

/** Random numbers from 0 to 1 that come out the same on every visit, so the Islands never change. */
export function makeRandom(seed: number) {
	let state = seed;

	return () => {
		state = (state * 16807) % 2147483647;

		return state / 2147483647;
	};
}

function noise(x: number, y: number) {
	const column = Math.floor(x);
	const row = Math.floor(y);
	const u = (x - column) ** 2 * (3 - 2 * (x - column));
	const v = (y - row) ** 2 * (3 - 2 * (y - row));

	return mix(
		mix(hash(column, row), hash(column + 1, row), u),
		mix(hash(column, row + 1), hash(column + 1, row + 1), u),
		v,
	);
}

/** A round hill of height 1 around cx, cz. */
const hump = (x: number, z: number, cx: number, cz: number, width: number) =>
	Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (width * width));

/** A cone whose top falls in, for the crater. */
function volcano(x: number, z: number) {
	const fromMiddle = Math.hypot(x, z);

	return fromMiddle < 0.55
		? 2.7 - (0.55 - fromMiddle) * 1.7
		: 2.7 * Math.exp(-(fromMiddle - 0.55) * 1.15) - 0.15;
}

type Shape = {
	/** Half its width and half its depth. */
	rx: number;
	rz: number;
	/** How high its name floats. */
	nameHeight: number;
	/** The height above the beach, around the Island's own middle. */
	top: (x: number, z: number) => number;
};

export const SHAPES: Record<IslandSlug, Shape> = {
	maravelle: {
		rx: 3.5,
		rz: 2.7,
		nameHeight: 2.7,
		top: (x, z) => 1.5 * hump(x, z, -0.5, -0.5, 1.7) + 0.5 * hump(x, z, 1.6, -0.3, 1),
	},
	soleya: { rx: 4, rz: 1.25, nameHeight: 1.6, top: () => 0.06 },
	montalba: { rx: 3, rz: 2.9, nameHeight: 3.3, top: volcano },
	"brisa-cay": {
		rx: 1.5,
		rz: 1.2,
		nameHeight: 3.3,
		top: (x, z) => 0.4 * hump(x, z, 0.1, -0.2, 0.7),
	},
	cocorane: {
		rx: 3.2,
		rz: 2.4,
		nameHeight: 2.6,
		top: (x, z) =>
			1.5 * hump(x, z, -1.2, -0.5, 1) +
			1.8 * hump(x, z, 0.7, -0.7, 1) +
			0.8 * hump(x, z, 0.1, 0.8, 0.8),
	},
	"isla-perdida": {
		rx: 1.5,
		rz: 1.3,
		nameHeight: 1.6,
		top: (x, z) => 0.8 * hump(x, z, 0, 0, 0.7),
	},
};

/** The height of the ground around an Island's own middle. The sea is at 0, and the ground goes on under it. */
export function groundHeight(slug: IslandSlug, x: number, z: number) {
	const { rx, rz, top } = SHAPES[slug];
	const wobble = (noise(x * 0.9 + rx * 9, z * 0.9 + 40) - 0.5) * 0.34;
	const toShore = Math.hypot(x / rx, z / rz) + wobble;

	if (toShore > 1) {
		return -0.12 - (toShore - 1) * 1.4;
	}

	const beach = 0.13 * clamp((1 - toShore) * 9);
	const inland = clamp((0.86 - toShore) / 0.3);

	return beach + inland * (top(x, z) + noise(x * 2.4, z * 2.4) * 0.12);
}

/** Montalba's waterfall, down the side that faces the visitor. */
export const isWaterfall = (slug: IslandSlug, x: number, z: number) =>
	slug === "montalba" && z > 0.4 && Math.abs(x - 0.25 - Math.sin(z * 2.2) * 0.12) < 0.12 + z * 0.1;

/** The middle of Soleya's cycle path: its z for each x. */
export const cyclePath = (x: number) => Math.sin(x * 1.1) * 0.16;

/** Where the beach meets the water, going out from an Island's middle. Angle 0 is east, a quarter turn is south. */
export function shoreAt(slug: IslandSlug, angle: number) {
	const { rx, rz } = SHAPES[slug];
	const step = 0.02;
	let out = step;

	while (out < rx + rz && groundHeight(slug, Math.cos(angle) * out, Math.sin(angle) * out) > 0) {
		out += step;
	}

	return { x: Math.cos(angle) * out, z: Math.sin(angle) * out, out };
}
