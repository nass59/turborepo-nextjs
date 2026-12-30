import type { IslandSlug } from "@/lib/islands";
import { clamp } from "../terrain";
import { FIRST_STOP, frameOf, stopAfterSwipe, TOUR } from "../tour";

/** A finger that moves less than this is a tap. */
const TAP = 8;
/** A finger that rested this long before it left throws nothing. */
const REST_MS = 80;
const STIFFNESS = 130;
const LAST = TOUR.length - 1;

const islandAt = (stop: number) => TOUR[clamp(Math.round(stop), 0, LAST)] ?? FIRST_STOP;
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

type Finger = { id: number; x: number; from: number; last: number; time: number };

type Options = {
	element: HTMLElement;
	isActive: () => boolean;
	/** How far a finger goes from one Island to the next, in pixels. */
	stride: () => number;
	/** The finger moved the map, or let it go. */
	onMove: () => void;
	/** Where the visitor is on the tour, also between two stops. */
	onStop: (stop: number) => void;
};

/** One Island at a time, on a phone. The map follows the finger exactly, then a spring goes on with its speed. */
export function addRoaming({ element, isActive, stride, onMove, onStop }: Options) {
	let stop = TOUR.indexOf(FIRST_STOP);
	let target = stop;
	let speed = 0;
	let finger: Finger | null = null;
	let isDragging = false;
	let hasDragged = false;

	function moveTo(next: number) {
		if (next !== stop) {
			stop = next;
			onStop(stop);
		}
	}

	function down(event: PointerEvent) {
		const isControl = event.target instanceof Element && event.target.closest("input, button");
		hasDragged = false;

		if (isActive() && !isControl && event.isPrimary && event.button === 0) {
			const { pointerId: id, clientX: x, timeStamp: time } = event;
			finger = { id, x, from: stop, last: x, time };
		}
	}

	function move(event: PointerEvent) {
		if (!finger || event.pointerId !== finger.id) {
			return;
		}

		if (!isDragging) {
			if (Math.abs(event.clientX - finger.x) < TAP) {
				return;
			}

			isDragging = true;
			hasDragged = true;
			finger.x = event.clientX;
			finger.from = stop;
			element.setPointerCapture(event.pointerId);
		}

		const seconds = Math.max(event.timeStamp - finger.time, 1) / 1000;
		speed = mix(speed, (finger.last - event.clientX) / stride() / seconds, 0.6);
		finger.last = event.clientX;
		finger.time = event.timeStamp;

		// Past the last Island, the map resists.
		const wanted = finger.from + (finger.x - event.clientX) / stride();
		const inside = clamp(wanted, 0, LAST);
		moveTo(inside + (wanted - inside) * 0.25);
		onMove();
	}

	function up(event: PointerEvent) {
		if (!finger || event.pointerId !== finger.id) {
			return;
		}

		if (isDragging) {
			speed = event.timeStamp - finger.time > REST_MS ? 0 : speed;
			target = stopAfterSwipe(finger.from, stop, speed);
		}

		finger = null;
		isDragging = false;
		onMove();
	}

	/** The end of a swipe is not a press on the Island under the finger. A keyboard's click has no `detail`. */
	function skipClick(event: MouseEvent) {
		if (hasDragged && event.detail > 0) {
			event.preventDefault();
			event.stopPropagation();
			hasDragged = false;
		}
	}

	const listening = new AbortController();
	const { signal } = listening;
	element.addEventListener("pointerdown", down, { signal });
	element.addEventListener("pointermove", move, { signal });
	element.addEventListener("pointerup", up, { signal });
	element.addEventListener("pointercancel", up, { signal });
	element.addEventListener("click", skipClick, { capture: true, signal });
	// The browser would drag the link of an Island's name.
	element.addEventListener("dragstart", (event) => isActive() && event.preventDefault(), {
		signal,
	});

	return {
		island: () => islandAt(stop),
		/** The middle of the view, and half of the sea's width in it. */
		place() {
			const first = clamp(Math.floor(stop), 0, LAST - 1);
			const share = stop - first;
			const [a, b] = [frameOf(islandAt(first)), frameOf(islandAt(first + 1))];

			return {
				x: mix(a.x, b.x, share),
				z: mix(a.z, b.z, share),
				half: mix(a.half, b.half, share),
			};
		},
		goTo(slug: IslandSlug) {
			target = TOUR.indexOf(slug);
		},
		goBy(stops: 1 | -1) {
			target = clamp(target + stops, 0, LAST);
		},
		/** Arrives at once: without motion, or behind the view of an Island. */
		settle() {
			if (!isDragging) {
				speed = 0;
				moveTo(target);
			}
		},
		step(seconds: number) {
			if (isDragging) {
				return;
			}

			speed += (STIFFNESS * (target - stop) - 2 * Math.sqrt(STIFFNESS) * speed) * seconds;
			const next = stop + speed * seconds;
			const hasArrived = Math.abs(target - next) < 0.001 && Math.abs(speed) < 0.01;
			moveTo(hasArrived ? target : next);
		},
		dispose: () => listening.abort(),
	};
}
