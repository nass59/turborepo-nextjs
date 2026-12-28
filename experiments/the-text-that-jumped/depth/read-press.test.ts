import { describe, expect, it } from "vite-plus/test";
import idTrace from "../fixtures/id.json" with { type: "json" };
import randomTrace from "../fixtures/random.json" with { type: "json" };
import referenceTrace from "../reference-trace.json" with { type: "json" };
import { boxEvents } from "../try-it/events";
import { noteIn } from "./read-press";

describe("noteIn", () => {
	it.each([
		["the index", referenceTrace, "With the index, “Owes me 5 €” moved from Ada to Dina."],
		["the row's id", idTrace, "With the row's id, “Owes me 5 €” stayed beside Ada."],
		["a random number", randomTrace, "With a random number, “Owes me 5 €” disappeared."],
	])("says where the note ends in the recording of %s", (_, { events }, words) => {
		expect(noteIn(boxEvents(events))).toBe(words);
	});

	it("follows the note from the name it was beside at the last press", () => {
		const trace = boxEvents([
			{ type: "pressed", t: 0, data: { key: "index" } },
			{
				type: "kept",
				t: 1,
				data: { before: { name: "Dina", note: "Hi" }, after: { name: "Emil", note: "Hi" } },
			},
		]);

		expect(noteIn(trace)).toBe("With the index, “Hi” moved from Dina to Emil.");
	});

	it("says nothing when no box had a note", () => {
		const empty = { name: "Ada", note: "" };
		const trace = boxEvents([
			{ type: "pressed", t: 0, data: { key: "id" } },
			{ type: "created", t: 1, data: { after: empty } },
			{ type: "kept", t: 1, data: { before: empty, after: empty } },
		]);

		expect(noteIn(trace)).toBeUndefined();
	});
});
