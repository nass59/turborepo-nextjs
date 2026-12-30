import type { IslandSlug } from "@/lib/islands";
import { cyclePath, isWaterfall } from "../terrain";

// What the land of each Island is made of. Its own objects, such as a harbour, are in landmarks/.

export type Spot = { x: number; z: number; y: number };

type Look = {
	ground: {
		sand: string;
		/** The sand goes up to this height. */
		sandTo?: number;
		/** The land by the beach, and at the top. */
		low: string;
		high: string;
		/** A colour for some places only. */
		special?: (spot: Spot) => string | null;
	};
	palms: { tries: number; size?: number; lean?: number; here?: (spot: Spot) => boolean };
	/** Where it builds its houses, how many times to try, and how many it keeps. */
	town?: {
		tries: number;
		most: number;
		tall?: number;
		walls: readonly string[];
		roofs: readonly string[];
		here: (spot: Spot) => boolean;
	};
	forest?: { tries: number; from?: number; to?: number; size?: number; paints: readonly string[] };
	/** Plants in rows, on the slopes between two heights. */
	rows?: { apart: number; along: number; from: number; to: number; paints: readonly string[] };
	/** Room for the objects of landmarks/. */
	keepFree?: { x: number; z: number; radius: number }[];
};

/** Maravelle's city hall, in the middle of its town. */
export const CITY_HALL = { x: 0.35, z: 0.75 };

const fromCyclePath = ({ x, z }: Spot) => Math.abs(z - cyclePath(x));

export const LOOKS: Record<IslandSlug, Look> = {
	maravelle: {
		ground: {
			sand: "#ffdcae",
			low: "#6cc069",
			high: "#3f9d5a",
		},
		palms: { tries: 46 },
		town: {
			tries: 900,
			most: 200,
			walls: ["#ff8a73", "#ff9d8a", "#f7a1c4", "#ffd166", "#7ed8c3", "#fff3dc"],
			roofs: ["#d9523c", "#c9462f", "#e76f51"],
			here: ({ z, y }) => z > -0.7 && y > 0.16,
		},
		forest: { tries: 240, paints: ["#3f9d5a", "#2f8650", "#6cc069"] },
		keepFree: [
			{ x: -0.5, z: -0.35, radius: 0.5 },
			{ x: CITY_HALL.x, z: CITY_HALL.z + 0.15, radius: 0.72 },
			{ x: 0.55, z: 1.6, radius: 0.36 },
			{ x: 0.7, z: 2.1, radius: 0.6 },
		],
	},
	soleya: {
		ground: {
			sand: "#fff3d6",
			low: "#a5cf6d",
			high: "#a5cf6d",
			special: ({ x, z }) => (Math.abs(z) > 0.42 || Math.abs(x) > 2.9 ? "#fff3d6" : null),
		},
		palms: { tries: 40, size: 0.9, here: (spot) => fromCyclePath(spot) > 0.14 },
		town: {
			tries: 160,
			most: 9,
			tall: 0.2,
			walls: ["#fffaf0", "#bdeee0", "#ffd9a0"],
			roofs: ["#d8a85c", "#c9954a"],
			here: (spot) =>
				Math.abs(spot.z) < 0.5 && Math.abs(spot.x) < 2.8 && fromCyclePath(spot) > 0.27,
		},
	},
	montalba: {
		ground: {
			sand: "#d9c091",
			low: "#2f8f55",
			high: "#17603b",
			special: (spot) => {
				if (Math.hypot(spot.x, spot.z) < 0.5) {
					return "#6b4638";
				}

				if (isWaterfall("montalba", spot.x, spot.z) && spot.y > 0.16) {
					return "#bfeefa";
				}

				return spot.y > 2.25 ? "#7d5a47" : null;
			},
		},
		palms: { tries: 34 },
		town: {
			tries: 120,
			most: 7,
			tall: 0.24,
			walls: ["#fff3dc", "#e8c79a"],
			roofs: ["#e76f51", "#d9523c"],
			here: ({ z, y }) => z > 1.2 && y > 0.14 && y < 0.7,
		},
		forest: {
			tries: 1100,
			from: 0.3,
			to: 2.2,
			size: 0.14,
			paints: ["#1f7a48", "#17603b", "#2f8f55", "#49a862"],
		},
		keepFree: [
			{ x: -1.45, z: 1.55, radius: 0.62 },
			{ x: 0.3, z: 2.1, radius: 0.5 },
		],
	},
	"brisa-cay": {
		ground: { sand: "#f7e6bd", sandTo: 0.12, low: "#86c95f", high: "#5fb257" },
		palms: {
			tries: 26,
			size: 0.8,
			lean: 0.5,
			// Not in front of the village.
			here: ({ x, z }) => z < -0.2 || x > 0.75,
		},
		town: {
			tries: 60,
			most: 6,
			tall: 0.22,
			walls: ["#fffaf0", "#f3f7f4"],
			roofs: ["#3f8fc4", "#e4513a"],
			here: ({ x, z }) => x < -0.1 && z > -0.1,
		},
		keepFree: [
			{ x: 0.25, z: -0.25, radius: 0.35 },
			{ x: 0.6, z: 0.4, radius: 0.55 },
		],
	},
	cocorane: {
		ground: {
			sand: "#f0c98d",
			low: "#8fae52",
			high: "#8fae52",
			special: ({ x, z, y }) => {
				if (y < 0.36) {
					return null;
				}

				if (y > 1.6) {
					return "#4d7d3a";
				}

				return Math.sin(x * 3 + z * 5) > 0 ? "#b0603a" : "#a35533";
			},
		},
		palms: { tries: 40 },
		town: {
			tries: 120,
			most: 9,
			tall: 0.26,
			walls: ["#fff3dc", "#ffd99a", "#f2b48a"],
			roofs: ["#7a4327", "#8f4f2c"],
			here: ({ z, y }) => z > 0.9 && y < 0.6,
		},
		forest: { tries: 260, from: 1.55, to: 3, paints: ["#3f7d3c", "#5a9a45", "#2f6a36"] },
		rows: {
			apart: 0.31,
			along: 0.2,
			from: 0.42,
			to: 1.58,
			paints: ["#4f9a3f", "#5fae48", "#3f8538"],
		},
		keepFree: [
			{ x: 1.55, z: 1.05, radius: 0.72 },
			{ x: -1.1, z: 1.25, radius: 0.75 },
		],
	},
	"isla-perdida": {
		ground: { sand: "#fff0cf", low: "#2f9c86", high: "#17706b" },
		palms: { tries: 40 },
		forest: { tries: 260, from: 0.3, paints: ["#1f8577", "#17706b", "#35a893", "#246f7d"] },
		keepFree: [{ x: 0.2, z: 1.05, radius: 0.5 }],
	},
};
