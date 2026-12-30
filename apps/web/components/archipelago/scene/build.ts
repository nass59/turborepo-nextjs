import {
	type BufferGeometry,
	Color,
	InstancedMesh,
	type Material,
	Mesh,
	MeshLambertMaterial,
	type MeshLambertMaterialParameters,
	Object3D,
} from "three";

// The pieces everything on the map is built with.

/** Flat faces without shine, like painted paper. */
export const matte = (color: string, more?: MeshLambertMaterialParameters) =>
	new MeshLambertMaterial({ color, flatShading: true, ...more });

/** A shape that gives and receives shadow. */
export function solid(geometry: BufferGeometry, material: Material, parent: Object3D) {
	const mesh = new Mesh(geometry, material);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);

	return mesh;
}

export type Copy = {
	x: number;
	y: number;
	z: number;
	size: number | [number, number, number];
	turn: number;
	color?: string;
};

/** Many copies of one shape, drawn at once: the map has more than a thousand palms, bushes and houses. */
export function copies(
	geometry: BufferGeometry,
	material: Material,
	list: Copy[],
	parent: Object3D,
) {
	const mesh = new InstancedMesh(geometry, material, list.length);
	const one = new Object3D();

	for (const [i, { x, y, z, size, turn, color }] of list.entries()) {
		const [width, height, depth] = typeof size === "number" ? [size, size, size] : size;
		one.position.set(x, y, z);
		one.rotation.y = turn;
		one.scale.set(width, height, depth);
		one.updateMatrix();
		mesh.setMatrixAt(i, one.matrix);

		if (color) {
			mesh.setColorAt(i, new Color(color));
		}
	}

	mesh.castShadow = true;
	mesh.receiveShadow = true;
	mesh.frustumCulled = false;
	parent.add(mesh);

	return mesh;
}

/** Frees the graphics memory of everything under `root`. */
export function disposeAll(root: Object3D) {
	root.traverse((part) => {
		if (!(part instanceof Mesh)) {
			return;
		}

		part.geometry.dispose();

		for (const material of [part.material].flat()) {
			if (material instanceof MeshLambertMaterial) {
				material.map?.dispose();
			}

			material.dispose();
		}

		if (part instanceof InstancedMesh) {
			part.dispose();
		}
	});
}
