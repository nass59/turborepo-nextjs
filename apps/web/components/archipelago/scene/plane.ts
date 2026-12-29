import {
	BoxGeometry,
	type BufferGeometry,
	CapsuleGeometry,
	CylinderGeometry,
	Group,
	LatheGeometry,
	type Material,
	Mesh,
	MeshBasicMaterial,
	type Object3D,
	SphereGeometry,
	Vector2,
} from "three";
import { ease, type Flying } from "../flight";
import { matte, solid } from "./build";

/** The airline's turboprop, with its nose towards the visitor. */
function turboprop() {
	const body = new Group();
	const cream = matte("#fff8e7");
	const red = matte("#e4513a");
	const yellow = matte("#ffc93c");
	const dark = matte("#24505a");
	const part = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) =>
		solid(geometry, material, body).position.set(x, y, z);

	const profile = [
		[0, -1.25],
		[0.07, -1.2],
		[0.17, -0.7],
		[0.23, -0.2],
		[0.23, 0.55],
		[0.17, 0.82],
		[0, 0.98],
	].map(([radius, along]) => new Vector2(radius, along));
	part(new LatheGeometry(profile, 12).rotateX(Math.PI / 2), cream, 0, 0, 0);
	part(new CylinderGeometry(0.236, 0.236, 0.16, 12).rotateX(Math.PI / 2), red, 0, 0, -0.28);
	// Wing, fin, tail and windscreen.
	part(new BoxGeometry(2.9, 0.05, 0.36), yellow, 0, 0.24, 0.12);
	part(new BoxGeometry(0.05, 0.52, 0.34), red, 0, 0.32, -1.03);
	part(new BoxGeometry(0.98, 0.045, 0.24), yellow, 0, 0.56, -1.06);
	part(new BoxGeometry(0.3, 0.1, 0.14), dark, 0, 0.13, 0.7);

	const propellers = [-1, 1].map((side) => {
		const engine = new CapsuleGeometry(0.09, 0.42, 4, 8).rotateX(Math.PI / 2);
		part(engine, cream, side * 0.62, 0.17, 0.24);

		for (let i = 0; i < 5; i++) {
			part(new BoxGeometry(0.02, 0.08, 0.08), dark, side * 0.226, 0.05, 0.42 - i * 0.2);
		}

		const propeller = new Group();
		propeller.position.set(side * 0.62, 0.17, 0.58);
		propeller.add(
			new Mesh(new BoxGeometry(0.05, 0.62, 0.02), dark),
			new Mesh(new BoxGeometry(0.62, 0.05, 0.02), dark),
		);
		body.add(propeller);

		return propeller;
	});

	return { body, propellers };
}

const DOTS = 26;
const SECONDS_PER_DOT = 0.22;

/** The dots the plane leaves behind, the oldest one moved to the front each time. */
function addTrail(scene: Object3D) {
	const dots = Array.from({ length: DOTS }, () => {
		const material = new MeshBasicMaterial({ color: "#fff8e7", transparent: true });
		const dot = new Mesh(new SphereGeometry(0.05, 6, 6), material);
		// Under the sea until its turn comes.
		dot.position.y = -5;
		scene.add(dot);

		return dot;
	});
	let waited = 0;

	return function leave(from: Object3D, seconds: number) {
		waited += seconds;

		if (waited < SECONDS_PER_DOT) {
			return;
		}

		waited = 0;
		const oldest = dots.pop();

		if (oldest) {
			oldest.position.copy(from.position);
			dots.unshift(oldest);
		}

		for (const [i, dot] of dots.entries()) {
			dot.material.opacity = 0.75 * (1 - i / DOTS);
		}
	};
}

export function addPlane(scene: Object3D) {
	const { body, propellers } = turboprop();
	const plane = new Group();
	plane.add(body);
	plane.scale.setScalar(1.25);
	scene.add(plane);
	const leaveTrail = addTrail(scene);

	return function show(flying: Flying, isClose: boolean, seconds: number, time: number) {
		plane.position.set(flying.x, 3.9 + Math.sin(time * 1.3) * 0.08, flying.z);
		plane.rotation.y = flying.heading;
		plane.scale.setScalar(ease(plane.scale.x, isClose ? 0.8 : 1.25, 3, seconds));
		body.rotation.z = -flying.turn * 0.55;

		for (const propeller of propellers) {
			propeller.rotation.z += seconds * 26;
		}

		leaveTrail(plane, seconds);
	};
}
