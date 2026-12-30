import {
	BoxGeometry,
	BufferGeometry,
	Float32BufferAttribute,
	IcosahedronGeometry,
	type Object3D,
} from "three";
import { ISLANDS } from "@/lib/islands";
import { ease } from "../flight";
import { makeRandom } from "../terrain";
import { AT } from "../view";
import { assemble } from "./build";

const EDGE = 32;

type Clearing = { x: number; z: number; radius: number };

/** Clouds that drift east, and shrink where they would hide something. */
export function addClouds(scene: Object3D) {
	const random = makeRandom(11);
	const clouds = Array.from({ length: 9 }, () => {
		const cloud = assemble(scene, (kit) => {
			for (let i = 0; i < 5; i++) {
				kit.add(new IcosahedronGeometry(0.5 + random() * 0.45, 1), "#ffffff", {
					x: (i - 2) * 0.62,
					y: random() * 0.25,
					z: random() * 0.6,
					size: [1, 0.62, 1],
				});
			}
		});

		cloud.position.set(random() * 56 - 28, 5.2 + random() * 1.4, random() * 40 - 22);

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

function sailingBoat(scene: Object3D) {
	const [foot, top, end] = [
		[0, 0.08, 0],
		[0, 0.85, 0],
		[0.36, 0.1, 0.06],
	] as const;
	const sail = new BufferGeometry();
	// Once for each side.
	const corners = [foot, top, end, foot, end, top].flat();
	sail.setAttribute("position", new Float32BufferAttribute(corners, 3));
	sail.computeVertexNormals();

	return assemble(scene, (kit) => {
		kit.add(new BoxGeometry(0.5, 0.12, 0.2), "#e4513a");
		kit.add(sail, "#fff8e7");
	});
}

/** A boat that goes slowly around each Island. */
export function addBoats(scene: Object3D) {
	const random = makeRandom(5);
	const boats = ISLANDS.map(({ slug }) => {
		return {
			boat: sailingBoat(scene),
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
