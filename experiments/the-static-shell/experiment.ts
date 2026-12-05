import type { Experiment } from "@workspace/trace";

const experiment: Experiment = {
	title: "The static shell",
	summary:
		"With Cache Components, one request gets a prerendered shell at once and the dynamic hole streams in after.",
	published: "2026-12-05",
	tags: ["nextjs"],
	sources: [
		{
			title: "Cache Components",
			url: "https://nextjs.org/docs/app/getting-started/cache-components",
		},
		{
			title: "use cache",
			url: "https://nextjs.org/docs/app/api-reference/directives/use-cache",
		},
		{
			title: "connection",
			url: "https://nextjs.org/docs/app/api-reference/functions/connection",
		},
		{ title: "Next.js 16", url: "https://nextjs.org/blog/next-16" },
	],
	vocabulary: {
		"request-start": "Request sent",
		"shell-received": "Shell received",
		"hole-received": "Hole received",
		"response-end": "Response complete",
	},
	code: "app/page.tsx",
	steps: [
		{
			title: "One request",
			text: "The browser asks for a product page. The page mixes two kinds of content: a product name that is the same for everyone, and a stock count that must be fresh on every request.",
			anchor: "request-start",
			lines: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
			soFar: ["request-start"],
		},
		{
			title: "The shell arrives",
			text: "`Product` is marked `use cache`, so Next.js rendered it at build time. Its HTML is part of the static shell, which the server sends straight away.",
			notice: "The shell does not wait for the stock count. Nothing dynamic is on its path.",
			anchor: "shell-received",
			lines: [15, 16, 17, 18],
			soFar: ["request-start", "shell-received"],
		},
		{
			title: "A fallback holds the place",
			text: "`Stock` sits inside `Suspense`. While it renders, the shell shows its fallback, so the layout is already in place when the real content comes.",
			anchor: "shell-received",
			lines: [8, 9, 10],
			soFar: ["request-start", "shell-received"],
		},
		{
			title: "The hole streams in",
			text: "`connection()` tells Next.js that `Stock` depends on the request, so it can't be prerendered. It renders on the server for this request and streams into the same response.",
			notice: "Same response, same connection: the hole replaces the fallback when it arrives.",
			anchor: "hole-received",
			lines: [20, 21, 22, 23, 24, 25],
			soFar: ["request-start", "shell-received", "hole-received"],
		},
		{
			title: "One response, two speeds",
			text: "The response ends once the hole is filled. The visitor saw the page shell long before the slow part was ready, and none of it was a separate client-side fetch.",
			anchor: "response-end",
			lines: [],
			soFar: ["request-start", "shell-received", "hole-received", "response-end"],
		},
	],
};

export default experiment;
