export type Island = {
	slug: string;
	name: string;
	/** Three letters, as on a ticket. */
	code: string;
	/** One line, for a list. */
	summary: string;
	/** What it is like, for its own page. */
	description: string;
	/** What Passengers go there for. */
	highlights: string[];
	/** Where it lies, in km east and south of the airline's base. */
	place: { east: number; south: number };
};

/** Every Island of the Tamarinds, the airline's base first. */
export const ISLANDS = [
	{
		slug: "maravelle",
		name: "Maravelle",
		code: "MVL",
		summary: "The main town, painted houses and music at night.",
		description:
			"The largest island, and home to the airline. Its town climbs from the harbour in rows of painted houses.",
		highlights: ["The morning market", "The old harbour", "Music in the streets at night"],
		place: { east: 0, south: 0 },
	},
	{
		slug: "soleya",
		name: "Soleya",
		code: "SOL",
		summary: "Long, flat and ringed with white sand.",
		description:
			"No hills, no hurry. Soleya is one long strip of sand, and the water stays shallow a long way out.",
		highlights: ["White sand on both sides", "Shallow, clear water", "Cycling from end to end"],
		place: { east: 100, south: 22 },
	},
	{
		slug: "montalba",
		name: "Montalba",
		code: "MTB",
		summary: "A green volcano with waterfalls and hot springs.",
		description:
			"A sleeping volcano, green to the rim. Paths climb through the forest, past waterfalls, to a crater you can walk around.",
		highlights: [
			"The walk around the crater",
			"Waterfalls in the forest",
			"Hot springs by the sea",
		],
		place: { east: -112, south: -22 },
	},
	{
		slug: "brisa-cay",
		name: "Brisa Cay",
		code: "BRC",
		summary: "Eighty people, one lighthouse and a steady breeze.",
		description:
			"The smallest island we fly to. Eighty people live here, and everyone knows when the plane lands.",
		highlights: ["The lighthouse", "Fish straight from the boat", "Nothing else to do"],
		place: { east: 54, south: 68 },
	},
	{
		slug: "cocorane",
		name: "Cocorane",
		code: "CCR",
		summary: "Hills of cocoa and spices, and the best food.",
		description:
			"Cocoa grows on every hill, with nutmeg and vanilla in its shade. The rest of the Tamarinds comes here to eat.",
		highlights: ["Cocoa plantations", "The spice gardens", "Rum, from cane to glass"],
		place: { east: -72, south: 72 },
	},
	{
		slug: "isla-perdida",
		name: "Isla Perdida",
		code: "PRD",
		summary: "The furthest out, inside a ring of reef.",
		description:
			"The last stop before open sea. A reef circles the whole island, and at night there is no light but the stars.",
		highlights: ["Diving on the reef", "Turtles on the beach", "The darkest night sky"],
		place: { east: 42, south: -122 },
	},
] as const satisfies Island[];

export type IslandSlug = (typeof ISLANDS)[number]["slug"];

/** Each pair is flown in both directions. */
export const AIR_ROUTES: [IslandSlug, IslandSlug][] = [
	["maravelle", "soleya"],
	["maravelle", "montalba"],
	["maravelle", "brisa-cay"],
	["maravelle", "cocorane"],
	["maravelle", "isla-perdida"],
	["soleya", "brisa-cay"],
	["cocorane", "montalba"],
];

export const findIsland = (slug: string) => ISLANDS.find((island) => island.slug === slug);

/** The Islands one direct Flight away. */
export function directFrom(slug: IslandSlug) {
	const reached = AIR_ROUTES.filter((pair) => pair.includes(slug)).flat();

	return ISLANDS.filter((island) => island.slug !== slug && reached.includes(island.slug));
}

const BASE: Island["place"] = { east: 0, south: 0 };
const PLACES = new Map<IslandSlug, Island["place"]>(
	ISLANDS.map(({ slug, place }) => [slug, place]),
);

/** Where an Island lies, in km east and south of the airline's base. */
export const placeOf = (slug: IslandSlug) => PLACES.get(slug) ?? BASE;

/** How long a direct Flight takes, to the nearest 5 minutes: 360 km/h, plus 8 minutes to take off and land. */
export function flightMinutes(from: IslandSlug, to: IslandSlug) {
	const a = placeOf(from);
	const b = placeOf(to);
	const km = Math.hypot(a.east - b.east, a.south - b.south);

	return Math.round((km / 6 + 8) / 5) * 5;
}
