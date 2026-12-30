import {
	BoxGeometry,
	ConeGeometry,
	CylinderGeometry,
	IcosahedronGeometry,
	type Object3D,
	SphereGeometry,
} from "three";
import type { Kit } from "../build";

// What the objects of every Island are made with.

export type Site = {
	kit: Kit;
	/** The same, for what shines by day and by night. */
	lights: Kit;
	group: Object3D;
	random: () => number;
};

/** What moves gets the time, in seconds. */
export type Build = (site: Site) => ((time: number) => void) | void;

// Each is 1 wide and 1 tall, on the ground, and copied into a kit.
export const BOX = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const POST = new CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0);
export const CONE = new ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0);
export const BALL = new IcosahedronGeometry(0.5, 0);
export const DOME = new SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);

export const SOUTH = Math.PI / 2;
export const WOOD = "#b07c4f";
export const CREAM = "#fff8e7";
export const RED = "#e4513a";
export const SUN = "#ffc93c";
export const INK = "#10333b";

/** A small rowing or fishing boat, bow to the east. */
export function boat(kit: Kit, paint: string, mast = false) {
	// A box on its corner makes the bow.
	for (const [color, y, height, width] of [
		[paint, 0, 0.1, 0.2],
		[CREAM, 0.1, 0.025, 0.225],
	] as const) {
		const bow = width / Math.SQRT2;
		kit.add(BOX, color, { y, size: [0.42, height, width] });
		kit.add(BOX, color, { x: 0.21, y, turn: Math.PI / 4, size: [bow, height, bow] });
	}

	kit.add(BOX, WOOD, { x: 0.02, y: 0.12, size: [0.3, 0.012, 0.14] });

	if (mast) {
		kit.add(BOX, CREAM, { x: -0.1, y: 0.12, size: [0.13, 0.13, 0.13] });
		kit.add(POST, WOOD, { x: 0.06, y: 0.1, size: [0.02, 0.42, 0.02] });
	}
}
