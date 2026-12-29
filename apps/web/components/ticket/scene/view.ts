import type { PerspectiveCamera } from "three";

/** What the ticket takes of the canvas's height, with its shadow, and where its middle is. */
const TAKES = { wide: { share: 0.64, middle: 0.5 }, tall: { share: 0.68, middle: 0.48 } };

/** Where the ticket lies. On a phone it stands on its end, as you would hold it. */
export type Rest = { x: number; y: number; size: number; turn: number };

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

	const { share, middle } = isTall ? TAKES.tall : TAKES.wide;
	camera.zoom = Math.min(1, room.offsetHeight / (height * share));
	const ticketMiddle = height * (0.5 + (middle - 0.5) * camera.zoom);
	const roomMiddle = room.offsetTop + room.offsetHeight / 2;
	camera.setViewOffset(width, height, 0, ticketMiddle - roomMiddle, width, height);

	const rest = isTall
		? { x: 0, y: -0.05, size: 0.9, turn: -Math.PI / 2 + 0.05 }
		: { x: 0.1, y: -0.2, size: Math.min(1.3, camera.aspect * 0.8), turn: -0.06 };

	return { isTall, rest };
}
