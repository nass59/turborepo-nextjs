import { describe, expect, it } from "vite-plus/test";
import {
	type Floating,
	homes,
	moveFloats,
	type Pool,
	settle,
	sizeIn,
	type Spot,
	wakeOf,
} from "@/components/pool/floating";
import { CELLS, createRipples } from "@/components/pool/ripples";

const float = (more: Partial<Floating> = {}): Floating => ({
	x: 0,
	z: 0,
	vx: 0,
	vz: 0,
	turn: 0,
	spin: 0,
	rest: 0,
	home: { x: 0, z: 0 },
	radius: 1,
	mass: 1,
	...more,
});

const moment = { seconds: 1 / 60, time: 0, isDrifting: false };

function play(floats: Floating[], seconds: number, more = {}) {
	for (let i = 0; i < seconds * 60; i++) {
		moveFloats(floats, { ...moment, ...more });
	}
}

describe("moveFloats", () => {
	it("follows the hand, then keeps its speed when it is let go", () => {
		const thrown = float();

		play([thrown], 0.2, { held: { float: thrown, to: { x: 5, z: 0 } } });
		const released = thrown.x;
		play([thrown], 0.1);

		expect(released).toBeGreaterThan(1);
		expect(thrown.x).toBeGreaterThan(released + 0.3);
	});

	it("brings a thrown float back home", () => {
		const thrown = float({ vx: 20, vz: -12 });

		play([thrown], 20);

		expect(Math.hypot(thrown.x, thrown.z)).toBeLessThan(0.1);
	});

	it("passes the speed on to the float it hits, and says where to splash", () => {
		const thrown = float({ x: -1.95, vx: 10 });
		const other = float();

		const splashes = moveFloats([thrown, other], moment);

		expect(other.vx).toBeGreaterThan(1);
		expect(thrown.vx).toBeLessThan(10);
		expect(splashes).toHaveLength(1);
	});

	it("keeps the floats off the words, even a held one", () => {
		const held = float({ x: 6, z: 6 });
		const words = { x: 0, z: 0 };

		play([held], 2, { words, held: { float: held, to: { x: -5, z: -5 } } });

		expect(held.x >= words.x + 0.99 || held.z >= words.z + 0.99).toBe(true);
	});
});

describe("wakeOf", () => {
	it("presses the water as much in a second on a fast screen as on a slow one", () => {
		const moving = float({ vx: 3 });

		expect(wakeOf(moving, 1 / 120) * 120).toBeCloseTo(wakeOf(moving, 1 / 60) * 60);
		expect(wakeOf(moving, 1 / 60)).toBeGreaterThan(0);
	});
});

describe("homes", () => {
	const POOLS: (Pool & { name: string; words: Spot })[] = [
		{ name: "a desktop", halfWidth: 9.4, isTall: false, words: { x: -4, z: -4 } },
		{ name: "a phone", halfWidth: 3.7, isTall: true, words: { x: 9, z: -5 } },
		{
			name: "a small phone, whose words go far down",
			halfWidth: 4,
			isTall: true,
			words: { x: 9, z: -2 },
		},
	];

	it.each(POOLS)("shows the whole number on $name, without floats that overlap", (pool) => {
		const floats = homes(pool, pool.words).map((home, i) =>
			float({ home, radius: (i < 3 ? 1.7 : 1.5) * sizeIn(pool) }),
		);

		settle(floats, pool.words);

		for (const digit of floats.slice(0, 3)) {
			expect(Math.abs(digit.x) + digit.radius).toBeLessThanOrEqual(pool.halfWidth + 0.1);
			expect(Math.abs(digit.z - digit.home.z), "stays in line").toBeLessThan(0.3);
		}

		for (const [i, a] of floats.entries()) {
			for (const b of floats.slice(i + 1)) {
				expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan((a.radius + b.radius) * 0.95);
			}
		}
	});
});

describe("the ripples", () => {
	const middle = (CELLS / 2) * CELLS + CELLS / 2;

	it("spread from where the water was pressed, then fade", () => {
		const ripples = createRipples();
		ripples.press(0, 0, 1, 1);

		expect(ripples.heights()[middle]).toBeLessThan(-0.5);
		expect(ripples.heights()[middle + 20]).toBe(0);

		for (let i = 0; i < 30; i++) {
			ripples.spread();
		}

		expect(ripples.heights()[middle + 20]).not.toBe(0);

		for (let i = 0; i < 600; i++) {
			ripples.spread();
		}

		expect(Math.max(...ripples.heights().map(Math.abs))).toBeLessThan(0.001);
	});

	it("ignore a press outside the pool", () => {
		const ripples = createRipples();

		ripples.press(500, -500, 1, 1);

		expect(ripples.heights().every((height) => height === 0)).toBe(true);
	});
});
