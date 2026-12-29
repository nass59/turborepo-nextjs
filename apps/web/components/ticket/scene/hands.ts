import { type PerspectiveCamera, Raycaster, Vector2 } from "three";
import { clamp } from "../../archipelago/terrain";
import type { Paper } from "./paper";

type Point = { clientX: number; clientY: number };

type Options = {
	canvas: HTMLCanvasElement;
	camera: PerspectiveCamera;
	/** Stops listening. */
	signal: AbortSignal;
	/** What can be pulled now, and what can be turned over, if anything. */
	pullable: () => Paper | null;
	turnable: () => Paper | null;
	/** How far the hand has pulled, from 0 to 1. */
	onPull: (share: number) => void;
	onLetGo: () => void;
	onTurn: () => void;
	/** Where the pointer is when it pulls nothing: from -1 to 1, up and to the right. */
	onLook: (at: Vector2) => void;
};

/** Pulls and turns the paper with a mouse, a pen or a finger. */
export function listenToHands(options: Options) {
	const { canvas, camera, signal, pullable, turnable, onPull, onLetGo, onTurn, onLook } = options;
	const ray = new Raycaster();
	/** Where the hand that holds the stub took it. Any other finger is ignored until it lets go. */
	let held: (Point & { pointerId: number }) | null = null;
	/** A pull ends with a click too, which must not turn the paper over. */
	let wasPull = false;

	function locate({ clientX, clientY }: Point) {
		const { left, top, width, height } = canvas.getBoundingClientRect();

		return new Vector2(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
	}

	function isOver(point: Point, paper: Paper | null) {
		ray.setFromCamera(locate(point), camera);

		return paper !== null && ray.intersectObject(paper.group).length > 0;
	}

	function grab(event: PointerEvent) {
		if (held) {
			return;
		}

		wasPull = event.button === 0 && isOver(event, pullable());

		if (wasPull) {
			held = event;
			canvas.setPointerCapture(event.pointerId);
			onPull(0);
		}
	}

	function move(event: PointerEvent) {
		if (held) {
			if (event.pointerId === held.pointerId) {
				const distance = Math.hypot(event.clientX - held.clientX, event.clientY - held.clientY);
				onPull(clamp(distance / Math.min(300, canvas.clientWidth / 2)));
			}

			return;
		}

		onLook(locate(event));

		if (isOver(event, pullable())) {
			canvas.style.cursor = "grab";
		} else {
			canvas.style.cursor = isOver(event, turnable()) ? "pointer" : "";
		}
	}

	function letGo(event: PointerEvent) {
		if (event.pointerId === held?.pointerId) {
			held = null;
			onLetGo();
		}
	}

	function click(event: MouseEvent) {
		if (!wasPull && isOver(event, turnable())) {
			onTurn();
		}
	}

	/** A finger on the stub pulls it; anywhere else, it scrolls the page. */
	function keepFinger(event: TouchEvent) {
		const finger = event.touches[0];

		if (finger && event.touches.length === 1 && isOver(finger, pullable())) {
			event.preventDefault();
		}
	}

	canvas.addEventListener("pointerdown", grab, { signal });
	canvas.addEventListener("pointermove", move, { signal });
	canvas.addEventListener("pointerup", letGo, { signal });
	canvas.addEventListener("pointercancel", letGo, { signal });
	canvas.addEventListener("click", click, { signal });
	canvas.addEventListener("touchstart", keepFinger, { signal, passive: false });
}
