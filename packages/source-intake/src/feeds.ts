export type Feed = {
	name: string;
	url: string;
	/** Keep only items whose title matches: for a feed that covers far more than this site does. */
	topics?: RegExp;
	/** Skip items whose title matches, even on topic. */
	skip?: RegExp;
};

// The official feeds ADR 0014 watches. Posts on X are added by hand through the "New Source" issue template.
export const feeds: Feed[] = [
	{ name: "Next.js blog", url: "https://nextjs.org/feed.xml" },
	{ name: "Turborepo blog", url: "https://turborepo.dev/feed.xml" },
	{ name: "React blog", url: "https://react.dev/rss.xml" },
	// About 3 posts a day across all of Vercel: keep the ones on topics the Experiments cover.
	{
		name: "Vercel changelog",
		url: "https://vercel.com/atom",
		topics: /\b(next\.?js|turbo(repo)?|ai sdk|ai gateway|cach(e|es|ing)|stream(s|ing)?)\b/i,
		// A post for every new model on AI Gateway: news, not an idea for an Experiment.
		skip: /\bavailable\b.*\bon AI Gateway\b/i,
	},
	// About a post a day, much of it enterprise and partner news: keep the ones for developers.
	{
		name: "Claude blog",
		url: "https://claude.com/blog/rss.xml",
		topics: /\b(claude code|api|sdk|mcp|agents?|tool use|tools|streaming|skills|developers?)\b/i,
	},
];
