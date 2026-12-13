import { describe, expect, it } from "vite-plus/test";
import { CRATE_AT, nextSlot, SHELF_SLOTS } from "./geometry";
import { crateAt, gatesOpen, legAt, stopOf, TOUR, waitsForStamp } from "./tour";

describe("the factory tour", () => {
	it("keeps the confirm Gate shut until the crate is stamped there, and shuts it once shipped", () => {
		const confirm = legAt("confirm");

		const before = gatesOpen(confirm);
		const after = gatesOpen(confirm + 1);
		const nextLap = gatesOpen(legAt("wake", true));

		expect(before.confirm).toBe(false);
		expect(after.confirm).toBe(true);
		expect(nextLap.confirm).toBe(false);
	});

	it("opens the merge Gate by itself on Retest's lap, as the crate reaches it", () => {
		const merge = legAt("merge", true);

		const reaching = gatesOpen(merge);
		const draining = gatesOpen(legAt("ci", true));

		expect(reaching.merge).toBe(true);
		expect(draining.merge).toBe(false);
	});

	it("waits for a stamp at both Gates on the first lap only", () => {
		const waiting = TOUR.filter(waitsForStamp).map((leg) => leg.at);

		expect(waiting).toEqual(["confirm", "merge"]);
	});

	it("credits Retest's lap to Retest, and main's shelf to no Station", () => {
		const ciOnRetest = TOUR[legAt("ci", true)];
		const shelf = TOUR[legAt("stock")];

		expect(ciOnRetest && stopOf(ciOnRetest)).toBe("retest");
		expect(shelf && stopOf(shelf)).toBeNull();
	});

	it("keeps the crate on main's shelf while Vercel deploys and overnight", () => {
		const deploying = crateAt("deploy");
		const overnight = crateAt("wake");

		expect(deploying).toEqual(CRATE_AT.stock);
		expect(overnight).toEqual(CRATE_AT.stock);
	});

	it("lands each merged crate in a new slot, then past the shelf once the top deck is full", () => {
		const slots = Array.from({ length: SHELF_SLOTS / 2 }, (_, n) => nextSlot(n));

		const full = nextSlot(SHELF_SLOTS / 2);

		expect(new Set(slots).size).toBe(slots.length);
		expect(full).toBeLessThan(Math.min(...slots));
	});
});
