import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { addRoaming } from "@/components/archipelago/scene/roam";

const STRIDE = 300;

/** A map in a page without a browser: it only hears events. */
function start() {
	const element = Object.assign(new EventTarget(), { setPointerCapture: () => {} });
	const stops: number[] = [];
	const roaming = addRoaming({
		// Safe: the swipe only listens to the element and captures the pointer.
		element: element as unknown as HTMLElement,
		isActive: () => true,
		stride: () => STRIDE,
		onMove: () => {},
		onStop: (stop) => stops.push(stop),
	});
	let time = 0;

	const send = (type: string, values: object) => {
		const event = Object.assign(new Event(type, { cancelable: true }), values);
		Object.defineProperty(event, "timeStamp", { value: time });
		element.dispatchEvent(event);

		return event;
	};

	const point = (type: string, x: number) =>
		send(type, { pointerId: 1, isPrimary: true, button: 0, clientX: x });

	return {
		roaming,
		stops,
		click: (detail: number) => send("click", { detail }),
		/** Moves the finger by `distance`, in ten steps of 16 ms, then rests before it leaves. */
		swipe(distance: number) {
			point("pointerdown", 500);

			for (let i = 1; i <= 10; i++) {
				time += 16;
				point("pointermove", 500 + (distance * i) / 10);
			}

			time += 200;
			point("pointerup", 500 + distance);
		},
		/** Lets the spring work for two seconds. */
		wait() {
			for (let i = 0; i < 120; i++) {
				roaming.step(1 / 60);
			}
		},
	};
}

beforeEach(() => vi.stubGlobal("Element", class {}));
afterEach(() => vi.unstubAllGlobals());

describe("a swipe on the map", () => {
	it("goes to the next Island and rests exactly there", () => {
		const { roaming, stops, swipe, wait } = start();

		swipe(-150);
		wait();

		expect(roaming.island()).toBe("isla-perdida");
		expect(stops.at(-1)).toBe(3);
	});

	it("goes by one Island for an arrow key, and stops at the last one", () => {
		const { roaming } = start();

		roaming.goBy(-1);
		roaming.settle();
		const west = roaming.island();

		for (let i = 0; i < 9; i++) {
			roaming.goBy(1);
		}

		roaming.settle();

		expect(west).toBe("cocorane");
		expect(roaming.island()).toBe("soleya");
	});

	it("ignores a finger that hardly moves", () => {
		const { stops, swipe, click } = start();

		swipe(-6);

		expect(stops).toEqual([]);
		expect(click(1).defaultPrevented, "it is a tap").toBe(false);
	});

	it("resists past the last Island, and comes back", () => {
		const { roaming, stops, swipe, wait } = start();
		roaming.goTo("soleya");
		roaming.settle();

		swipe(-200);
		const furthest = Math.max(...stops);
		wait();

		expect(furthest).toBeGreaterThan(5);
		expect(furthest).toBeLessThan(5.2);
		expect(stops.at(-1)).toBe(5);
	});

	it("doesn't press what is under the finger at its end", () => {
		const { swipe, click } = start();

		swipe(-150);

		expect(click(1).defaultPrevented).toBe(true);
		expect(click(1).defaultPrevented, "the next one is a real press").toBe(false);
	});

	it("leaves the keyboard alone after a swipe that sent no click, as on a touch screen", () => {
		const { swipe, click } = start();

		swipe(-150);

		expect(click(0).defaultPrevented).toBe(false);
	});
});
