import {
	AdditiveBlending,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Mesh,
	MeshBasicMaterial,
	type Object3D,
} from "three";
import { AT } from "../view";
import { matte, solid } from "./build";

/** A cone of light, bright at the lamp and gone at the far end. */
function lightBeam() {
	const length = 7;
	const cone = new ConeGeometry(0.9, length, 20, 1, true)
		.translate(0, -length / 2, 0)
		.rotateZ(Math.PI / 2);
	const points = cone.getAttribute("position");
	const colours: number[] = [];

	for (let i = 0; i < points.count; i++) {
		const near = 1 - Math.min(1, Math.abs(points.getX(i)) / length);
		colours.push(near, near, near);
	}

	cone.setAttribute("color", new Float32BufferAttribute(colours, 3));

	return cone;
}

/** Brisa Cay's lighthouse. */
export function addLighthouse(scene: Object3D) {
	const tower = new Group();
	const { x, z } = AT["brisa-cay"];
	tower.position.set(x + 0.25, 0.4, z - 0.25);
	scene.add(tower);

	for (let i = 0; i < 5; i++) {
		const ring = new CylinderGeometry(0.2 - i * 0.02, 0.22 - i * 0.02, 0.3, 12);
		solid(ring, matte(i % 2 ? "#e4513a" : "#fff8e7"), tower).position.y = i * 0.3 + 0.1;
	}

	solid(new ConeGeometry(0.19, 0.2, 12), matte("#e4513a"), tower).position.y = 1.85;
	const lamp = new CylinderGeometry(0.11, 0.11, 0.22, 10).translate(0, 1.66, 0);
	tower.add(new Mesh(lamp, new MeshBasicMaterial({ color: "#ffe28a" })));

	const light = new MeshBasicMaterial({
		color: "#ffe9a8",
		transparent: true,
		opacity: 0,
		depthWrite: false,
		side: DoubleSide,
		vertexColors: true,
		blending: AdditiveBlending,
	});
	const beam = new Mesh(lightBeam(), light);
	beam.position.y = 1.66;
	tower.add(beam);

	return { beam, light };
}
