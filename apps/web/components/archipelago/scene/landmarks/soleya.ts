import { cyclePath, groundHeight, shoreAt } from "../../terrain";
import { type Build, BOX, CONE, CREAM, DOME, POST, RED, SUN, WOOD, boat } from "./parts";

export const soleya: Build = ({ kit, random }) => {
	const paints = [RED, SUN, "#ff9d8a", "#3fbfae", "#f7a1c4"];

	// Parasols on both sides, each with its towel.
	for (let i = 0; i < 26; i++) {
		const isSouth = i % 3 !== 0;
		const x = -2.9 + (i / 25) * 5.9 + random() * 0.1;
		const z = isSouth ? 0.74 + random() * 0.16 : -0.74 - random() * 0.1;
		const y = groundHeight("soleya", x, z);

		if (y < 0.05) {
			continue;
		}

		const paint = paints[i % paints.length] ?? RED;
		const spot = kit.at({ x, y, z, turn: random() });
		spot.add(POST, CREAM, { size: [0.022, 0.32, 0.022] });
		spot.add(CONE, paint, { y: 0.27, size: [0.36, 0.13, 0.36] });
		spot.add(CONE, CREAM, { y: 0.345, size: [0.17, 0.062, 0.17] });
		spot.add(BOX, paint, { x: 0.2, z: 0.06, size: [0.12, 0.02, 0.24] });
	}

	// The cycle path, from end to end.
	for (let x = -3; x <= 3; x += 0.2) {
		const from = cyclePath(x);
		const to = cyclePath(x + 0.2);
		const y = groundHeight("soleya", x, from);
		const next = groundHeight("soleya", x + 0.2, to);
		kit.add(BOX, "#ffd98f", {
			x: x + 0.1,
			y: Math.max(y, next) - 0.025,
			z: (from + to) / 2,
			turn: -Math.atan2(to - from, 0.2),
			size: [0.23, 0.05, 0.12],
		});
	}

	// The sandbank, a short walk through the shallow water.
	const bank = kit.at({ x: 1.6, z: 1.95, y: -0.05, turn: 0.12 });
	bank.add(DOME, "#fff3d6", { size: [2.1, 0.2, 0.5] });
	bank.add(DOME, "#fff3d6", { x: -0.95, z: -0.1, size: [0.9, 0.16, 0.34] });
	bank.add(POST, CREAM, { x: 0.2, y: 0.08, size: [0.025, 0.36, 0.025] });
	bank.add(CONE, SUN, { x: 0.2, y: 0.38, size: [0.42, 0.14, 0.42] });

	// A jetty and its boats.
	const jetty = kit.at({ x: -1.2, z: shoreAt("soleya", Math.atan2(1.1, -1.2)).z });
	jetty.add(BOX, WOOD, { z: 0.35, y: 0.08, size: [0.18, 0.04, 0.95] });
	boat(jetty.at({ x: 0.32, z: 0.6, turn: 0.3 }), "#3fbfae");
	boat(jetty.at({ x: -0.34, z: 0.42, turn: -0.2 }), CREAM);
};
