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
	Mesh,
	MeshBasicMaterial,
	type Object3D,
	PlaneGeometry,
} from "three";
import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { clamp, groundHeight, hash, isWaterfall, makeRandom, SHAPES } from "../terrain";
import { AT } from "../view";
import { type Copy, copies, makeKit, matte, solid } from "./build";
import { LANDMARKS } from "./landmarks/landmarks";
import { LOOKS, type Spot } from "./looks";

/** Everything that stands on one Island, from its middle, collected so each shape is drawn once. */
type Standing = Record<"trunks" | "palms" | "bushes" | "walls" | "roofs" | "windows", Copy[]>;

function groundColour(slug: IslandSlug, { x, z, y }: Spot, shade: number) {
	const { sand, sandTo = 0.17, low, high, special } = LOOKS[slug].ground;
	const own = special?.({ x, z, y });

	if (own) {
		// Brighter than white, so that the falling water still shines by night.
		const shine = isWaterfall(slug, x, z) ? 1.15 + shade * 0.35 : 1;

		return new Color(own).multiplyScalar(shine);
	}

	if (y < sandTo) {
		return new Color(sand).offsetHSL(0, 0, (shade - 0.5) * 0.02);
	}

	return new Color(low).lerp(new Color(high), clamp(y / 1.6)).offsetHSL(0, 0, (shade - 0.5) * 0.05);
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

/** What an Island is settled with: its look, the places left, and where the copies go. */
type Plot = {
	slug: IslandSlug;
	look: (typeof LOOKS)[IslandSlug];
	standing: Standing;
	random: () => number;
	houses: Spot[];
	isFree: (spot: Spot, room: number) => boolean;
	pick: (list: readonly string[]) => string | undefined;
	/** Tries places at random, and gives the ones on dry land. */
	scatter: (tries: number, put: (spot: Spot) => void) => void;
};

function makePlot(slug: IslandSlug, standing: Standing, random: () => number): Plot {
	const { rx, rz } = SHAPES[slug];
	const look = LOOKS[slug];
	const houses: Spot[] = [];

	return {
		slug,
		look,
		standing,
		random,
		houses,
		isFree: ({ x, z }, room) =>
			houses.every((house) => Math.hypot(house.x - x, house.z - z) >= room) &&
			(look.keepFree ?? []).every((free) => Math.hypot(free.x - x, free.z - z) >= free.radius),
		pick: (list) => list[Math.floor(random() * list.length)],
		scatter(tries, put) {
			for (let i = 0; i < tries; i++) {
				const x = (random() * 2 - 1) * rx;
				const z = (random() * 2 - 1) * rz;
				const y = groundHeight(slug, x, z);

				if (y > 0.08) {
					put({ x, z, y });
				}
			}
		},
	};
}

/** O(tries × houses), at most 900 × 200, once per visit. */
function buildTown({ look: { town }, standing, random, houses, isFree, pick, scatter }: Plot) {
	if (!town) {
		return;
	}

	scatter(town.tries, (spot) => {
		if (houses.length >= town.most || !town.here(spot) || !isFree(spot, 0.33)) {
			return;
		}

		houses.push(spot);
		const { x, z } = spot;
		const tall = town.tall ?? 0.3 + random() * 0.3;
		const turn = Math.round(random() * 3) * 0.4;
		const middle = spot.y + tall / 2 - 0.08;
		const y = spot.y + tall * 0.55 - 0.05;
		const roof = { x, y: spot.y + tall, z, size: 1, turn: turn + Math.PI / 4 };
		standing.walls.push({
			x,
			y: middle,
			z,
			size: [0.26, tall, 0.26],
			turn,
			color: pick(town.walls),
		});
		standing.roofs.push({ ...roof, color: pick(town.roofs) });
		standing.windows.push(
			{ x, y, z, size: [0.275, 0.07, 0.1], turn },
			{ x, y, z, size: [0.1, 0.07, 0.275], turn },
		);
	});
}

function plantPalms({ look: { palms }, standing, random, isFree, scatter }: Plot) {
	scatter(palms.tries, (spot) => {
		if (spot.y >= 0.4 || !isFree(spot, 0.3) || palms.here?.(spot) === false) {
			return;
		}

		const size = (palms.size ?? 0.75) + random() * 0.5;
		const lean = (palms.lean ?? 0) * (0.75 + random() * 0.5);
		const top = 0.62 * size;
		standing.trunks.push({ ...spot, size, turn: random() * 6, lean });
		standing.palms.push({
			x: spot.x - Math.sin(lean) * top,
			y: spot.y + Math.cos(lean) * top,
			z: spot.z,
			size,
			turn: random() * 6,
			lean: lean * 1.3,
		});
	});
}

function plantForest({ slug, look: { forest }, standing, random, isFree, pick, scatter }: Plot) {
	if (!forest) {
		return;
	}

	const { tries, from = 0.45, to = 2.1, size = 0.13, paints } = forest;

	scatter(tries, (spot) => {
		const inWater = [-0.2, 0, 0.2].some((side) => isWaterfall(slug, spot.x + side, spot.z));

		if (spot.y <= from || spot.y >= to || inWater || !isFree(spot, 0.3)) {
			return;
		}

		standing.bushes.push({
			...spot,
			y: spot.y + 0.05,
			size: size + random() * 0.13,
			turn: random() * 6,
			color: pick(paints),
		});
	});
}

function plantRows({ slug, look: { rows }, standing, random, isFree, pick }: Plot) {
	if (!rows) {
		return;
	}

	const { rx, rz } = SHAPES[slug];

	for (let row = -rz; row < rz; row += rows.apart) {
		for (let x = -rx; x < rx; x += rows.along) {
			const z = row + Math.sin(x * 1.4) * 0.12;
			const y = groundHeight(slug, x, z);

			if (y > rows.from && y < rows.to && isFree({ x, y, z }, 0.3)) {
				const size = 0.085 + random() * 0.03;
				standing.bushes.push({
					x,
					y: y + 0.05,
					z,
					size,
					turn: random() * 6,
					color: pick(rows.paints),
				});
			}
		}
	}
}

/** Puts houses, palms and plants on one Island. The houses come first: the rest grows around them. */
function settle(slug: IslandSlug, standing: Standing, random: () => number) {
	const plot = makePlot(slug, standing, random);
	buildTown(plot);
	plantPalms(plot);
	plantForest(plot);
	plantRows(plot);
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

	const bulbs = new MeshBasicMaterial({ vertexColors: true });
	const moving: ((time: number) => void)[] = [];

	const islands = ISLANDS.map(({ slug }, i) => {
		// One list each, so that a change on one Island moves nothing on the others.
		const random = makeRandom(7 + i);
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

		const kit = makeKit();
		const lights = makeKit();
		const move = LANDMARKS[slug]({ kit, lights, group, random });
		const objects = kit.finish();
		const lamps = lights.finish();

		if (objects) {
			solid(objects, earth, group);
		}

		if (lamps) {
			group.add(new Mesh(lamps, bulbs));
		}

		if (move) {
			moving.push(move);
		}

		return { slug, group };
	});

	return {
		windows,
		islands,
		/** The smoke rises and the turtles swim. */
		live(time: number) {
			for (const move of moving) {
				move(time);
			}
		},
	};
}
