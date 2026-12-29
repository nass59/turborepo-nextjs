import { type PerspectiveCamera, Plane, Raycaster, Vector3 } from "three";
import { type Pointed, pointerOn } from "../../archipelago/scene/pointer";
import type { Floating, Spot } from "../floating";
import type { Inflatable } from "./inflatables";

export type Swimmer = { inflatable: Inflatable; float: Floating };

type Options = {
	canvas: HTMLCanvasElement;
	camera: PerspectiveCamera;
	swimmers: readonly Swimmer[];
	/** Stops listening. */
	signal: AbortSignal;
	/** The hand moved over the water, or pressed it: how wide and how deep. */
	onPress: (at: Spot, radius: number, depth: number) => void;
};

/** A press that moves less than this, in pixels, is a tap. */
const TAP = 6;

const surface = new Plane(new Vector3(0, 1, 0), 0);

/** The point of the water under a pointer, or null above the horizon. */
export function waterUnder(
	canvas: HTMLCanvasElement,
	camera: PerspectiveCamera,
	pointed: Pointed,
): Spot | null {
	const ray = new Raycaster();
	ray.setFromCamera(pointerOn(canvas, pointed), camera);

	return ray.ray.intersectPlane(surface, new Vector3());
}

/** Holds and throws the floats with a mouse, a pen or a finger. Gives what is held now. */
export function listenToHands({ canvas, camera, swimmers, signal, onPress }: Options) {
	const ray = new Raycaster();
	/** Any other finger is ignored until this one lets go. */
	let held: (Pointed & { float: Floating; to: Spot; grip: Spot; pointerId: number }) | null = null;
	let last: Spot | null = null;

	const water = (event: Pointed) => waterUnder(canvas, camera, event);

	/** O(floats) shapes to try, about 100, once for each move of the pointer. */
	function under(event: Pointed) {
		ray.setFromCamera(pointerOn(canvas, event), camera);

		return swimmers
			.flatMap(({ inflatable, float }) => {
				const [hit] = ray.intersectObject(inflatable.group);

				return hit ? [{ float, distance: hit.distance }] : [];
			})
			.sort((a, b) => a.distance - b.distance)[0]?.float;
	}

	function grab(event: PointerEvent) {
		const at = water(event);

		if (held || event.button !== 0 || !at) {
			return;
		}

		const float = under(event);

		if (!float) {
			onPress(at, 1.1, 1.1);

			return;
		}

		const { clientX, clientY, pointerId } = event;
		const grip = { x: float.x - at.x, z: float.z - at.z };
		held = { float, grip, to: { x: float.x, z: float.z }, clientX, clientY, pointerId };
		canvas.setPointerCapture(pointerId);
		canvas.style.cursor = "grabbing";
	}

	function move(event: PointerEvent) {
		const at = water(event);

		if (!at) {
			return;
		}

		if (held) {
			if (event.pointerId === held.pointerId) {
				held.to = { x: at.x + held.grip.x, z: at.z + held.grip.z };
			}

			return;
		}

		if (last) {
			onPress(at, 0.6, Math.min(0.35, Math.hypot(at.x - last.x, at.z - last.z) * 0.4));
		}

		last = at;
		canvas.style.cursor = under(event) ? "grab" : "";
	}

	/** The float keeps the speed of the hand: that is the throw. A tap only gives it a push. */
	function letGo(event: PointerEvent) {
		if (event.pointerId !== held?.pointerId) {
			return;
		}

		const moved = Math.hypot(event.clientX - held.clientX, event.clientY - held.clientY);

		if (event.type === "pointerup" && moved < TAP) {
			held.float.vz -= 5;
		}

		held = null;
		canvas.style.cursor = "";
	}

	/** A finger on a float moves it; on the water, it scrolls the page. */
	function keepFinger(event: TouchEvent) {
		const finger = event.touches[0];

		if (finger && event.touches.length === 1 && under(finger)) {
			event.preventDefault();
		}
	}

	canvas.addEventListener("pointerdown", grab, { signal });
	canvas.addEventListener("pointermove", move, { signal });
	canvas.addEventListener("pointerup", letGo, { signal });
	canvas.addEventListener("pointercancel", letGo, { signal });
	canvas.addEventListener("touchstart", keepFinger, { signal, passive: false });

	return () => held;
}
