export type Feed = {
	name: string;
	url: string;
};

// The official feeds ADR 0014 watches. Posts on X are added by hand through the "New Source" issue template.
export const feeds: Feed[] = [
	{ name: "Next.js blog", url: "https://nextjs.org/feed.xml" },
	{ name: "Turborepo blog", url: "https://turborepo.dev/feed.xml" },
	{ name: "Vercel changelog", url: "https://vercel.com/atom" },
];
