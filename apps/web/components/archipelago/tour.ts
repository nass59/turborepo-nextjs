import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { clamp, SHAPES } from "./terrain";
import { AT } from "./view";

// On a phone, the map shows one Island at a time, and a swipe goes to the next one.

/** Up to this width for a height of 1. `max-aspect-ratio` in archipelago.module.css has the same limit, included. */
const NARROWEST_MAP = 65 / 100;

export const isTour = (width: number, height: number) => width / height <= NARROWEST_MAP;

/** The Islands from west to east. */
export const TOUR = ISLANDS.map(({ slug }) => slug).sort((a, b) => AT[a].x - AT[b].x);

export const FIRST_STOP: IslandSlug = "maravelle";

/** How much of a depth, and of a height, the tilt of the tall camera shows. */
export const TILT = { depth: 0.82, height: 0.57 };
/** A Logo's height, for half of the screen's width. */
const LOGO = 0.35;

/** What the camera shows at a stop: the Island and the Logo above it, together in the middle. */
export function frameOf(slug: IslandSlug) {
	const { rx, rz, nameHeight } = SHAPES[slug];
	// Half of the sea's width on the screen: the Island whole, with some water around it.
	const half = Math.max(rx * 1.3, 3);
	const above = nameHeight * TILT.height + LOGO * half;
	const below = rz * TILT.depth;

	return { x: AT[slug].x, z: AT[slug].z - (above - below) / 2 / TILT.depth, half };
}

/** How far from its stop the map goes before it leaves for the next one. */
const LEAVES = 0.2;

/** Where a swipe ends: one Island further at most, also after a short, fast one. `speed` is in stops per second. */
export function stopAfterSwipe(from: number, stop: number, speed: number) {
	const start = Math.round(from);
	const thrown = stop + speed * 0.25 - start;
	const step = Math.abs(thrown) > LEAVES ? Math.sign(thrown) : 0;

	return clamp(start + step, 0, TOUR.length - 1);
}

/** An Island's Logo shows near its stop only: between two stops, it would cross the title. */
export const logoOpacity = (stop: number) =>
	clamp(1 - (Math.abs(stop - Math.round(stop)) - 0.08) / 0.2);
