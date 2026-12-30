import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { SHAPES } from "./terrain";

// Where things of the 3D map show on the screen when the whole map is in view. It is worked out without three.js, so
// the server can already put each Island's link where the 3D model will appear.

export type Point = { x: number; y: number; z: number };
/** A camera: where it is, what it looks at, and its angle in degrees, along the side the map fills. */
export type View = { eye: Point; look: Point; angle: number };

/** From this width for a height of 1, the map is seen as `wide`. The container query in archipelago.module.css agrees. */
export const WIDE_FROM = 5 / 4;

/** The Islands fill the height of a wide map, and the width of a tall one, from a phone to a large window. */
export const WHOLE_MAP = {
	wide: { eye: { x: 0.3, y: 43, z: 40.5 }, look: { x: 0.3, y: 0, z: -3.9 }, angle: 32 },
	tall: { eye: { x: -1, y: 73.7, z: 47.6 }, look: { x: -1, y: 0, z: -4 }, angle: 25.9 },
} as const satisfies Record<string, View>;

const UNITS_PER_KM = 0.13;

/** Each Island's middle on the map: x goes east, z goes south. */
export const AT = Object.fromEntries(
	ISLANDS.map(({ slug, place }) => [
		slug,
		{ x: place.east * UNITS_PER_KM, z: place.south * UNITS_PER_KM },
	]),
	// Safe: ISLANDS holds every slug.
) as Record<IslandSlug, { x: number; z: number }>;

/** The point an Island's name floats at, above its highest part. */
export function namePoint(slug: IslandSlug): Point {
	return { ...AT[slug], y: SHAPES[slug].nameHeight };
}

const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y + a.z * b.z;

const cross = (a: Point, b: Point): Point => ({
	x: a.y * b.z - a.z * b.y,
	y: a.z * b.x - a.x * b.z,
	z: a.x * b.y - a.y * b.x,
});

function unit(a: Point): Point {
	const length = Math.hypot(a.x, a.y, a.z);

	return { x: a.x / length, y: a.y / length, z: a.z / length };
}

/**
 * Where a point shows, from the middle of the map, as shares of the side the map fills: its height when `wide`, its
 * width when `tall`. The other side doesn't matter.
 */
export function project({ eye, look, angle }: View, point: Point) {
	const forward = unit(minus(look, eye));
	const right = unit(cross(forward, { x: 0, y: 1, z: 0 }));
	const up = cross(right, forward);
	const toPoint = minus(point, eye);
	const halfSide = dot(toPoint, forward) * Math.tan((angle * Math.PI) / 360);

	return {
		x: dot(toPoint, right) / halfSide / 2,
		y: -dot(toPoint, up) / halfSide / 2,
	};
}

/** The side the map fills, in pixels: `--side` in archipelago.module.css. A tall map that is nearly wide isn't larger than a wide one. */
export const sideOf = (width: number, height: number) =>
	width / height >= WIDE_FROM ? height : Math.min(width, 1.15 * height);

/** A camera's vertical angle, which is the one three.js asks for, when `angle` covers `side` out of `height`. */
export const verticalAngle = (angle: number, side: number, height: number) =>
	(Math.atan((Math.tan((angle * Math.PI) / 360) * height) / side) * 360) / Math.PI;

/** An Island's flat outline when the whole map is in view, in the same shares as `project`. */
export function outline(view: View, slug: IslandSlug) {
	const { x, z } = AT[slug];
	const { rx, rz } = SHAPES[slug];
	const left = project(view, { x: x - rx, y: 0, z });
	const right = project(view, { x: x + rx, y: 0, z });
	const back = project(view, { x, y: 0, z: z - rz });
	const front = project(view, { x, y: 0, z: z + rz });

	return {
		x: (left.x + right.x) / 2,
		y: (back.y + front.y) / 2,
		width: right.x - left.x,
		height: front.y - back.y,
	};
}
