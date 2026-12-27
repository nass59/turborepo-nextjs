import { useSyncExternalStore } from "react";

/**
 * What the site remembers about a visitor, with no account (ADR 0012): the highest Step reached
 * per Experiment and the bookmarked Experiments. Kept as plain data so it can move into accounts later.
 */
export type Visitor = {
	progress: Record<string, number>;
	bookmarks: string[];
};

export const KEY = "visitor:v1";
const empty: Visitor = { progress: {}, bookmarks: [] };

/** Reads stored data, falling back to nothing on a missing, broken or foreign value. */
export function parseVisitor(raw: string | null): Visitor {
	try {
		// Untrusted: anything can be in storage, so every field is checked below.
		const data = JSON.parse(raw ?? "null") as Partial<Visitor> | null;
		const progress = Object.fromEntries(
			Object.entries(data?.progress ?? {}).filter(
				(entry): entry is [string, number] => Number.isInteger(entry[1]) && entry[1] > 0,
			),
		);
		const bookmarks = Array.isArray(data?.bookmarks)
			? data.bookmarks.filter((s): s is string => typeof s === "string")
			: [];

		return { progress, bookmarks };
	} catch {
		return empty;
	}
}

/** Keeps the highest Step reached: going back to Step 1 never loses progress. A Hands-on page reaches `finishedAt` at once. */
export const reachStep = (visitor: Visitor, slug: string, n: number): Visitor =>
	n <= (visitor.progress[slug] ?? 0)
		? visitor
		: { ...visitor, progress: { ...visitor.progress, [slug]: n } };

/**
 * Finished: the visitor's progress reached `finishedAt`. Comparing with the current number of Steps would
 * make an Experiment without Steps Finished for everyone.
 */
export const isFinished = (visitor: Visitor, e: { slug: string; finishedAt: number }) =>
	(visitor.progress[e.slug] ?? 0) >= e.finishedAt;

export const toggleBookmark = (visitor: Visitor, slug: string): Visitor => ({
	...visitor,
	bookmarks: visitor.bookmarks.includes(slug)
		? visitor.bookmarks.filter((s) => s !== slug)
		: [...visitor.bookmarks, slug],
});

// Storage can throw (private windows, blocked site data); the site then works without memory.
function read() {
	try {
		return localStorage.getItem(KEY);
	} catch {
		return null;
	}
}

const listeners = new Set<() => void>();
// useSyncExternalStore needs the same object back while storage is unchanged, or it re-renders forever.
let cache: { raw: string | null; visitor: Visitor } | undefined;

function snapshot() {
	const raw = read();

	if (cache?.raw !== raw) {
		cache = { raw, visitor: parseVisitor(raw) };
	}

	return cache.visitor;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	window.addEventListener("storage", listener);

	return () => {
		listeners.delete(listener);
		window.removeEventListener("storage", listener);
	};
}

export function updateVisitor(change: (visitor: Visitor) => Visitor) {
	const before = snapshot();
	const after = change(before);

	if (after === before) {
		return;
	}

	// Storage full or blocked: the change is dropped, and the site keeps working without memory.
	try {
		localStorage.setItem(KEY, JSON.stringify(after));
	} catch {
		return;
	}

	for (const listener of listeners) {
		listener();
	}
}

/** The stored Visitor. Empty on the server and during hydration, so the markup always matches. */
export const useVisitor = () => useSyncExternalStore(subscribe, snapshot, () => empty);

/** False on the server and during hydration, true once the stored Visitor can be read. */
export const useLoaded = () =>
	useSyncExternalStore(
		() => () => {},
		() => true,
		() => false,
	);
