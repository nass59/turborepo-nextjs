import {
	type BufferGeometry,
	Color,
	Float32BufferAttribute,
	InstancedMesh,
	type Material,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	type MeshLambertMaterialParameters,
	Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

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
	/** How far the wind bends it to the west. */
	lean?: number;
	color?: string;
};

type Place = {
	x?: number;
	y?: number;
	z?: number;
	turn?: number;
	lean?: number;
	size?: number | [number, number, number];
};

function matrixOf({ x = 0, y = 0, z = 0, turn = 0, lean = 0, size = 1 }: Place) {
	const one = new Object3D();
	// Turned first, then bent.
	one.rotation.order = "ZYX";
	one.position.set(x, y, z);
	one.rotation.set(0, turn, lean);
	one.scale.set(...(typeof size === "number" ? ([size, size, size] as const) : size));
	one.updateMatrix();

	return one.matrix;
}

/** Many copies of one shape, drawn at once: the map has more than a thousand palms, bushes and houses. */
export function copies(
	geometry: BufferGeometry,
	material: Material,
	list: Copy[],
	parent: Object3D,
) {
	const mesh = new InstancedMesh(geometry, material, list.length);

	for (const [i, copy] of list.entries()) {
		mesh.setMatrixAt(i, matrixOf(copy));

		if (copy.color) {
			mesh.setColorAt(i, new Color(copy.color));
		}
	}

	mesh.castShadow = true;
	mesh.receiveShadow = true;
	parent.add(mesh);

	return mesh;
}

/** Small painted parts that end up as one shape, so that a harbour costs as little to draw as a box. */
export type Kit = {
	add: (geometry: BufferGeometry, color: string, place?: Place) => void;
	/** The same kit, from another place. */
	at: (place: Place) => Kit;
};

export function makeKit() {
	const parts: BufferGeometry[] = [];

	const from = (origin: Matrix4): Kit => ({
		add(geometry, color, place = {}) {
			const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
			part.deleteAttribute("uv");
			part.applyMatrix4(new Matrix4().multiplyMatrices(origin, matrixOf(place)));
			const count = part.getAttribute("position").count;
			const paint = new Color(color).toArray();
			const colours = Array.from({ length: count }, () => paint).flat();
			part.setAttribute("color", new Float32BufferAttribute(colours, 3));
			parts.push(part);
		},
		at: (place) => from(new Matrix4().multiplyMatrices(origin, matrixOf(place))),
	});

	return {
		...from(new Matrix4()),
		/** One geometry with every part, or null when nothing was added. */
		finish() {
			const whole = parts.length > 0 ? mergeGeometries(parts) : null;

			for (const part of parts) {
				part.dispose();
			}

			return whole;
		},
	};
}

/**
 * One shape made of the painted parts `fill` puts in the kit. What moves as a whole is built this way: apart, each part
 * would be one more call to the graphics card, and another one for its shadow.
 */
export function assemble(parent: Object3D, fill: (kit: Kit) => void) {
	const kit = makeKit();
	fill(kit);
	const shape = kit.finish();

	if (!shape) {
		throw new Error("nothing was added to the kit");
	}

	return solid(shape, matte("#ffffff", { vertexColors: true }), parent);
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
