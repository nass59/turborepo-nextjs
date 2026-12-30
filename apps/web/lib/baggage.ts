export type Bag = {
	slug: string;
	name: string;
	/** In centimetres. */
	size: { height: number; width: number; depth: number };
	/** The most it may weigh. */
	kg: number;
	/** Where it travels, and what to know about it. */
	note: string;
};

/** What each Passenger may bring, the smallest first. */
export const BAGS = [
	{
		slug: "cabin",
		name: "Cabin bag",
		size: { height: 40, width: 30, depth: 20 },
		kg: 8,
		note: "It goes under the seat in front of you. Our planes are too small for overhead lockers.",
	},
	{
		slug: "suitcase",
		name: "Suitcase",
		size: { height: 75, width: 50, depth: 30 },
		kg: 20,
		note: "It goes in the hold. Leave it at the counter 45 minutes before the flight.",
	},
	{
		slug: "long",
		name: "Something long",
		size: { height: 200, width: 55, depth: 15 },
		kg: 15,
		note: "A surfboard or fishing rods, in a cover. The hold takes four per flight, so come early.",
	},
] as const satisfies Bag[];

type Item = { slug: string; name: string; rule: string };

/** What needs a word of explanation. */
export const SPECIAL_ITEMS = [
	{
		slug: "rum",
		name: "Rum from Cocorane",
		rule: "Up to five litres, in the hold, in bottles that were never opened.",
	},
	{
		slug: "fish",
		name: "Fish from Brisa Cay",
		rule: "In the hold, in a cool box that closes tight. The whole plane will thank you.",
	},
	{
		slug: "diving",
		name: "Diving gear",
		rule: "Tanks fly empty, with the valve open. The rest counts as your suitcase.",
	},
	{
		slug: "wheelchair",
		name: "Wheelchairs and pushchairs",
		rule: "Always free, on top of your bags. Keep them until the door of the plane.",
	},
	{
		slug: "medicine",
		name: "Medicine",
		rule: "Keep it with you. It doesn't count in the weight of your cabin bag.",
	},
	{
		slug: "batteries",
		name: "Power banks and spare batteries",
		rule: "In the cabin only, never in the hold.",
	},
] as const satisfies Item[];

/** What no plane of ours carries. */
export const LEFT_BEHIND = [
	{ slug: "shells", name: "Shells and coral", rule: "They belong to the reef." },
	{ slug: "fireworks", name: "Fireworks and flares", rule: "Not even for a wedding." },
	{ slug: "gas", name: "Camping gas and petrol", rule: "Every island sells both." },
] as const satisfies Item[];

export type ItemSlug = (typeof SPECIAL_ITEMS | typeof LEFT_BEHIND)[number]["slug"];
