import { describe, expect, it } from "vite-plus/test";
import { boxEvents, compareBoxes } from "./events";

const box = (node: string, name: string, note = "") => ({ node, name, note });

describe("compareBoxes", () => {
	it("follows a kept box to the name now beside it", () => {
		const before = [box("a", "Ada", "Owes me 5 €"), box("b", "Bruno")];
		const after = [box("a", "Dina", "Owes me 5 €"), box("b", "Ada"), box("c", "Bruno")];

		expect(compareBoxes(before, after, 2)).toEqual([
			{
				type: "kept",
				t: 2,
				data: {
					before: { name: "Ada", note: "Owes me 5 €" },
					after: { name: "Dina", note: "Owes me 5 €" },
				},
			},
			{
				type: "kept",
				t: 2,
				data: { before: { name: "Bruno", note: "" }, after: { name: "Ada", note: "" } },
			},
			{ type: "created", t: 2, data: { after: { name: "Bruno", note: "" } } },
		]);
	});

	it("tells a new box from a removed one, even beside the same name", () => {
		const events = compareBoxes([box("a", "Ada", "Owes me 5 €")], [box("b", "Ada")], 1);

		expect(events).toEqual([
			{ type: "removed", t: 1, data: { before: { name: "Ada", note: "Owes me 5 €" } } },
			{ type: "created", t: 1, data: { after: { name: "Ada", note: "" } } },
		]);
	});
});

describe("boxEvents", () => {
	const pressed = { type: "pressed", t: 0, data: { key: "index" } };
	const ada = { name: "Ada", note: "" };

	it("reads the events of a press", () => {
		const events = [
			pressed,
			{ type: "removed", t: 1, data: { before: ada } },
			{ type: "kept", t: 1, data: { before: ada, after: ada } },
			{ type: "created", t: 1, data: { after: ada } },
		];

		expect(boxEvents(events)).toEqual(events);
	});

	it.each([
		{ type: "moved", t: 1, data: { before: ada, after: ada } },
		{ type: "kept", t: 1, data: { after: ada } },
		{ type: "created", t: 1, data: { before: ada } },
		{ type: "removed", t: 1, data: { before: { name: "Ada" } } },
		{ type: "pressed", t: 1, data: { key: "name" } },
	])("throws on $type with $data", (event) => {
		expect(() => boxEvents([pressed, event])).toThrow("Not an event of this list");
	});

	it.each([
		["without a press", [{ type: "created", t: 1, data: { after: ada } }]],
		["with two presses", [pressed, pressed]],
		["with no event at all", []],
	])("throws on a Trace %s", (_, events) => {
		expect(() => boxEvents(events)).toThrow("one press");
	});
});
