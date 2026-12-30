import { groundHeight, shoreAt } from "../../terrain";
import { type Kit, makeKit, matte, solid } from "../build";
import { type Build, BALL, DOME, RED, SOUTH } from "./parts";

/** Seen from above: a shell, a head to the east and four flippers. */
function turtle(kit: Kit) {
	kit.add(DOME, "#3b7d5a", { size: [0.24, 0.17, 0.19] });
	kit.add(DOME, "#8fc46a", { y: 0.045, size: [0.14, 0.1, 0.11] });
	kit.add(BALL, "#a9c878", { x: 0.15, y: 0.03, size: [0.09, 0.07, 0.07] });

	for (const [x, z, turn] of [
		[0.07, 0.12, -0.7],
		[0.07, -0.12, 0.7],
		[-0.09, 0.09, 0.6],
		[-0.09, -0.09, -0.6],
	] as const) {
		kit.add(BALL, "#a9c878", { x, z, y: 0.015, turn, size: [0.06, 0.025, 0.14] });
	}
}

export const islaPerdida: Build = ({ kit, group, random }) => {
	// Corals that reach the surface, on the ring sea.ts draws.
	const corals = ["#ff8a73", "#f7a1c4", "#ffc93c", "#ff6f61", "#c79bf2"];

	for (let i = 0; i < 74; i++) {
		const angle = (i / 74) * Math.PI * 2 + random() * 0.05;
		const out = 2.94 + random() * 0.2;
		kit.add(BALL, corals[Math.floor(random() * corals.length)] ?? RED, {
			x: Math.cos(angle) * out,
			y: -0.01,
			z: (Math.sin(angle) * out) / 1.12,
			size: [0.12 + random() * 0.14, 0.1, 0.12 + random() * 0.12],
			turn: random() * 6,
		});
	}

	// Turtles come up the beach, with their tracks behind them.
	for (const [angle, up] of [
		[1.25, 0.88],
		[1.55, 0.8],
		[1.85, 0.9],
	] as const) {
		const shore = shoreAt("isla-perdida", angle);
		const x = shore.x * up;
		const z = shore.z * up;
		turtle(
			kit.at({
				x,
				z,
				y: groundHeight("isla-perdida", x, z) + 0.01,
				turn: angle + Math.PI / 2 + SOUTH,
			}),
		);
	}

	const swimmer = makeKit();
	turtle(swimmer.at({ x: 2.1, y: -0.03, turn: SOUTH }));
	turtle(swimmer.at({ x: -2.25, z: 0.5, y: -0.03, turn: -SOUTH }));
	const shape = swimmer.finish();

	if (!shape) {
		return;
	}

	const swimmers = solid(shape, matte("#ffffff", { vertexColors: true }), group);

	return (time) => {
		swimmers.rotation.y = time * 0.07;
	};
};
