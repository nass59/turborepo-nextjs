import { ISLANDS, type IslandSlug } from "@/lib/islands";
import { clamp } from "./terrain";
import { AT } from "./view";

// From the map to an Island's page: the chosen Island comes forward, the others make room, and the sea takes the
// colour of the page. Plain numbers: no three.js here.

/** How long the map takes before the page opens, in milliseconds. */
export const OPENING_MS = 500;

const MAKES_ROOM = 14;
const COMES_FORWARD = 0.45;

export type Placed = { x: number; z: number; size: number };

/** Slow at both ends. */
export const openingAt = (milliseconds: number) => {
	const t = clamp(milliseconds / OPENING_MS);

	return t * t * (3 - 2 * t);
};

/** Where an Island is, and how large, when `chosen` has opened by `share`: from 0, the map, to 1, the page. */
export function placeWhileOpening(slug: IslandSlug, chosen: IslandSlug, share: number): Placed {
	const { x, z } = AT[slug];

	if (slug === chosen) {
		return { x, z, size: 1 + COMES_FORWARD * share };
	}

	const dx = x - AT[chosen].x;
	const dz = z - AT[chosen].z;
	const away = (MAKES_ROOM * share) / Math.hypot(dx, dz);

	return { x: x + dx * away, z: z + dz * away, size: 1 };
}

/** Every Island at its own place, in the order of ISLANDS. */
export const AT_REST: Placed[] = ISLANDS.map(({ slug }) => ({ ...AT[slug], size: 1 }));
