/**
 * Every link of the Chapters to someone else's docs. They move: `pnpm --filter @workspace/learning check-links` finds
 * the ones that no longer answer. Prefer a main page to a `#section`, and a text that makes sense without its link.
 */
export const DOCS = {
	generateStaticParams:
		"https://nextjs.org/docs/app/api-reference/functions/generate-static-params",
	notFound: "https://nextjs.org/docs/app/api-reference/functions/not-found",
	serverAndClient: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
	lazyLoading: "https://nextjs.org/docs/app/guides/lazy-loading",
	viewTransitions: "https://nextjs.org/docs/app/guides/view-transitions",
	three: "https://threejs.org/docs/",
} as const;

export type Doc = keyof typeof DOCS;

export type Source = {
	/** The commit the lines come from, so that the link keeps showing them. */
	commit: string;
	/** From the root of the repo. */
	path: string;
	/** The first and the last line. */
	lines: [number, number];
};

/** A few lines of code, shortened, and where they come from. */
export type Snippet = { code: string; source: Source };

export function sourceUrl({ commit, path, lines: [first, last] }: Source) {
	const file = path.split("/").map(encodeURIComponent).join("/");

	return `https://github.com/nass59/turborepo-nextjs/blob/${commit}/${file}#L${first}-L${last}`;
}
