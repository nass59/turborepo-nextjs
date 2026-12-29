import {
	BackSide,
	DoubleSide,
	FrontSide,
	Group,
	Mesh,
	MeshStandardMaterial,
	PlaneGeometry,
	type Scene,
	type Texture,
} from "three";
import { clamp } from "../../archipelago/terrain";
import { CUT, HEIGHT, WIDTH } from "./sheet";

/** How far a point of the flat paper moves. */
type Shift = [x: number, y: number, z: number];

export type Paper = ReturnType<typeof addPaper>;

/** The part of the sheet between two places across it, printed on both sides. */
export function addPaper(scene: Scene, from: number, to: number, front: Texture, back: Texture) {
	const geometry = new PlaneGeometry(to - from, HEIGHT, 40, 26);
	geometry.translate((from + to) / 2, 0, 0);
	const points = geometry.getAttribute("position");
	const uv = geometry.getAttribute("uv");
	const flat = Array.from({ length: points.count }, (_, i) => ({
		x: points.getX(i),
		y: points.getY(i),
	}));

	for (const [i, { x, y }] of flat.entries()) {
		uv.setXY(i, x / WIDTH + 0.5, y / HEIGHT + 0.5);
	}

	const look = { roughness: 0.92, alphaTest: 0.5 };
	const face = new MeshStandardMaterial({ ...look, map: front, side: FrontSide });
	face.shadowSide = DoubleSide;
	const group = new Group();
	const meshes = [
		new Mesh(geometry, face),
		new Mesh(geometry, new MeshStandardMaterial({ ...look, map: back, side: BackSide })),
	];

	for (const mesh of meshes) {
		mesh.castShadow = true;
		group.add(mesh);
	}

	scene.add(group);

	return {
		group,
		/** Gives the front a print of its own. */
		setFront(texture: Texture) {
			face.map = texture;
		},
		bend(shape: (x: number, y: number) => Shift) {
			for (const [i, { x, y }] of flat.entries()) {
				const [dx, dy, dz] = shape(x, y);
				points.setXYZ(i, x + dx, y + dy, dz);
			}

			points.needsUpdate = true;
			geometry.computeVertexNormals();
		},
		remove() {
			scene.remove(group);
			geometry.dispose();

			for (const mesh of meshes) {
				mesh.material.dispose();
			}
		},
	};
}

/** The paper never lies quite flat. `breath` lifts its ends a little. */
const curl = (x: number, y: number, breath: number) =>
	0.09 + 0.055 * x * x * (1 + breath * 4) + 0.05 * Math.sin(x * 1.3 + y * 0.8 + 0.6) + 0.02 * y * x;

/** How far the tear has opened at a height: it goes from the bottom up. `torn` goes from 0 to 1. */
const opened = (y: number, torn: number) => Math.max(0, torn * 1.25 - (y + HEIGHT / 2) / HEIGHT);

/** The ticket: its edge lifts while the stub is pulled, and falls back once `released` reaches 1. */
export const ticketShape =
	(torn: number, released: number, breath: number) =>
	(x: number, y: number): Shift => {
		const nearCut = Math.max(0, 1 - (CUT - x) / 0.7) ** 2;
		const pulled = nearCut * clamp(opened(y, torn)) * 0.25 * (1 - released);

		return [0, 0, curl(x, y, breath) + pulled];
	};

/** The stub: it rolls towards the hand that pulls it. */
export const stubShape =
	(torn: number, breath: number) =>
	(x: number, y: number): Shift => {
		const across = (x - CUT) / (WIDTH / 2 - CUT);
		const open = opened(y, torn);

		return [
			open * 0.42 + Math.sin(open * 0.95) * 0.1,
			-open * 0.1,
			curl(x, y, breath) + open * (0.75 + across * 0.35) + open * open * 0.35,
		];
	};
