import { groundHeight } from "../../terrain";
import { type Build, BOX, CREAM, DOME, POST, SUN, WOOD } from "./parts";

export const cocorane: Build = ({ kit, lights }) => {
	// The distillery: a long hall, a chimney, copper stills and barrels.
	const place = { x: 1.55, z: 1.05 };
	const hallPlace = {
		...place,
		y: groundHeight("cocorane", place.x, place.z) - 0.1,
		turn: 0.15,
	};
	const hall = kit.at(hallPlace);
	hall.add(BOX, "#c4623f", { size: [0.82, 0.42, 0.4] });
	hall.add(BOX, "#7a4327", { y: 0.42, size: [0.9, 0.05, 0.48] });
	hall.add(BOX, "#8f4f2c", { y: 0.46, size: [0.86, 0.07, 0.26] });
	hall.add(POST, "#a94c30", { x: -0.3, z: -0.08, y: 0.4, size: [0.14, 0.75, 0.14] });
	hall.add(POST, CREAM, { x: -0.3, z: -0.08, y: 1.02, size: [0.16, 0.06, 0.16] });
	hall.add(BOX, "#5a3320", { z: 0.2, y: 0.08, size: [0.16, 0.24, 0.02] });

	for (const x of [0.56, 0.78]) {
		hall.add(POST, "#d98544", { x, z: 0.12, y: 0.05, size: [0.18, 0.2, 0.18] });
		hall.add(DOME, "#e89a55", { x, z: 0.12, y: 0.25, size: [0.18, 0.2, 0.18] });
		hall.add(POST, "#d98544", { x, z: 0.12, y: 0.3, size: [0.035, 0.2, 0.035] });
	}

	for (const [i, x] of [-0.32, -0.2, -0.26].entries()) {
		hall.add(POST, WOOD, { x, z: 0.32, y: 0.07 + (i === 2 ? 0.12 : 0), size: [0.11, 0.12, 0.11] });
	}

	const shining = lights.at(hallPlace);

	for (const x of [-0.26, 0.26]) {
		shining.add(BOX, SUN, { x, y: 0.2, z: 0.2, size: [0.1, 0.1, 0.02] });
	}

	// The terraces where the cocoa dries.
	for (let i = 0; i < 3; i++) {
		const spot = { x: -1.5 + i * 0.42, z: 1.05 + i * 0.16 };
		const y = groundHeight("cocorane", spot.x, spot.z);
		const table = kit.at({ ...spot, y, turn: -0.35 });

		for (const [x, z] of [
			[-0.15, -0.24],
			[0.15, -0.24],
			[-0.15, 0.24],
			[0.15, 0.24],
		] as const) {
			table.add(POST, "#8a5d3a", { x, z, y: -0.1, size: [0.03, 0.22, 0.03] });
		}

		table.add(BOX, "#d9a566", { y: 0.12, size: [0.37, 0.04, 0.58] });
		table.add(BOX, i === 1 ? "#a8562c" : "#6b3a20", { y: 0.15, size: [0.31, 0.025, 0.52] });
	}
};
