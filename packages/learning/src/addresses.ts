/**
 * The pages each Chapter is about, by its slug. `/islands/*` is every page under `/islands`. Apart from the Chapters
 * themselves, because every page loads this file.
 */
export const ADDRESSES = {
	"island-pages": ["/islands/*"],
	map: ["/"],
} as const satisfies Record<string, string[]>;

export type ChapterSlug = keyof typeof ADDRESSES;

const isAbout = (address: string, path: string) =>
	address.endsWith("/*") ? path.startsWith(address.slice(0, -1)) : address === path;

export const hasChapter = (slug: ChapterSlug, path: string) =>
	ADDRESSES[slug].some((address) => isAbout(address, path));

/** Is there a Chapter about the page at this path? */
export const isInStory = (path: string) =>
	Object.values(ADDRESSES)
		.flat()
		.some((address) => isAbout(address, path));
