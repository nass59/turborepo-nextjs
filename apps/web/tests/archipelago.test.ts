import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vite-plus/test";
import { type Course, fly, type Flying } from "@/components/archipelago/flight";
import { DAY, NIGHT, shownHour } from "@/components/archipelago/hours";
import {
	AT_REST,
	OPENING_MS,
	openingAt,
	placeWhileOpening,
} from "@/components/archipelago/opening";
import { groundHeight, SHAPES, shoreAt } from "@/components/archipelago/terrain";
import {
	AT,
	namePoint,
	outline,
	project,
	sideOf,
	verticalAngle,
	WHOLE_MAP,
} from "@/components/archipelago/view";
import { ISLANDS } from "@/lib/islands";

describe("the whole map", () => {
	it.each([
		{ name: "wide", view: WHOLE_MAP.wide, aspect: 1.6 },
		{ name: "tall", view: WHOLE_MAP.tall, aspect: 0.5 },
		{ name: "tall", view: WHOLE_MAP.tall, aspect: 1.2 },
	])("puts each name where the $name camera sees it, at $aspect", ({ view, aspect }) => {
		const share = sideOf(aspect, 1);
		const angle = verticalAngle(view.angle, share, 1);
		const camera = new PerspectiveCamera(angle, aspect, 0.1, 220);
		camera.position.copy(view.eye);
		camera.lookAt(view.look.x, view.look.y, view.look.z);
		camera.updateMatrixWorld();

		for (const { slug } of ISLANDS) {
			const { x, y, z } = namePoint(slug);
			const seen = new Vector3(x, y, z).project(camera);
			const place = project(view, { x, y, z });

			expect(place.x).toBeCloseTo((seen.x * aspect) / share / 2);
			expect(place.y).toBeCloseTo(-seen.y / share / 2);
		}
	});

	it("shows every Island between the top and the bottom of a wide screen", () => {
		for (const { slug } of ISLANDS) {
			expect(Math.abs(project(WHOLE_MAP.wide, namePoint(slug)).y), slug).toBeLessThan(0.4);
		}
	});

	it("shows every Island whole on a tall screen, and fills its width", () => {
		const sides = ISLANDS.map(({ slug }) => {
			const { x, width } = outline(WHOLE_MAP.tall, slug);

			return { left: x - width / 2, right: x + width / 2 };
		});
		const left = Math.min(...sides.map((side) => side.left));
		const right = Math.max(...sides.map((side) => side.right));

		expect(left).toBeGreaterThan(-0.5);
		expect(right).toBeLessThan(0.5);
		expect(right - left).toBeGreaterThan(0.85);
	});
});

describe("groundHeight", () => {
	it.each(ISLANDS)("puts $name above the sea, and the sea around it", ({ slug }) => {
		const { rx } = SHAPES[slug];

		expect(groundHeight(slug, 0, 0)).toBeGreaterThan(0);
		expect(groundHeight(slug, rx * 1.35, 0)).toBeLessThan(0);
	});
});

describe("shoreAt", () => {
	it.each(ISLANDS)("finds where the beach of $name meets the water, all around", ({ slug }) => {
		for (let angle = 0; angle < Math.PI * 2; angle += 0.4) {
			const { x, z } = shoreAt(slug, angle);

			expect(groundHeight(slug, x, z)).toBeLessThanOrEqual(0);
			expect(groundHeight(slug, x * 0.96, z * 0.96)).toBeGreaterThan(0);
		}
	});
});

describe("opening an Island's page", () => {
	const places = (share: number) =>
		ISLANDS.map(({ slug }) => placeWhileOpening(slug, "montalba", share));

	it("starts from the map as it is, and is over when the page shows", () => {
		expect(openingAt(0)).toBe(0);
		expect(openingAt(OPENING_MS)).toBe(1);
		expect(places(0)).toEqual(AT_REST);
	});

	it("brings the chosen Island forward, and moves the others away from it", () => {
		const { x, z } = AT.montalba;

		for (const [i, { slug }] of ISLANDS.entries()) {
			// Safe: `places` has one entry for each Island.
			const before = places(0)[i]!;
			const after = places(1)[i]!;
			const moved = Math.hypot(after.x - x, after.z - z) - Math.hypot(before.x - x, before.z - z);

			if (slug === "montalba") {
				expect(after).toEqual({ x, z, size: expect.any(Number) });
				expect(after.size).toBeGreaterThan(1);
			} else {
				expect(moved, slug).toBeGreaterThan(5);
			}
		}
	});
});

describe("fly", () => {
	const start: Flying = { x: 3, z: 4, heading: 2.2, turn: 0 };

	/** Every position of the plane, 60 a second. */
	function path(course: Course, seconds: number) {
		const planes = [start];

		for (let i = 0; i < seconds * 60; i++) {
			planes.push(fly(planes.at(-1) ?? start, course, 1 / 60, i / 60));
		}

		return planes;
	}

	it.each(ISLANDS)("reaches $name in 15 seconds and stays around it", ({ slug }) => {
		const goal = AT[slug];

		const planes = path({ kind: "goal", ...goal, circle: 4.6 }, 60);

		for (const { x, z } of planes.slice(15 * 60)) {
			expect(Math.hypot(x - goal.x, z - goal.z)).toBeLessThan(4.6 * 2);
		}
	});

	it("turns to the side the visitor steers to", () => {
		expect(path({ kind: "steered", side: 1 }, 1).at(-1)?.heading).toBeGreaterThan(start.heading);
		expect(path({ kind: "steered", side: -1 }, 1).at(-1)?.heading).toBeLessThan(start.heading);
	});

	it("stays near the map when left alone", () => {
		for (const { x, z } of path({ kind: "free" }, 180)) {
			expect(Math.hypot(x, z)).toBeLessThan(32);
		}
	});
});

describe("shownHour", () => {
	const SUNSET = 2;

	it("follows the site's look until the visitor picks an hour", () => {
		expect(shownHour(null, false)).toBe(DAY);
		expect(shownHour(null, true)).toBe(NIGHT);
	});

	it("keeps the visitor's hour while the look agrees", () => {
		expect(shownHour(SUNSET, false)).toBe(SUNSET);
	});

	it("goes to night when the cabin window turns the site dark", () => {
		expect(shownHour(SUNSET, true)).toBe(NIGHT);
	});
});
