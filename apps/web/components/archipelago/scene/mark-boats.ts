import {
	BoxGeometry,
	CanvasTexture,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	IcosahedronGeometry,
	type Material,
	Mesh,
	type Object3D,
	PlaneGeometry,
	Shape,
	SRGBColorSpace,
	type Vector3,
} from "three";
import { matte, solid } from "./build";

/** What the site is built with: the makers' own logos, unchanged, in public/marks. */
const MARKS: {
	name: string;
	/** The open water its boat sails in. */
	water: { x: number; z: number };
}[] = [
	{ name: "nextjs", water: { x: 13, z: -9 } },
	{ name: "turborepo", water: { x: -6, z: -8 } },
	{ name: "react", water: { x: -1, z: 9.5 } },
	{ name: "typescript", water: { x: 13.6, z: 8.4 } },
];

const CLOTH = 256;

/** A logo on light cloth. It is blank until the picture is there. */
function cloth(name: string, onReady: () => void) {
	const canvas = document.createElement("canvas");
	canvas.width = CLOTH;
	canvas.height = CLOTH;
	const pen = canvas.getContext("2d");
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;

	if (pen) {
		pen.fillStyle = "#fff8e7";
		pen.fillRect(0, 0, CLOTH, CLOTH);
		const picture = new Image();
		picture.onload = () => {
			const room = CLOTH * 0.76;
			const shape = picture.width / picture.height;
			const width = shape > 1 ? room : room * shape;
			const height = width / shape;
			pen.drawImage(picture, (CLOTH - width) / 2, (CLOTH - height) / 2, width, height);
			texture.needsUpdate = true;
			onReady();
		};

		picture.src = `/marks/${name}.svg`;
	}

	return texture;
}

/** A hull seen from above, with its bow to the right, then given a height. */
function hullShape(size: number, height: number) {
	const outline = new Shape();
	outline.moveTo(-1.2 * size, -0.34 * size);
	outline.lineTo(0.6 * size, -0.42 * size);
	outline.lineTo(1.5 * size, 0);
	outline.lineTo(0.6 * size, 0.42 * size);
	outline.lineTo(-1.2 * size, 0.34 * size);

	return new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2);
}

function markBoat(name: string, lamp: Material, onReady: () => void) {
	const boat = new Group();
	const hull = new Group();
	boat.add(hull);
	solid(hullShape(1, 0.3), matte("#e4513a"), hull);
	solid(hullShape(1.06, 0.08), matte("#fff8e7"), hull).position.y = 0.3;
	solid(hullShape(0.86, 0.02), matte("#b07c4f"), hull).position.y = 0.38;
	solid(new BoxGeometry(0.5, 0.26, 0.42), matte("#ffc93c"), hull).position.set(-0.75, 0.52, 0);
	const mast = solid(new CylinderGeometry(0.04, 0.05, 2.5, 6), matte("#b07c4f"), boat);
	mast.position.y = 1.45;
	const rig = new Group();
	boat.add(rig);
	const sheet = new PlaneGeometry(1.45, 1.45, 6, 1);
	const points = sheet.getAttribute("position");

	// The wind fills it.
	for (let i = 0; i < points.count; i++) {
		points.setZ(i, 0.16 * Math.cos((points.getX(i) / 1.45) * Math.PI));
	}

	sheet.computeVertexNormals();
	const map = cloth(name, onReady);
	// It gives its own light by night: daylight.ts decides how much.
	const canvas = matte("#ffffff", {
		map,
		emissive: "#ffffff",
		emissiveMap: map,
		emissiveIntensity: 0,
		side: DoubleSide,
		flatShading: false,
	});
	const sail = solid(sheet, canvas, rig);
	sail.position.set(0, 1.95, 0.1);
	// Towards the camera, which looks down on the map.
	sail.rotation.x = -0.35;

	const lantern = new Mesh(new IcosahedronGeometry(0.13, 0), lamp);
	lantern.position.set(1.15, 0.6, 0);
	hull.add(lantern);

	return { boat, hull, rig, canvas };
}

/** Four boats that carry the logos of what the site is built with. `lamp` lights their lanterns. */
export function addMarkBoats(scene: Object3D, lamp: Material, onReady: () => void) {
	const boats = MARKS.map(({ name, water }, i) => {
		const parts = markBoat(name, lamp, onReady);
		scene.add(parts.boat);

		return { ...parts, water, start: i * 1.7 };
	});

	return {
		sails: boats.map(({ canvas }) => canvas),
		/** Moves them a little, and turns their sails to `eye`, so that a logo is always seen from the front. */
		move(time: number, eye: Vector3, size: number) {
			for (const { boat, hull, rig, water, start } of boats) {
				const angle = start + time * 0.06;
				boat.position.set(
					water.x + Math.cos(angle) * 0.9,
					0.04 + Math.sin(time * 1.6 + start) * 0.04,
					water.z + Math.sin(angle) * 0.6,
				);
				boat.scale.setScalar(size);
				boat.rotation.z = Math.sin(time * 1.1 + start) * 0.05;
				hull.rotation.y = Math.sin(angle) * 0.5;
				rig.rotation.y = Math.atan2(eye.x - boat.position.x, eye.z - boat.position.z);
			}
		},
	};
}
