import type { Texture, Vector3 } from "three";
import { clamp, mix } from "../../archipelago/terrain";
import { type Paper, stubShape } from "./paper";
import type { Rest } from "./view";
import { CUT, WIDTH } from "./sheet";

/** The stubs torn during this visit stay on the table, up to this many. "My trips" has them all. */
const MOST = 8;
const FALLING = 0.9;
/** From one stub to the next: more than a landed stub still curls, or they would cut into each other. */
const GAP = 0.025;
/** A stub turns about its own middle, not the sheet's. */
const MIDDLE = (CUT + WIDTH / 2) / 2;

type Fallen = {
	paper: Paper;
	print: Texture;
	from: { at: Vector3; turn: number; size: number };
	seconds: number;
	/** Each one lands a little to the side of the others. */
	order: number;
};

export function createPile() {
	const stubs: Fallen[] = [];
	let count = 0;

	function place(stub: Fallen, goal: Rest["stubs"], height: number) {
		const { from, order, paper } = stub;
		const t = 1 - (1 - clamp(stub.seconds / FALLING)) ** 3;
		const aside = { x: ((order * 31) % 9) * 0.05, y: ((order * 53) % 7) * 0.05 };
		const lean = ((order * 47) % 34) * 0.02 - 0.2;
		const size = mix(from.size, goal.size, t);
		const turn = mix(from.turn, lean, t);
		const shift = MIDDLE * size * t;

		paper.group.scale.setScalar(size);
		paper.group.rotation.set(0, 0, turn);
		paper.group.position.set(
			mix(from.at.x, goal.x - aside.x, t) - Math.cos(turn) * shift,
			mix(from.at.y, goal.y - aside.y, t) - Math.sin(turn) * shift,
			mix(from.at.z, height, t) + Math.sin(t * Math.PI) * 0.9,
		);
		paper.group.renderOrder = order;

		return t;
	}

	return {
		/** Takes a stub that was just torn off, with a print of its own. */
		add(paper: Paper, print: Texture) {
			const { position, rotation, scale } = paper.group;
			paper.setFront(print);
			stubs.push({
				paper,
				print,
				from: { at: position.clone(), turn: rotation.z, size: scale.x },
				seconds: 0,
				order: count++,
			});

			if (stubs.length > MOST) {
				const oldest = stubs.shift();
				oldest?.paper.remove();
				oldest?.print.dispose();
			}
		},
		draw(seconds: number, goal: Rest["stubs"]) {
			for (const [i, stub] of stubs.entries()) {
				const isLanded = stub.seconds > FALLING;
				stub.seconds += seconds;
				const t = place(stub, goal, 0.02 + i * GAP);

				if (!isLanded) {
					const rolled = stubShape(1, 0);
					stub.paper.bend((x, y) => {
						const [dx, dy, dz] = rolled(x, y);
						const flat = 0.02 * (x - MIDDLE) ** 2 + 0.005 * y * y;

						return [mix(dx, 0, t), mix(dy, 0, t), mix(dz, flat, t)];
					});
				}
			}
		},
		dispose() {
			for (const { print } of stubs) {
				print.dispose();
			}
		},
	};
}
