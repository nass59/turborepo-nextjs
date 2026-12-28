import { describe, expect, it } from "vite-plus/test";
import { addOnTop, FIRST_ROWS, MAX_ROWS } from "./rows";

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
