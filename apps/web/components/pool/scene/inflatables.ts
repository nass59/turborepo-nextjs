import {
	type BufferGeometry,
	CapsuleGeometry,
	CatmullRomCurve3,
	type Curve,
	CurvePath,
	CylinderGeometry,
	EllipseCurve,
	Group,
	LineCurve3,
	Mesh,
	MeshPhysicalMaterial,
	QuadraticBezierCurve3,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector3,
} from "three";
import type { IslandSlug } from "@/lib/islands";

// The floats, blown up from a few shapes. Each lies on the water at a height of 0. Their triangles are what costs the
// most to draw: half as many on each side doubled the frames a second without a graphics card (15 to 31).

const vinyl = (color: string) =>
	new MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });

/** The map's own colours: its roofs, sun, sails and trees. */
const createPaints = () => ({
	red: vinyl("#e4513a"),
	yellow: vinyl("#ffc93c"),
	cream: vinyl("#fff8e7"),
	leaf: vinyl("#58b368"),
	shade: vinyl("#2e8b57"),
	ink: vinyl("#10333b"),
});

type Paints = ReturnType<typeof createPaints>;
type Place = [x: number, y: number, z: number];

function add(parent: Group, geometry: BufferGeometry, paint: Paints[keyof Paints], place: Place) {
	const mesh = new Mesh(geometry, paint);
	mesh.position.set(...place);
	parent.add(mesh);

	return mesh;
}

const ball = (radius: number, [x, y, z]: Place = [1, 1, 1]) =>
	new SphereGeometry(radius, 24, 16).scale(x, y, z);

const ring = (radius: number, thickness: number) =>
	new TorusGeometry(radius, thickness, 14, 40).rotateX(Math.PI / 2);

/** A straight balloon, standing up. */
const sausage = (radius: number, length: number) => new CapsuleGeometry(radius, length, 5, 16);

const THICK = 0.5;
const DIGIT_HEIGHT = 0.3;

/** A line through some points on the water, with round corners. */
function softLine(points: Vector3[]) {
	const path = new CurvePath<Vector3>();
	let from = points[0] ?? new Vector3();

	for (const [i, corner] of points.entries()) {
		const previous = points[i - 1];
		const next = points[i + 1];

		if (!previous) {
			continue;
		}

		if (!next) {
			path.add(new LineCurve3(from, corner));
			continue;
		}

		const start = corner.clone().add(previous.clone().sub(corner).setLength(0.42));
		const end = corner.clone().add(next.clone().sub(corner).setLength(0.42));
		path.add(new LineCurve3(from, start));
		path.add(new QuadraticBezierCurve3(start, corner, end));
		from = end;
	}

	return path;
}

const tube = (path: Curve<Vector3>, isClosed: boolean) =>
	new TubeGeometry(path, 90, THICK, 16, isClosed);

const valve = (group: Group, paints: Paints, place: Place) =>
	add(group, new CylinderGeometry(0.07, 0.09, 0.16, 16), paints.cream, place);

function four(paints: Paints, paint: Paints[keyof Paints]) {
	const group = new Group();
	const points = [
		[0.5, 1.45],
		[0.5, -1.45],
		[-1.05, 0.5],
		[1.15, 0.5],
	].map(([x = 0, z = 0]) => new Vector3(x, 0, z));
	add(group, tube(softLine(points), false), paint, [0, DIGIT_HEIGHT, 0]);

	for (const end of [points[0], points.at(-1)]) {
		add(group, ball(THICK), paint, [end?.x ?? 0, DIGIT_HEIGHT, end?.z ?? 0]);
	}

	valve(group, paints, [0.5, 0.86, 1.2]);

	return group;
}

function zero(paints: Paints, paint: Paints[keyof Paints]) {
	const group = new Group();
	const outline = new EllipseCurve(0, 0, 0.92, 1.45).getPoints(24).slice(0, -1);
	const path = new CatmullRomCurve3(
		outline.map(({ x, y }) => new Vector3(x, 0, y)),
		true,
	);
	add(group, tube(path, true), paint, [0, DIGIT_HEIGHT, 0]);
	valve(group, paints, [0, 0.86, 1.45]);

	return group;
}

/** One float for each Island. */
const ISLAND_FLOATS: Record<IslandSlug, (group: Group, paints: Paints) => void> = {
	/** The painted town, on a ring. */
	maravelle(group, { red, yellow, cream, leaf, ink }) {
		add(group, ring(1.05, 0.34), cream, [0, 0.2, 0]);
		const houses = [
			{ x: 0, z: 0, tall: 1.5, paint: red },
			{ x: -0.62, z: 0.1, tall: 1, paint: yellow },
			{ x: 0.62, z: 0, tall: 1.15, paint: leaf },
			{ x: 0.1, z: 0.66, tall: 0.8, paint: cream },
			{ x: -0.35, z: -0.6, tall: 1.15, paint: cream },
			{ x: 0.45, z: -0.6, tall: 0.9, paint: yellow },
			{ x: -0.5, z: 0.65, tall: 0.55, paint: red },
		];

		for (const { x, z, tall, paint } of houses) {
			add(group, sausage(0.31, tall * 0.7), paint, [x, 0.35 + tall * 0.4, z]);
			add(group, ball(0.09), ink, [x, 0.35 + tall * 0.72, z + 0.27]);
		}
	},
	/** A sun lounger under a palm. */
	soleya(group, { red, yellow, cream, leaf, shade }) {
		for (let i = -3; i <= 3; i++) {
			const slat = sausage(0.23, 1.15).rotateX(Math.PI / 2);
			add(group, slat, i % 2 ? yellow : cream, [i * 0.4, 0.2, 0]);
		}

		const pillow = sausage(0.33, 0.85).rotateX(Math.PI / 2);
		add(group, pillow, red, [-1.3, 0.48, 0]).rotation.z = 0.2;

		for (let i = 0; i < 4; i++) {
			add(group, ball(0.19), yellow, [0.85 + i * 0.05, 0.5 + i * 0.27, 0]);
		}

		for (let i = 0; i < 6; i++) {
			const frond = ball(0.345, [1.9, 0.34, 0.66]).translate(0.48, 0, 0);
			const angle = (i / 6) * Math.PI * 2;
			add(group, frond, i % 2 ? shade : leaf, [1, 1.6, 0]).rotation.set(0, angle, -0.35);
		}
	},
	/** The volcano, with lava down three sides and smoke. */
	montalba(group, { red, yellow, cream, leaf, shade }) {
		const floors = [
			{ radius: 1.25, thickness: 0.36, paint: leaf },
			{ radius: 0.98, thickness: 0.35, paint: shade },
			{ radius: 0.72, thickness: 0.33, paint: leaf },
			{ radius: 0.48, thickness: 0.3, paint: shade },
		];

		for (const [i, { radius, thickness, paint }] of floors.entries()) {
			add(group, ring(radius, thickness), paint, [0, 0.22 + i * 0.5, 0]);
		}

		add(group, ball(0.42, [1, 0.5, 1]), yellow, [0, 1.92, 0]);

		for (const { angle, long } of [
			{ angle: 1.2, long: 1.15 },
			{ angle: 2.6, long: 0.7 },
			{ angle: -0.6, long: 0.85 },
		]) {
			const x = Math.cos(angle);
			const z = Math.sin(angle);
			const lava = sausage(0.17, long).translate(0, -long / 2, 0);
			const place: Place = [x * 0.62, 1.98, z * 0.62];
			add(group, lava, red, place).rotation.set(-z * 0.52, 0, x * 0.52);
		}

		add(group, ball(0.3), cream, [0, 2.4, 0]);
		add(group, ball(0.36), cream, [0.24, 2.75, -0.1]);
		add(group, ball(0.28), cream, [-0.12, 3.05, -0.2]);
	},
	/** The lighthouse. */
	"brisa-cay"(group, { red, yellow, cream }) {
		add(group, ring(0.98, 0.33), yellow, [0, 0.18, 0]);

		for (let i = 0; i < 6; i++) {
			const floor = ball(0.56 - i * 0.045, [1, 0.62, 1]);
			add(group, floor, i % 2 ? cream : red, [0, 0.3 + i * 0.4, 0]);
		}

		add(group, ball(0.27), yellow, [0, 2.62, 0]);
		add(group, ball(0.33, [1, 0.45, 1]), red, [0, 2.88, 0]);
	},
	/** A cocoa pod, cut open. */
	cocorane(group, { red, yellow, cream, leaf }) {
		for (let i = 0; i < 9; i++) {
			const angle = (i / 9) * Math.PI * 2;
			const place: Place = [0, 0.42 + Math.sin(angle) * 0.42, Math.cos(angle) * 0.5];
			add(group, ball(0.42, [3.1, 1, 1]), i % 2 ? yellow : red, place);
		}

		for (let i = -2; i <= 2; i++) {
			add(group, ball(0.25, [1, 0.8, 1.15]), cream, [i * 0.42, 0.98 - Math.abs(i) * 0.06, 0.06]);
		}

		add(group, sausage(0.11, 0.4).rotateZ(Math.PI / 2), leaf, [-1.5, 0.45, 0]);
	},
	/** A turtle, as on its beach. */
	"isla-perdida"(group, { yellow, leaf, shade, ink }) {
		add(group, ring(0.88, 0.3), leaf, [0, 0.22, 0]);
		add(group, ball(0.86, [1, 0.66, 1]), shade, [0, 0.36, 0]);
		add(group, ball(0.23, [1, 0.55, 1]), yellow, [0, 0.95, 0]);

		for (let i = 0; i < 6; i++) {
			const angle = (i / 6) * Math.PI * 2;
			const place: Place = [Math.cos(angle) * 0.5, 0.83, Math.sin(angle) * 0.5];
			add(group, ball(0.2, [1, 0.55, 1]), yellow, place);
		}

		add(group, ball(0.39), leaf, [1.42, 0.45, 0]);

		for (const side of [-1, 1]) {
			add(group, ball(0.07), ink, [1.68, 0.6, side * 0.19]);
			const front = ball(0.34, [1.6, 0.42, 0.75]);
			add(group, front, leaf, [0.68, 0.2, side * 1.12]).rotation.y = -side * 0.7;
			const back = ball(0.27, [1.4, 0.42, 0.75]);
			add(group, back, leaf, [-0.86, 0.2, side * 0.9]).rotation.y = side * 0.7;
		}
	},
};

/** How much room each takes on the water, its weight, and the way it faces at rest. */
export type Inflatable = { group: Group; radius: number; mass: number; rest: number };

/** The digits of 404, then a float for each Island: the order of `homes` in floating.ts. */
export function createInflatables(): Inflatable[] {
	const paints = createPaints();
	const digit = (group: Group, rest: number) => ({ group, radius: 1.7, mass: 2.4, rest });
	const island = (slug: IslandSlug, radius: number, rest: number) => {
		const group = new Group();
		ISLAND_FLOATS[slug](group, paints);

		return { group, radius, mass: 1, rest };
	};

	return [
		digit(four(paints, paints.red), -0.1),
		digit(zero(paints, paints.cream), 0.07),
		digit(four(paints, paints.yellow), 0.1),
		island("maravelle", 1.4, 0.3),
		island("soleya", 1.55, 0.5),
		island("montalba", 1.6, 0),
		island("brisa-cay", 1.3, 0.2),
		island("cocorane", 1.45, -0.35),
		island("isla-perdida", 1.5, -0.6),
	];
}
