import type { PerspectiveCamera } from "three";

/** The share of the canvas's height that everything takes, and where its middle is. */
type Takes = { share: number; middle: number };

type Place = { x: number; y: number; size: number };

/** Where things lie on the table. */
export type Rest = {
	/** The whole ticket, and how much it leans. */
	ticket: Place & { turn: number };
	/** The ticket without its stub, once it has turned over. */
	torn: Place;
	/** The stubs that came off. */
	stubs: Place;
};

/** On a wide screen, the stubs fall on the right of the ticket. */
function layWide(aspect: number): { rest: Rest; takes: Takes } {
	const place = { x: 0.1, y: -0.2, size: Math.min(1.3, aspect * 0.8) };

	return {
		rest: {
			ticket: { ...place, turn: -0.06 },
			torn: place,
			stubs: { x: 4.2, y: 1.35, size: 0.8 },
		},
		takes: { share: 0.64, middle: 0.5 },
	};
}

/** On a tall one, the ticket is as wide as the screen, grows once it is shorter, and the stubs fall under it. */
function layTall(aspect: number): { rest: Rest; takes: Takes } {
	const size = aspect * 1.36;

	return {
		rest: {
			ticket: { x: 0, y: 0, size, turn: -0.06 },
			torn: { x: size * 0.8, y: size * 0.7, size: size * 1.28 },
			stubs: { x: size * 0.9, y: size * -2.1, size: size * 0.85 },
		},
		takes: { share: aspect * 1.05, middle: 0.53 },
	};
}

/** Aims the camera at the ticket, and keeps it inside `room`: the part of the canvas that nothing covers. */
export function fitCamera(
	camera: PerspectiveCamera,
	{ clientWidth: width, clientHeight: height }: HTMLCanvasElement,
	room: HTMLElement,
): { isTall: boolean; rest: Rest } {
	camera.aspect = width / height;
	const isTall = camera.aspect < 0.9;
	camera.position.set(0, isTall ? -2 : -2.6, isTall ? 15 : 10.6);
	camera.lookAt(0, isTall ? -0.2 : -0.1, 0);

	const { rest, takes } = isTall ? layTall(camera.aspect) : layWide(camera.aspect);
	camera.zoom = Math.min(1, room.offsetHeight / (height * takes.share));
	const ticketMiddle = height * (0.5 + (takes.middle - 0.5) * camera.zoom);
	const roomMiddle = room.offsetTop + room.offsetHeight / 2;
	camera.setViewOffset(width, height, 0, ticketMiddle - roomMiddle, width, height);

	if (!isTall) {
		// Never past the edge of the screen.
		rest.stubs.x = Math.min(rest.stubs.x, (camera.aspect * 2.02) / camera.zoom);
	}

	return { isTall, rest };
}
