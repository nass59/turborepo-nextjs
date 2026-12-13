import type * as k from "@workspace/iso-kit";
import type { StopId } from "@/lib/factory";
import { CRATE_AT } from "./geometry";

// The tour: one crate down the line and into main, the shelf; then Vercel's truck takes a copy of main to
// the site. Overnight the day clock turns to 05:00, Retest's cron fires, and Retest takes the crate round its
// belt back to CI: merged with no stamp, into main and deployed again. Report runs beside it.
// The crate stands still in main while Vercel deploys and while the night passes.
export type Place = keyof typeof CRATE_AT | "deploy" | "wake";
// hour: the day clock's time at this leg, counted on from the first morning (29 is 05:00 the next day).
export type Leg = { at: Place; dwell: number; hour: number; move?: number; retest?: true };

export const TOUR: Leg[] = [
	{ at: "intake", dwell: 1600, hour: 6 },
	{ at: "triage", dwell: 1800, hour: 6.5 },
	{ at: "confirm", dwell: 2600, hour: 6.75 },
	{ at: "draft", dwell: 2400, hour: 7 },
	{ at: "ci", dwell: 2200, hour: 7.25 },
	{ at: "merge", dwell: 2600, hour: 7.5 },
	{ at: "ship", dwell: 400, hour: 7.6 },
	{ at: "corner", dwell: 0, move: 400, hour: 7.62 },
	{ at: "turn", dwell: 0, move: 800, hour: 7.65 },
	{ at: "stock", dwell: 1800, move: 0, hour: 7.7 },
	{ at: "deploy", dwell: 2600, move: 0, hour: 7.8 },
	{ at: "wake", dwell: 3200, move: 0, hour: 29, retest: true },
	{ at: "chute", dwell: 0, move: 500, hour: 29.05, retest: true },
	{ at: "return", dwell: 2200, move: 600, hour: 29.1, retest: true },
	{ at: "bend", dwell: 0, move: 400, hour: 29.12, retest: true },
	{ at: "ci", dwell: 1800, hour: 29.25, retest: true },
	{ at: "merge", dwell: 1800, hour: 29.4, retest: true },
	{ at: "ship", dwell: 400, hour: 29.45, retest: true },
	{ at: "corner", dwell: 0, move: 400, hour: 29.47, retest: true },
	{ at: "turn", dwell: 0, move: 800, hour: 29.5, retest: true },
	{ at: "stock", dwell: 1600, move: 0, hour: 29.55, retest: true },
	{ at: "deploy", dwell: 2600, move: 0, hour: 29.6, retest: true },
];

/** The room each place on the floor belongs to; main's shelf belongs to none. */
export const STOP_OF: Record<Place, StopId | null> = {
	intake: "intake",
	triage: "triage",
	confirm: "confirm",
	draft: "draft",
	ci: "ci",
	merge: "merge",
	ship: "ship",
	corner: "ship",
	turn: "ship",
	load: "ship",
	dock: "ship",
	stock: null,
	deploy: "ship",
	wake: "retest",
	chute: "retest",
	return: "retest",
	bend: "retest",
};

/** The Station a leg shows: on Retest's lap, CI, the Gate and Ship all run for Retest. */
export function stopOf(leg: Leg): StopId | null {
	if (leg.at === "stock") {
		return null;
	}

	return leg.retest ? "retest" : STOP_OF[leg.at];
}

/** The index of the leg at a place, on the first lap or on Retest's. */
export const legAt = (at: Place, retest = false) =>
	TOUR.findIndex((leg) => leg.at === at && Boolean(leg.retest) === retest);

/** Where the crate stands at a place; while Vercel deploys and overnight it waits on main's shelf. */
export function crateAt(place: Place): k.Point3 {
	if (place === "deploy" || place === "wake") {
		return CRATE_AT.stock;
	}

	return CRATE_AT[place];
}

/**
 * Which Gates stand open at a leg. The confirm Gate opens once stamped and closes when the crate is
 * gone; the merge Gate the same on the first lap, and on Retest's lap it opens by itself.
 */
export function gatesOpen(leg: number): { confirm: boolean; merge: boolean } {
	const between = (from: number, to: number) => leg > from && leg <= to;

	return {
		confirm: between(legAt("confirm"), legAt("deploy")),
		merge:
			between(legAt("merge"), legAt("deploy")) || between(legAt("merge", true) - 1, TOUR.length),
	};
}

/** A Gate where the crate waits for the visitor's stamp: the first lap only, Retest's merges itself. */
export const waitsForStamp = (leg: Leg) =>
	!leg.retest && (leg.at === "confirm" || leg.at === "merge");
