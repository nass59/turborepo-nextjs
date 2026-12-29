import {
	AIR_ROUTES,
	directFrom,
	findIsland,
	flightMinutes,
	ISLANDS,
	type IslandSlug,
} from "./islands";

export type ListedIsland = (typeof ISLANDS)[number];

/** What a Passenger fills in. */
export type Request = { from: IslandSlug; to: IslandSlug; passenger: string };

/** What is kept of a ticket once its stub is torn. The rest can be printed again from it. */
export type Stub = Request & {
	/** In milliseconds, as in `Date.now()`. It also tells two stubs apart. */
	tornAt: number;
};

/** Everything printed on a ticket. */
export type Ticket = {
	from: ListedIsland;
	to: ListedIsland;
	passenger: string;
	flight: string;
	date: string;
	minutes: number;
	seat: string;
};

/** As many letters as the ticket has room for. */
export const LONGEST_NAME = 18;

const LETTERS = ["A", "C", "D", "F"] as const;

const DATE = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" });

export const printDate = (time: number) => DATE.format(time);

/** A preview: the Flight's number and the Seat follow from the Air route, until real Flights have their own. */
export function printTicket({ from, to, passenger }: Request, date: string): Ticket {
	const route = AIR_ROUTES.findIndex((pair) => pair.includes(from) && pair.includes(to));
	const arrival = ISLANDS.findIndex(({ slug }) => slug === to);

	return {
		// Safe: an IslandSlug is always the slug of a listed Island.
		from: findIsland(from)!,
		to: findIsland(to)!,
		passenger: passenger.trim() || "Anyone",
		flight: `NX${100 + route * 10 + arrival}`,
		date,
		minutes: flightMinutes(from, to),
		seat: `${1 + ((route * 3) % 9)}${LETTERS[route % LETTERS.length]}`,
	};
}

/** Keeps the arrival if a direct Flight goes there from `from`, or takes the first Island that has one. */
export function reachable(from: IslandSlug, wanted: IslandSlug): IslandSlug {
	const islands = directFrom(from);
	const island = islands.find(({ slug }) => slug === wanted) ?? islands[0];

	// An Island without any Air route has no ticket to print, and there is none.
	return island?.slug ?? wanted;
}

function isStub(value: unknown): value is Stub {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	// Safe: any object may lack these fields, and each stays `unknown` until it is checked below.
	const { from, to, passenger, tornAt } = value as Partial<Record<keyof Stub, unknown>>;
	const departure = ISLANDS.find(({ slug }) => slug === from);

	return (
		departure !== undefined &&
		directFrom(departure.slug).some(({ slug }) => slug === to) &&
		typeof passenger === "string" &&
		typeof tornAt === "number" &&
		// `Date` can't hold every number, and printing one it can't hold throws.
		!Number.isNaN(new Date(tornAt).getTime())
	);
}

/** Reads the stubs a browser kept. What can't be printed any more is left out: an old Air route, or a damaged entry. */
export function parseStubs(text: string | null): Stub[] {
	try {
		const kept: unknown = JSON.parse(text ?? "[]");

		return Array.isArray(kept) ? kept.filter(isStub) : [];
	} catch {
		// Not JSON: someone else wrote it, so there is no stub to show.
		return [];
	}
}
