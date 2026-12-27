import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { BROKEN_PRESS, REPAIRS, type RepairId, RIGHT, repairOf } from "./repairs";

const FILES: Record<RepairId, string> = {
	longer: "buttons/longer.tsx",
	late: "buttons/late.tsx",
	"no-guess": "buttons/no-guess.tsx",
	save: "../try-it/guesses.tsx",
};

/** The `press` function of a button that runs on the page, without the indentation it has in its file. */
function pressIn(file: string) {
	const code = readFileSync(join(import.meta.dirname, file), "utf8");
	const [press] = /^\tfunction press\(\) \{\n[\s\S]*?^\t\}$/m.exec(code) ?? [];

	return press?.replaceAll(/^\t/gm, "");
}

describe("the code of the Challenge", () => {
	it("shows the broken press that runs", () => {
		expect(BROKEN_PRESS).toBe(pressIn("buttons/broken.tsx"));
	});

	it.each(REPAIRS)("shows the press that runs for “$text”", ({ id, press }) => {
		expect(press).toBe(pressIn(FILES[id]));
	});
});

describe("the repairs", () => {
	it.each(REPAIRS)("says that “$text” repairs the button only if it does", ({ id, verdict }) => {
		expect(verdict.startsWith("Repaired")).toBe(id === RIGHT);
	});

	it("finds a repair, and nothing before the visitor chooses", () => {
		expect(repairOf(RIGHT)?.id).toBe(RIGHT);
		expect(repairOf(null)).toBeUndefined();
	});
});
