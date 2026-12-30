import { groundHeight, shoreAt } from "../../terrain";
import { type Kit } from "../build";
import { CITY_HALL } from "../looks";
import {
	type Build,
	BALL,
	BOX,
	CONE,
	CREAM,
	DOME,
	INK,
	POST,
	RED,
	SUN,
	WOOD,
	boat,
	type Site,
} from "./parts";

/** Bulbs on a line that hangs between two points. */
function lightString(lights: Kit, from: number[], to: number[], colours: string[]) {
	const count = 9;

	for (let i = 0; i <= count; i++) {
		const t = i / count;
		const [x = 0, y = 0, z = 0] = from.map((start, axis) => start + ((to[axis] ?? 0) - start) * t);
		lights.add(BALL, colours[i % colours.length] ?? SUN, {
			x,
			y: y - Math.sin(t * Math.PI) * 0.1,
			z,
			size: 0.05,
		});
	}
}

/** A quay, a pier and its boats. */
function addPier(harbour: Kit) {
	harbour.add(BOX, "#e8d3b4", { z: -0.2, y: -0.15, size: [2, 0.32, 0.5] });
	harbour.add(BOX, WOOD, { z: 0.72, y: 0.1, size: [0.3, 0.05, 1.5] });
	harbour.add(BOX, WOOD, { z: 1.38, y: 0.1, size: [0.95, 0.05, 0.26] });

	for (const side of [-1, 1]) {
		for (const z of [0.2, 0.75, 1.3]) {
			harbour.add(POST, "#8a5d3a", { x: side * 0.15, z, y: -0.2, size: [0.05, 0.4, 0.05] });
		}
	}

	const paints = [RED, SUN, "#7ed8c3", "#f7a1c4"];

	for (const [i, paint] of paints.entries()) {
		const side = i % 2 ? 1 : -1;
		boat(
			harbour.at({ x: side * 0.42, z: 0.38 + Math.floor(i / 2) * 0.48, turn: side * 0.1 }),
			paint,
			i > 1,
		);
	}
}

/** The market on the quay. */
function addMarket(harbour: Kit) {
	for (const [i, paint] of [RED, SUN, "#3f9d8a", "#f7a1c4"].entries()) {
		const stall = harbour.at({ x: -0.78 + i * 0.36 + (i > 1 ? 0.48 : 0), y: 0.17, z: -0.28 });
		stall.add(BOX, WOOD, { size: [0.2, 0.09, 0.13] });
		stall.add(BOX, CREAM, { y: 0.2, size: [0.26, 0.02, 0.2] });
		stall.add(BOX, paint, { y: 0.215, size: [0.09, 0.015, 0.21] });
	}
}

/** From the quay to the end of the pier, and back. */
function addLightStrings(harbour: Kit, strings: Kit) {
	const poles = [
		[-0.95, 0.17, 0],
		[-0.2, 0.17, 0],
		[-0.17, 0.12, 0.72],
		[-0.4, 0.12, 1.45],
		[0.4, 0.12, 1.45],
		[0.17, 0.12, 0.72],
		[0.2, 0.17, 0],
		[0.95, 0.17, 0],
	];

	for (const [i, [px = 0, py = 0, pz = 0]] of poles.entries()) {
		harbour.add(POST, INK, { x: px, y: py, z: pz, size: [0.025, 0.5, 0.025] });
		const next = poles[i + 1];

		if (next) {
			const [nx = 0, ny = 0, nz = 0] = next;
			lightString(strings, [px, py + 0.5, pz], [nx, ny + 0.5, nz], [SUN, "#ff9d8a", CREAM]);
		}
	}
}

/** At the top of the town. */
function addChurch(kit: Kit) {
	const top = { x: -0.5, z: -0.35 };
	const church = kit.at({ ...top, y: groundHeight("maravelle", top.x, top.z) - 0.06 });
	church.add(BOX, CREAM, { size: [0.42, 0.42, 0.62] });
	church.add(CONE, "#d9523c", { y: 0.42, size: [0.62, 0.2, 0.86], turn: 0 });
	church.add(BOX, CREAM, { z: 0.38, size: [0.24, 0.86, 0.24] });
	church.add(BOX, "#ff9d8a", { z: 0.38, y: 0.62, size: [0.27, 0.04, 0.27] });
	church.add(DOME, "#ffc93c", { z: 0.38, y: 0.86, size: [0.27, 0.3, 0.27] });
	church.add(BOX, INK, { z: 0.5, y: 0.68, size: [0.09, 0.12, 0.02] });
}

/** Two wings, a porch with columns, and a clock tower with a flag. It faces the harbour. */
function addCityHall({ kit, lights }: Site) {
	const place = { ...CITY_HALL, y: groundHeight("maravelle", CITY_HALL.x, CITY_HALL.z) - 0.04 };
	const hall = kit.at(place);
	hall.add(BOX, "#e8d3b4", { y: -0.1, z: 0.05, size: [1.08, 0.16, 0.62] });
	hall.add(BOX, CREAM, { y: 0.06, size: [0.96, 0.36, 0.38] });
	hall.add(BOX, "#ff9d8a", { y: 0.42, size: [1.02, 0.04, 0.44] });
	hall.add(BOX, "#d9523c", { y: 0.46, size: [0.94, 0.07, 0.3] });
	hall.add(BOX, CREAM, { y: 0.4, z: 0.25, size: [0.46, 0.06, 0.18] });

	for (const x of [-0.19, -0.065, 0.065, 0.19]) {
		hall.add(POST, "#ffffff", { x, y: 0.06, z: 0.31, size: [0.045, 0.35, 0.045] });
	}

	hall.add(BOX, "#8a5d3a", { y: 0.06, z: 0.19, size: [0.1, 0.22, 0.02] });
	hall.add(BOX, CREAM, { y: 0.42, size: [0.26, 0.56, 0.26] });
	hall.add(BOX, "#ff9d8a", { y: 0.96, size: [0.31, 0.04, 0.31] });
	hall.add(CONE, "#3f9d8a", { y: 1, size: [0.36, 0.26, 0.36] });
	hall.add(POST, INK, { y: 1.2, size: [0.02, 0.34, 0.02] });
	hall.add(BOX, SUN, { x: 0.1, y: 1.41, size: [0.19, 0.11, 0.015] });

	const shining = lights.at(place);
	shining.add(BOX, "#fff3c4", { y: 0.76, z: 0.135, size: [0.14, 0.14, 0.01] });
	hall.add(BOX, INK, { y: 0.83, z: 0.145, size: [0.018, 0.055, 0.01] });
	hall.add(BOX, INK, { x: 0.02, y: 0.82, z: 0.145, size: [0.05, 0.018, 0.01] });

	for (const x of [-0.4, -0.29, 0.29, 0.4]) {
		shining.add(BOX, SUN, { x, y: 0.2, z: 0.19, size: [0.055, 0.12, 0.01] });
	}
}

/** Wide steps from the city hall down to the harbour. */
function addSteps(kit: Kit, harbour: { x: number; z: number }) {
	const from = CITY_HALL.z + 0.4;
	const count = 12;
	const deep = (harbour.z - 0.4 - from) / count;

	for (let i = 0; i < count; i++) {
		const x = CITY_HALL.x + (harbour.x - CITY_HALL.x) * (i / (count - 1));
		const z = from + (i + 0.5) * deep;
		const y = Math.max(...[-0.15, 0, 0.15].map((side) => groundHeight("maravelle", x + side, z)));
		kit.add(BOX, i % 2 ? "#f2c79b" : "#f7d6b0", {
			x,
			y: y - 0.12,
			z,
			size: [0.34, 0.16, deep * 1.1],
		});
	}
}

export const maravelle: Build = (site) => {
	const { kit, lights } = site;
	const x = 0.7;
	const place = { x, z: shoreAt("maravelle", Math.atan2(2.5, x)).z };
	const harbour = kit.at(place);
	addPier(harbour);
	addMarket(harbour);
	addLightStrings(harbour, lights.at(place));
	addSteps(kit, place);
	addCityHall(site);
	addChurch(kit);
};
