import { describe, expect, it } from "vite-plus/test";
import { addAtBottom, addOnTop, FIRST_ROWS, MAX_ROWS } from "./rows";

describe("addOnTop", () => {
	it("puts the new row first, and leaves the others as they were", () => {
		const rows = addOnTop(FIRST_ROWS);

		expect(rows.map((row) => row.name)).toEqual(["Dina", "Ada", "Bruno", "Chloé"]);
		expect(rows.slice(1)).toEqual(FIRST_ROWS);
	});

	it("stops at six rows, each with its own id", () => {
		const full = addOnTop(addOnTop(addOnTop(FIRST_ROWS)));

		expect(full).toHaveLength(MAX_ROWS);
		expect(new Set(full.map((row) => row.id)).size).toBe(MAX_ROWS);
		expect(addOnTop(full)).toBe(full);
	});
});

describe("addAtBottom", () => {
	it("puts the new row last, and leaves the others as they were", () => {
		const rows = addAtBottom(FIRST_ROWS);

		expect(rows.map((row) => row.name)).toEqual(["Ada", "Bruno", "Chloé", "Dina"]);
		expect(rows.slice(0, -1)).toEqual(FIRST_ROWS);
	});

	it("stops at six rows, each with its own id", () => {
		const full = addAtBottom(addAtBottom(addAtBottom(FIRST_ROWS)));

		expect(full).toHaveLength(MAX_ROWS);
		expect(new Set(full.map((row) => row.id)).size).toBe(MAX_ROWS);
		expect(addAtBottom(full)).toBe(full);
	});
});
