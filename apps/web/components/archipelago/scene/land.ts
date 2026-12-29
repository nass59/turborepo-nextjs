import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	Color,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	IcosahedronGeometry,
	MeshBasicMaterial,
	type Object3D,
	PlaneGeometry,
} from "three";
import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { clamp, groundHeight, hash, isWaterfall, makeRandom, SHAPES } from "../terrain";
import { AT } from "../view";
import { type Copy, copies, matte, solid } from "./build";

const PAINTS = ["#ff8a73", "#ffd166", "#7ed8c3", "#fff3dc", "#f7a1c4", "#8fc7f2"];
const ROOFS = ["#d9523c", "#c9462f", "#e76f51"];
const BUSHES = ["#3f9d5a", "#2f8650", "#6cc069"];

/** Everything that stands on one Island, from its middle, collected so each shape is drawn once. */
type Standing = Record<"trunks" | "palms" | "bushes" | "walls" | "roofs" | "windows", Copy[]>;

type Spot = { x: number; z: number; y: number };

/** Where each Island builds its houses, how many times to try, and how many it keeps. */
const TOWNS: Record<
	IslandSlug,
	{ tries: number; most: number; tall?: number; here: (spot: Spot) => boolean }
> = {
	maravelle: { tries: 900, most: 200, here: ({ z, y }) => z > -0.7 && y > 0.16 },
	soleya: { tries: 26, most: 26, tall: 0.22, here: ({ z }) => Math.abs(z) < 0.5 },
	montalba: {
		tries: 120,
		most: 9,
		tall: 0.24,
		here: ({ z, y }) => z > 1.2 && y > 0.14 && y < 0.7,
	},
	"brisa-cay": { tries: 60, most: 6, tall: 0.22, here: ({ x, z }) => x < -0.1 && z > 0 },
	cocorane: { tries: 120, most: 12, tall: 0.26, here: ({ z, y }) => z > 0.9 && y < 0.8 },
	"isla-perdida": { tries: 0, most: 0, here: () => false },
};

const FOREST_TRIES: Partial<Record<IslandSlug, number>> = {
	maravelle: 170,
	montalba: 420,
	cocorane: 170,
	"isla-perdida": 170,
};

function groundColour(slug: IslandSlug, { x, z, y }: Spot, shade: number) {
	const fromMiddle = Math.hypot(x, z);

	if (slug === "montalba" && fromMiddle < 0.5) {
		return new Color(fromMiddle < 0.3 ? "#ff7043" : "#7a5544");
	}

	if (isWaterfall(slug, x, z) && y > 0.2) {
		return new Color("#e4fbff");
	}

	if (y < 0.17) {
		return new Color("#ffe3a6");
	}

	if (slug === "montalba" && y > 2.2) {
		return new Color("#8c6a52");
	}

	return new Color("#58b368")
		.lerp(new Color("#2e8b57"), clamp(y / 1.6))
		.offsetHSL(0, 0, (shade - 0.5) * 0.05);
}

/** The ground of one Island, in small faces of one colour each. */
function ground(slug: IslandSlug) {
	const { rx, rz } = SHAPES[slug];
	const grid = new PlaneGeometry(rx * 2.7, rz * 2.7, 44, 44).rotateX(-Math.PI / 2);
	const corners = grid.getAttribute("position");

	for (let i = 0; i < corners.count; i++) {
		const x = corners.getX(i) + (hash(i, 1) - 0.5) * 0.08;
		const z = corners.getZ(i) + (hash(i, 2) - 0.5) * 0.08;
		corners.setXYZ(i, x, groundHeight(slug, x, z), z);
	}

	const land = grid.toNonIndexed();
	grid.dispose();
	const points = land.getAttribute("position");
	const colours = new Float32Array(points.count * 3);

	for (let i = 0; i < points.count; i += 3) {
		const y = (points.getY(i) + points.getY(i + 1) + points.getY(i + 2)) / 3;
		const colour = groundColour(slug, { x: points.getX(i), z: points.getZ(i), y }, hash(i, 5));

		for (let corner = 0; corner < 3; corner++) {
			colour.toArray(colours, (i + corner) * 3);
		}
	}

	land.setAttribute("color", new BufferAttribute(colours, 3));
	land.computeVertexNormals();

	return land;
}

/** Puts houses, palms and bushes on one Island. O(tries × houses), at most 900 × 200, once per visit. */
function settle(slug: IslandSlug, standing: Standing, random: () => number) {
	const { rx, rz } = SHAPES[slug];
	const houses: Spot[] = [];
	const isFree = (spot: Spot, room: number) =>
		houses.every((house) => Math.hypot(house.x - spot.x, house.z - spot.z) >= room);
	const pick = (list: string[]) => list[Math.floor(random() * list.length)];

	const scatter = (tries: number, put: (spot: Spot) => void) => {
		for (let i = 0; i < tries; i++) {
			const x = (random() * 2 - 1) * rx;
			const z = (random() * 2 - 1) * rz;
			const y = groundHeight(slug, x, z);

			if (y > 0.08) {
				put({ x, z, y });
			}
		}
	};

	const town = TOWNS[slug];
	scatter(town.tries, (spot) => {
		if (houses.length >= town.most || !town.here(spot) || !isFree(spot, 0.33)) {
			return;
		}

		houses.push(spot);
		const tall = town.tall ?? 0.3 + random() * 0.3;
		const turn = Math.round(random() * 3) * 0.4;
		const { x, z } = spot;
		const y = spot.y + tall * 0.55 - 0.05;
		standing.walls.push({
			x,
			y: spot.y + tall / 2 - 0.08,
			z,
			size: [0.26, tall, 0.26],
			turn,
			color: pick(PAINTS),
		});
		standing.roofs.push({
			x,
			y: spot.y + tall,
			z,
			size: 1,
			turn: turn + Math.PI / 4,
			color: pick(ROOFS),
		});
		standing.windows.push(
			{ x, y, z, size: [0.275, 0.07, 0.1], turn },
			{ x, y, z, size: [0.1, 0.07, 0.275], turn },
		);
	});

	scatter(slug === "soleya" ? 42 : 70, (spot) => {
		if (spot.y >= 0.4 || !isFree(spot, 0.3)) {
			return;
		}

		const size = 0.75 + random() * 0.5;
		const at = { x: spot.x, z: spot.z, size };
		standing.trunks.push({ ...at, y: spot.y, turn: random() * 6 });
		standing.palms.push({ ...at, y: spot.y + 0.62 * size, turn: random() * 6 });
	});

	scatter(FOREST_TRIES[slug] ?? 0, (spot) => {
		const inWater = [-0.2, 0, 0.2].some((side) => isWaterfall(slug, spot.x + side, spot.z));

		if (spot.y <= 0.45 || spot.y >= 2.1 || inWater || !isFree(spot, 0.3)) {
			return;
		}

		standing.bushes.push({
			x: spot.x,
			y: spot.y + 0.05,
			z: spot.z,
			size: 0.13 + random() * 0.13,
			turn: random() * 6,
			color: pick(BUSHES),
		});
	});
}

/** Seven leaves that hang from the top of a trunk. */
function palmLeaves() {
	const points: number[] = [];
	const at = (angle: number, out: number, y: number) => [
		Math.cos(angle) * out,
		y,
		Math.sin(angle) * out,
	];

	for (let i = 0; i < 7; i++) {
		const angle = (i / 7) * Math.PI * 2;
		const tip = at(angle, 0.46, -0.16);
		points.push(0, 0.06, 0, ...at(angle + 0.32, 0.22, 0.05), ...tip);
		points.push(0, 0.06, 0, ...tip, ...at(angle - 0.32, 0.22, 0.05));
	}

	const leaves = new BufferGeometry();
	leaves.setAttribute("position", new Float32BufferAttribute(points, 3));
	leaves.computeVertexNormals();

	return leaves;
}

/** The six Islands, each in a group with all that stands on it. `windows` is the material to light at night. */
export function addLand(scene: Object3D) {
	const random = makeRandom(7);
	const box = new BoxGeometry(1, 1, 1);
	const trunk = new CylinderGeometry(0.022, 0.04, 0.66, 5).translate(0, 0.32, 0);
	const leaves = palmLeaves();
	const bush = new IcosahedronGeometry(1, 0);
	const roof = new ConeGeometry(0.25, 0.17, 4);
	const earth = matte("#ffffff", { vertexColors: true });
	const wood = matte("#b07c4f");
	const palm = matte("#39a85b", { side: DoubleSide });
	const painted = matte("#ffffff");
	const windows = new MeshBasicMaterial();

	const islands = ISLANDS.map(({ slug }) => {
		const group = new Group();
		const { x, z } = AT[slug];
		group.position.set(x, 0, z);
		scene.add(group);

		const standing: Standing = {
			trunks: [],
			palms: [],
			bushes: [],
			walls: [],
			roofs: [],
			windows: [],
		};
		solid(ground(slug), earth, group);
		settle(slug, standing, random);
		copies(trunk, wood, standing.trunks, group);
		copies(leaves, palm, standing.palms, group);
		copies(bush, painted, standing.bushes, group);
		copies(box, painted, standing.walls, group);
		copies(roof, painted, standing.roofs, group);
		copies(box, windows, standing.windows, group).castShadow = false;

		return { slug, group };
	});

	return { windows, islands };
}
