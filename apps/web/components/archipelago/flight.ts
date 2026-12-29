import { clamp, mix } from "./terrain";

/** The plane seen from above. A heading of 0 goes south, towards the visitor. */
export type Flying = { x: number; z: number; heading: number; turn: number };

export type Course =
	/** The visitor steers: -1 is right, 1 is left. */
	| { kind: "steered"; side: -1 | 0 | 1 }
	/** Go there, then circle around it. */
	| { kind: "goal"; x: number; z: number; circle: number }
	/** No goal: wander, and come back before leaving the map. */
	| { kind: "free" };

const SPEED = 3.2;
const SHARPEST_TURN = 1.3;
const EDGE_OF_MAP = 27;

/** Moves `from` towards `to`, the same at any frame rate. */
export const ease = (from: number, to: number, speed: number, seconds: number) =>
	mix(from, to, 1 - Math.exp(-speed * seconds));

/** The same angle between -π and π, so the plane turns the short way. */
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

const turnTowards = (heading: number, aim: number) =>
	clamp(shortest(aim - heading) * 2, -SHARPEST_TURN, SHARPEST_TURN);

function wantedTurn({ x, z, heading }: Flying, course: Course, time: number) {
	if (course.kind === "steered" && course.side !== 0) {
		return course.side * SHARPEST_TURN;
	}

	if (course.kind === "goal") {
		const far = Math.hypot(course.x - x, course.z - z);
		const { circle } = course;
		// Aim at the goal from afar, and beside it when close: that makes a circle.
		const beside = (Math.PI / 2) * clamp((circle * 1.6 - far) / (circle * 0.6));

		return turnTowards(heading, Math.atan2(course.x - x, course.z - z) + beside);
	}

	return Math.hypot(x, z) > EDGE_OF_MAP
		? turnTowards(heading, Math.atan2(-x, -z))
		: Math.sin(time * 0.3) * 0.25;
}

/** Where the plane is `seconds` later. */
export function fly(plane: Flying, course: Course, seconds: number, time: number): Flying {
	const turn = ease(plane.turn, wantedTurn(plane, course, time), 3, seconds);
	const heading = plane.heading + turn * seconds;

	return {
		x: plane.x + Math.sin(heading) * SPEED * seconds,
		z: plane.z + Math.cos(heading) * SPEED * seconds,
		heading,
		turn,
	};
}
