import {
	BoxGeometry,
	CapsuleGeometry,
	CylinderGeometry,
	DynamicDrawUsage,
	Group,
	InstancedBufferAttribute,
	InstancedMesh,
	LatheGeometry,
	Matrix4,
	MeshBasicMaterial,
	type Object3D,
	SphereGeometry,
	Vector2,
} from "three";
import { ease, type Flying } from "../flight";
import { assemble } from "./build";

const CREAM = "#fff8e7";
const RED = "#e4513a";
const YELLOW = "#ffc93c";
const DARK = "#24505a";

/** The airline's turboprop, with its nose towards the visitor. */
function turboprop() {
	const body = new Group();
	const profile = [
		[0, -1.25],
		[0.07, -1.2],
		[0.17, -0.7],
		[0.23, -0.2],
		[0.23, 0.55],
		[0.17, 0.82],
		[0, 0.98],
	].map(([radius, along]) => new Vector2(radius, along));

	assemble(body, (kit) => {
		kit.add(new LatheGeometry(profile, 12).rotateX(Math.PI / 2), CREAM);
		kit.add(new CylinderGeometry(0.236, 0.236, 0.16, 12).rotateX(Math.PI / 2), RED, { z: -0.28 });
		// Wing, fin, tail and windscreen.
		kit.add(new BoxGeometry(2.9, 0.05, 0.36), YELLOW, { y: 0.24, z: 0.12 });
		kit.add(new BoxGeometry(0.05, 0.52, 0.34), RED, { y: 0.32, z: -1.03 });
		kit.add(new BoxGeometry(0.98, 0.045, 0.24), YELLOW, { y: 0.56, z: -1.06 });
		kit.add(new BoxGeometry(0.3, 0.1, 0.14), DARK, { y: 0.13, z: 0.7 });

		for (const side of [-1, 1]) {
			const engine = new CapsuleGeometry(0.09, 0.42, 4, 8).rotateX(Math.PI / 2);
			kit.add(engine, CREAM, { x: side * 0.62, y: 0.17, z: 0.24 });

			for (let i = 0; i < 5; i++) {
				const place = { x: side * 0.226, y: 0.05, z: 0.42 - i * 0.2 };
				kit.add(new BoxGeometry(0.02, 0.08, 0.08), DARK, place);
			}
		}
	});

	const propellers = [-1, 1].map((side) => {
		const propeller = assemble(body, (kit) => {
			kit.add(new BoxGeometry(0.05, 0.62, 0.02), DARK);
			kit.add(new BoxGeometry(0.62, 0.05, 0.02), DARK);
		});
		propeller.castShadow = false;
		propeller.receiveShadow = false;
		propeller.position.set(side * 0.62, 0.17, 0.58);

		return propeller;
	});

	return { body, propellers };
}

const DOTS = 26;
const SECONDS_PER_DOT = 0.22;

/** The dots the plane leaves behind. The newest is the first, and each one after it is paler. */
function addTrail(scene: Object3D) {
	const shape = new SphereGeometry(0.05, 6, 6);
	const paints = Array.from({ length: DOTS }, (_, i) => [1, 1, 1, 0.75 * (1 - i / DOTS)]).flat();
	shape.setAttribute("color", new InstancedBufferAttribute(new Float32Array(paints), 4));
	const material = new MeshBasicMaterial({ color: CREAM, transparent: true, vertexColors: true });
	const dots = new InstancedMesh(shape, material, DOTS);
	dots.instanceMatrix.setUsage(DynamicDrawUsage);
	// They are all over the map.
	dots.frustumCulled = false;
	scene.add(dots);
	const place = new Matrix4();

	// Under the sea until its turn comes.
	for (let i = 0; i < DOTS; i++) {
		dots.setMatrixAt(i, place.makeTranslation(0, -5, 0));
	}

	let waited = 0;

	return function leave(from: Object3D, seconds: number) {
		waited += seconds;

		if (waited < SECONDS_PER_DOT) {
			return;
		}

		waited = 0;
		// Each dot takes the place of the one before it: 16 numbers a place.
		dots.instanceMatrix.array.copyWithin(16, 0, (DOTS - 1) * 16);
		dots.setMatrixAt(0, place.makeTranslation(from.position));
		dots.instanceMatrix.needsUpdate = true;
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
