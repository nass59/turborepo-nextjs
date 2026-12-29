import {
	BoxGeometry,
	BufferGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	IcosahedronGeometry,
	type Object3D,
} from "three";
import { ISLANDS } from "@/lib/islands";
import { ease } from "../flight";
import { makeRandom } from "../terrain";
import { AT } from "../view";
import { matte, solid } from "./build";

const EDGE = 32;

type Clearing = { x: number; z: number; radius: number };

/** Clouds that drift east, and shrink where they would hide something. */
export function addClouds(scene: Object3D) {
	const random = makeRandom(11);
	const clouds = Array.from({ length: 9 }, () => {
		const cloud = new Group();

		for (let i = 0; i < 5; i++) {
			const puff = solid(
				new IcosahedronGeometry(0.5 + random() * 0.45, 1),
				matte("#ffffff"),
				cloud,
			);
			puff.position.set((i - 2) * 0.62, random() * 0.25, random() * 0.6);
			puff.scale.y = 0.62;
		}

		cloud.position.set(random() * 56 - 28, 5.2 + random() * 1.4, random() * 40 - 22);
		scene.add(cloud);

		return cloud;
	});

	return function drift(seconds: number, clearings: Clearing[]) {
		for (const cloud of clouds) {
			const { position, scale } = cloud;
			position.x = position.x > EDGE ? -EDGE : position.x + seconds * 0.25;
			const hides = clearings.some(
				({ x, z, radius }) => Math.hypot(position.x - x, position.z - z) < radius,
			);
			// Not 0: three.js can't invert a matrix without size.
			scale.setScalar(ease(scale.x, hides ? 0.001 : 1, 2.5, seconds));
		}
	};
}

function sailingBoat() {
	const boat = new Group();
	solid(new BoxGeometry(0.5, 0.12, 0.2), matte("#e4513a"), boat);
	const sail = new BufferGeometry();
	sail.setAttribute(
		"position",
		new Float32BufferAttribute([0, 0.08, 0, 0, 0.85, 0, 0.36, 0.1, 0.06], 3),
	);
	sail.computeVertexNormals();
	solid(sail, matte("#fff8e7", { side: DoubleSide }), boat);

	return boat;
}

/** A boat that goes slowly around each Island. */
export function addBoats(scene: Object3D) {
	const random = makeRandom(5);
	const boats = ISLANDS.map(({ slug }) => {
		const boat = sailingBoat();
		scene.add(boat);

		return {
			boat,
			middle: AT[slug],
			radius: 4.6 + random() * 1.6,
			start: random() * 6,
			speed: 0.03 + random() * 0.03,
		};
	});

	return function sail(time: number) {
		for (const { boat, middle, radius, start, speed } of boats) {
			const angle = start + time * speed;
			boat.position.set(
				middle.x + Math.cos(angle) * radius,
				0.05 + Math.sin(time * 2 + radius) * 0.02,
				middle.z + Math.sin(angle) * radius,
			);
			boat.rotation.set(Math.sin(time + radius) * 0.06, -angle - Math.PI / 2, 0);
		}
	};
}
