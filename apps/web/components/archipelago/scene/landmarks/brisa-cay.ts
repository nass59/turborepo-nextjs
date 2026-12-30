import { groundHeight, shoreAt } from "../../terrain";
import { type Build, BALL, BOX, CONE, CREAM, INK, POST, RED, SUN, WOOD, boat } from "./parts";

export const brisaCay: Build = ({ kit, random }) => {
	// Rocks all around, in and out of the water, but not where the boats land.
	const greys = ["#8b8f8c", "#a7a69c", "#757b7c"];

	for (let i = 0; i < 58; i++) {
		const angle = (i / 58) * Math.PI * 2;

		if (angle > 0.45 && angle < 1.75) {
			continue;
		}

		const shore = shoreAt("brisa-cay", angle);
		const out = 0.95 + random() * 0.17;
		const width = 0.12 + random() * 0.2;
		kit.add(BALL, greys[i % greys.length] ?? INK, {
			x: shore.x * out,
			y: 0.02,
			z: shore.z * out,
			turn: random() * 6,
			size: [width, width * (0.7 + random() * 0.6), width * 0.85],
		});
	}

	// Fishing boats, on the sand and in the water beside it.
	const boats = [
		{ angle: 0.62, out: 0.86, paint: RED, turn: 0.9 },
		{ angle: 0.92, out: 0.86, paint: "#3f8fc4", turn: 1.2 },
		{ angle: 1.2, out: 0.86, paint: SUN, turn: 1.5 },
		{ angle: 0.55, out: 1.38, paint: "#3f8fc4", turn: -0.4 },
		{ angle: 1.55, out: 1.5, paint: RED, turn: 0.2 },
		{ angle: 2.5, out: 1.5, paint: CREAM, turn: 2.6 },
	];

	for (const { angle, out, paint, turn } of boats) {
		const shore = shoreAt("brisa-cay", angle);
		const x = shore.x * out;
		const z = shore.z * out;
		const y = Math.max(0, groundHeight("brisa-cay", x, z));
		boat(kit.at({ x, y, z, turn, size: 1.05 }), paint, out > 1);
	}

	// Nets that dry in the wind.
	const nets = kit.at({ x: -0.75, z: 0.62, y: groundHeight("brisa-cay", -0.75, 0.62), turn: 0.4 });

	for (const x of [-0.25, 0, 0.25]) {
		nets.add(POST, WOOD, { x, size: [0.025, 0.24, 0.025] });
	}

	nets.add(BOX, "#7fb8c9", { y: 0.1, size: [0.5, 0.12, 0.012] });

	// The keeper's house and its wall.
	const keeper = kit.at({
		x: 0.55,
		z: 0.02,
		y: groundHeight("brisa-cay", 0.55, 0.02) - 0.03,
		turn: 0.2,
	});
	keeper.add(BOX, "#fffaf0", { size: [0.34, 0.22, 0.24] });
	keeper.add(CONE, RED, { y: 0.22, size: [0.5, 0.14, 0.36] });
};
