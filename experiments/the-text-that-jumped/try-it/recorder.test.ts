import { describe, expect, it } from "vite-plus/test";
import type { Box, KeyChoice } from "./events";
import { createRecorder } from "./recorder";

/** A page with one box, and a clock that moves by 1.26 ms each time a row is added. */
function setUp() {
	let clock = 1000;
	let boxes: Box[] = [{ node: 1, name: "Ada", note: "Hi" }];
	const recorder = createRecorder(() => clock);

	const addDina = () => {
		clock += 1.26;
		boxes = [{ node: boxes.length + 1, name: "Dina", note: "" }, ...boxes];
	};

	return { recorder, press: (key: KeyChoice = "id") => recorder.press(key, () => boxes, addDina) };
}

describe("createRecorder", () => {
	it("measures a press, until the page has changed", () => {
		const { recorder, press } = setUp();

		press();

		expect(recorder.trace()).toEqual([
			{ type: "pressed", t: 0, data: { key: "id" } },
			{ type: "created", t: 1.3, data: { after: { name: "Dina", note: "" } } },
			{
				type: "kept",
				t: 1.3,
				data: { before: { name: "Ada", note: "Hi" }, after: { name: "Ada", note: "Hi" } },
			},
		]);
	});

	it("keeps only the last press, and nothing after a reset", () => {
		const { recorder, press } = setUp();

		press();
		press();
		const last = recorder.trace();
		recorder.forget("id");

		expect(last?.map((event) => event.type)).toEqual(["pressed", "created", "kept", "kept"]);
		expect(recorder.trace()).toBeUndefined();
	});

	it("tells its subscribers about each change, until they leave", () => {
		const { recorder, press } = setUp();
		let calls = 0;
		const leave = recorder.subscribe(() => {
			calls++;
		});

		press();
		recorder.forget("id");
		leave();
		press();

		expect(calls).toBe(2);
	});

	it("remembers the key of a list that was put back, until the next press", () => {
		const { recorder, press } = setUp();
		const untouched = recorder.picked();

		recorder.forget("random");
		const waiting = recorder.picked();
		press("random");

		expect(untouched).toBeUndefined();
		expect(waiting).toBe("random");
		expect(recorder.picked()).toBeUndefined();
	});

	it("counts the presses with a random key, and never forgets them", () => {
		const { recorder, press } = setUp();

		press("random");
		press("index");
		press("random");
		recorder.forget("id");

		expect(recorder.randomPresses()).toBe(2);
	});
});
