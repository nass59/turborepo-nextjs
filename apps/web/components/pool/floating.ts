import { clamp, mix } from "../archipelago/terrain";

// How the floats move on the water, as plain numbers: no three.js here. x goes right, z goes towards the visitor.

export type Spot = { x: number; z: number };

export type Floating = Spot & {
	vx: number;
	vz: number;
	/** Which way it faces, how fast it spins, and the way it faces at rest. */
	turn: number;
	spin: number;
	rest: number;
	/** Where the water brings it back to. */
	home: Spot;
	radius: number;
	mass: number;
};

type Moment = {
	seconds: number;
	time: number;
	/** The water moves the floats a little by itself. */
	isDrifting: boolean;
	held?: { float: Floating; to: Spot } | null;
	/** The corner of the page's words: no float goes both left of it and behind it, so they stay readable. */
	words?: Spot | null;
};

const PULL_HOME = 1.1;
const DRIFT = 0.22;
const HAND = 9;
const FASTEST = 28;
/** How much of its speed a float keeps after it hits something. */
const BOUNCE = 0.45;

function swim(float: Floating, index: number, { seconds, time, isDrifting, held }: Moment) {
	if (held?.float === float) {
		float.vx = (held.to.x - float.x) * HAND;
		float.vz = (held.to.z - float.z) * HAND;
	} else {
		const drift = isDrifting ? DRIFT : 0;
		float.vx +=
			((float.home.x - float.x) * PULL_HOME + Math.sin(time * 0.6 + index * 2.3) * drift) * seconds;
		float.vz +=
			((float.home.z - float.z) * PULL_HOME + Math.cos(time * 0.5 + index * 1.7) * drift) * seconds;
	}

	const speed = Math.hypot(float.vx, float.vz);
	const slower = Math.exp(-1.5 * seconds) * Math.min(1, FASTEST / (speed || 1));
	float.vx *= slower;
	float.vz *= slower;
	float.spin += (float.rest - float.turn) * 1.1 * seconds;
	float.spin *= Math.exp(-1.3 * seconds);
	float.x += float.vx * seconds;
	float.z += float.vz * seconds;
	float.turn += float.spin * seconds;
}

/** Pushes two floats apart. Gives the point where they hit, when they hit hard enough to splash. */
function bump(a: Floating, b: Floating): Spot | null {
	const dx = b.x - a.x;
	const dz = b.z - a.z;
	const distance = Math.hypot(dx, dz) || 0.01;
	const overlap = a.radius + b.radius - distance;

	if (overlap <= 0) {
		return null;
	}

	const nx = dx / distance;
	const nz = dz / distance;
	// The light one moves more.
	const share = b.mass / (a.mass + b.mass);
	a.x -= nx * overlap * share * 0.5;
	a.z -= nz * overlap * share * 0.5;
	b.x += nx * overlap * (1 - share) * 0.5;
	b.z += nz * overlap * (1 - share) * 0.5;

	const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;

	if (closing <= 0) {
		return null;
	}

	const push = closing * (1 + BOUNCE);
	a.vx -= nx * push * share;
	a.vz -= nz * push * share;
	b.vx += nx * push * (1 - share);
	b.vz += nz * push * (1 - share);

	const slip = (b.vz - a.vz) * nx - (b.vx - a.vx) * nz;
	a.spin += slip * 0.12;
	b.spin += slip * 0.12;

	return closing > 1 ? { x: mix(a.x, b.x, 0.5), z: mix(a.z, b.z, 0.5) } : null;
}

/** Sends a float back from the words, by the side it is closest to. */
function leaveWords(float: Floating, words: Spot) {
	const right = words.x + float.radius - float.x;
	const front = words.z + float.radius - float.z;

	if (right <= 0 || front <= 0) {
		return;
	}

	if (right < front) {
		float.x += right;
		float.vx = Math.abs(float.vx) * BOUNCE;
	} else {
		float.z += front;
		float.vz = Math.abs(float.vz) * BOUNCE;
	}
}

/**
 * Moves the floats in place, and gives the points where two of them hit.
 * O(n²) in floats: there are 9, so 36 pairs a frame.
 */
export function moveFloats(floats: readonly Floating[], moment: Moment): Spot[] {
	const splashes: Spot[] = [];

	for (const [i, float] of floats.entries()) {
		swim(float, i, moment);
	}

	for (const [i, a] of floats.entries()) {
		for (const b of floats.slice(i + 1)) {
			const splash = bump(a, b);

			if (splash) {
				splashes.push(splash);
			}
		}
	}

	if (moment.words) {
		for (const float of floats) {
			leaveWords(float, moment.words);
		}
	}

	return splashes;
}

/**
 * How deep a float presses the water during a frame. Shorter frames press less each, so the waves are the same on any
 * screen.
 */
export const wakeOf = ({ vx, vz }: Floating, seconds: number) =>
	Math.min(0.2, Math.hypot(vx, vz) * 0.035) * seconds * 60;

/** Puts every float at its home, then lets those that touch find their place. */
export function settle(floats: readonly Floating[], words: Spot | null) {
	for (const float of floats) {
		Object.assign(float, { ...float.home, vx: 0, vz: 0, turn: float.rest, spin: 0 });
	}

	for (let i = 0; i < 180; i++) {
		moveFloats(floats, { seconds: 1 / 60, time: 0, isDrifting: false, words });
	}
}

/** What shows of the pool: half its width in the middle of the screen, and whether the screen is upright. */
export type Pool = { halfWidth: number; isTall: boolean };

/** How large the floats are in it. */
export const sizeIn = ({ halfWidth, isTall }: Pool) =>
	isTall ? clamp(halfWidth / 5.8, 0.5, 0.95) : clamp(halfWidth / 10.6, 0.7, 1.15);

/** The six floats around the number: a share of half the width, then a distance, which grows with them when upright. */
const AROUND = {
	wide: [
		[-0.78, 2.4],
		[0.12, -5],
		[0.82, -2.8],
		[0.14, 4],
		[0.5, -5.2],
		[0.74, 3],
	],
	tall: [
		[-0.5, 4.3],
		[0.5, -4.7],
		[0.55, 4.1],
		[-0.5, 8.1],
		[-0.35, -4.3],
		[0.5, 7.9],
	],
} as const;

/** The row of floats closest to the words on an upright screen, and the size of the largest float in it. */
const FIRST_ROW = { z: -4.7, radius: 1.55 };

/**
 * Where the three digits rest, side by side, then the floats around them. On an upright screen, they all start below
 * the words.
 */
export function homes(pool: Pool, words: Spot | null): Spot[] {
	const size = sizeIn(pool);
	const down =
		pool.isTall && words ? Math.max(0, words.z + (FIRST_ROW.radius - FIRST_ROW.z) * size) : 0;
	const digits = [-1, 0, 1].map((side) => ({
		x: side * 3.55 * size,
		z: pool.isTall ? down : -0.5,
	}));
	const around = AROUND[pool.isTall ? "tall" : "wide"].map(([x, z]) => ({
		x: x * pool.halfWidth,
		z: pool.isTall ? z * size + down : z,
	}));

	return [...digits, ...around];
}
