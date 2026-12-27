export const siteConfig = {
	name: "Turborepo Next.js",
	description: "Experiments that show Next.js, Turborepo, React and AI at work, step by step.",
	tagline: "Next.js, Turborepo, React and AI at work",
	url: "https://turborepo-nextjs.vercel.app",
	ogImage: "https://turborepo-nextjs.vercel.app/og.jpg",
	author: "@nass190",
	links: {
		twitter: "https://twitter.com/nass190",
		github: "https://github.com/nass59/turborepo-nextjs",
		discussions: "https://github.com/nass59/turborepo-nextjs/discussions",
		api_github: "https://api.github.com/repos/nass59/turborepo-nextjs",
		terms: "/terms",
		privacy: "/privacy",
	},
};

/** The GitHub Discussions about an Experiment, found by its title. */
export const discussUrl = (title: string) =>
	`${siteConfig.links.discussions}?discussions_q=${encodeURIComponent(`"${title}"`)}`;
