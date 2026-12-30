import { IcosahedronGeometry, InstancedMesh, Object3D } from "three";
import { groundHeight } from "../../terrain";
import { matte } from "../build";
import { type Build, BALL, POST } from "./parts";

type Puff = {
	x: number;
	y: number;
	z: number;
	size: number;
	rise: number;
	start: number;
	period: number;
};

/** Smoke and steam: puffs that grow, drift with the wind and are gone. */
function addPuffs(group: Object3D, puffs: Puff[]) {
	const mesh = new InstancedMesh(new IcosahedronGeometry(0.5, 1), matte("#fff8f0"), puffs.length);
	mesh.frustumCulled = false;
	group.add(mesh);
	const one = new Object3D();

	return (time: number) => {
		for (const [i, { x, y, z, size, rise, start, period }] of puffs.entries()) {
			const age = (time / period + start) % 1;
			one.position.set(x - age * age * rise * 0.6, y + age * rise, z);
			one.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * age ** 0.6) * size));
			one.updateMatrix();
			mesh.setMatrixAt(i, one.matrix);
		}

		mesh.instanceMatrix.needsUpdate = true;
	};
}

export const montalba: Build = ({ kit, lights, group, random }) => {
	lights.add(POST, "#ff5a30", { y: 2.44, size: [0.86, 0.02, 0.86] });
	lights.add(POST, "#ffb03c", { x: 0.06, y: 2.45, z: 0.08, size: [0.44, 0.02, 0.36] });

	// The pool under the waterfall.
	const pool = { x: 0.3, z: 2.1 };
	const poolHeight = groundHeight("montalba", pool.x, pool.z);
	kit.add(POST, "#e4fbff", { ...pool, y: poolHeight - 0.03, size: [0.86, 0.06, 0.62] });
	kit.add(POST, "#5fd0d6", { ...pool, y: poolHeight - 0.02, size: [0.72, 0.06, 0.48] });

	// Hot springs by the sea, each in its ring of stones.
	const springs = [
		{ x: -1.6, z: 1.45, size: 0.46 },
		{ x: -1.2, z: 1.78, size: 0.38 },
		{ x: -1.12, z: 1.36, size: 0.27 },
	];

	for (const { x, z, size } of springs) {
		const y = groundHeight("montalba", x, z);
		const spring = kit.at({ x, y: y + 0.04, z });
		spring.add(POST, "#4fe0d0", { y: -0.05, size: [size, 0.12, size] });

		for (let i = 0; i < 9; i++) {
			const angle = (i / 9) * Math.PI * 2;
			spring.add(BALL, i % 2 ? "#8c7a6b" : "#6f6058", {
				x: (Math.cos(angle) * size) / 2,
				y: 0.02,
				z: (Math.sin(angle) * size) / 2,
				size: 0.12 + (i % 3) * 0.02,
				turn: i,
			});
		}
	}

	// Uneven and close together, or it looks like beads.
	const smoke = Array.from({ length: 16 }, (_, i) => ({
		x: -0.1 + (random() - 0.5) * 0.3,
		y: 2.5,
		z: -0.2 + (random() - 0.5) * 0.24,
		size: 0.24 + random() * 0.26,
		rise: 1.7 + random() * 0.4,
		start: i / 16,
		period: 10,
	}));
	const steam = springs.flatMap(({ x, z, size }, i) =>
		[0, 0.5].map((start) => ({
			x,
			y: groundHeight("montalba", x, z) + 0.12,
			z,
			size: size * 0.5,
			rise: 0.6,
			start: start + i * 0.2,
			period: 4,
		})),
	);

	return addPuffs(group, [...smoke, ...steam]);
};
