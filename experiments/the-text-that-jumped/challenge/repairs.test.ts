import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { BROKEN_CODE, REPAIRS, type RepairId, RIGHT, repairOf } from "./repairs";

const FILES: Record<RepairId, string> = {
	random: "../try-it/by-random.tsx",
	"index-and-name": "by-index-and-name.tsx",
	id: "../try-it/by-id.tsx",
};

/** What a list that runs on the page returns, without the indentation it has in its file. */
function listIn(file: string) {
	const code = readFileSync(join(import.meta.dirname, file), "utf8");

	return /^\treturn (rows\.map\([\s\S]*?\);)$/m.exec(code)?.[1];
}

describe("the code of the Challenge", () => {
	it("shows the broken list that runs", () => {
		expect(BROKEN_CODE).toBe(listIn("../try-it/by-index.tsx"));
	});

	it.each(REPAIRS)("shows the list that runs for “$text”", ({ id, code }) => {
		expect(code).toBe(listIn(FILES[id]));
	});
});

describe("the repairs", () => {
	it.each(REPAIRS)("says that “$text” repairs the list only if it does", ({ id, verdict }) => {
		expect(verdict.startsWith("Repaired")).toBe(id === RIGHT);
	});

	it("finds a repair, and nothing before the visitor chooses", () => {
		expect(repairOf(RIGHT)?.id).toBe("id");
		expect(repairOf(null)).toBeUndefined();
	});
});
