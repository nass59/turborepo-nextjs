import type { Experiment } from "@workspace/trace";

const docs = {
	staticShell: { title: "Static shell", url: "https://nextjs.org/docs/app/glossary#static-shell" },
	ppr: {
		title: "Partial Prerendering",
		url: "https://nextjs.org/docs/app/glossary#partial-prerendering-ppr",
	},
	prerendering: { title: "Prerendering", url: "https://nextjs.org/docs/app/glossary#prerendering" },
	requestTimeApis: {
		title: "Request-time APIs",
		url: "https://nextjs.org/docs/app/glossary#request-time-apis",
	},
	useCache: {
		title: "Caching a component with use cache",
		url: "https://nextjs.org/docs/app/api-reference/directives/use-cache#caching-a-components-output-with-use-cache",
	},
	suspense: { title: "<Suspense> (React)", url: "https://react.dev/reference/react/Suspense" },
	fallback: {
		title: "Choosing a fallback",
		url: "https://nextjs.org/docs/app/guides/streaming#choosing-a-fallback",
	},
	connection: {
		title: "connection()",
		url: "https://nextjs.org/docs/app/api-reference/functions/connection",
	},
	htmlStream: {
		title: "How the HTML stream works",
		url: "https://nextjs.org/docs/app/guides/streaming#the-html-stream",
	},
	webVitals: {
		title: "Streaming and Web Vitals",
		url: "https://nextjs.org/docs/app/guides/streaming#ttfb-and-fcp",
	},
};

const experiment: Experiment = {
	title: "The static shell",
	summary:
		"How Next.js sends the unchanging part of a page instantly and streams the fresh part into the same response.",
	published: "2026-12-05",
	tags: ["nextjs"],
	sources: [
		{
			title: "Caching (Cache Components)",
			url: "https://nextjs.org/docs/app/getting-started/caching",
		},
		{ title: "Streaming", url: "https://nextjs.org/docs/app/guides/streaming" },
		{ title: "use cache", url: "https://nextjs.org/docs/app/api-reference/directives/use-cache" },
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
			title: "What's a static shell?",
			text: "Most pages mix two kinds of content: parts that are the same for every visitor, like a product name, and parts that must be fresh on every request, like a stock count. If the server builds the whole page on each request, every visitor waits for the slowest part. Next.js splits the page instead. The unchanging parts are rendered once, when the site is built, into ready-made HTML called the static shell. The fresh parts leave a hole in that shell, and the server fills it in on each request.",
			notice:
				"Every number and every piece of text on this page comes from a real request to the Demo below, recorded with `next start`.",
			anchor: "request-start",
			lines: [],
			soFar: [],
			docs: [docs.staticShell, docs.ppr],
		},
		{
			title: "One request",
			text: "The browser asks for the page. The page is made of two components: `Product` shows the product name and price, which are the same for everyone, and `Stock` shows how many are left, which must be fresh on every request.",
			anchor: "request-start",
			lines: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
			soFar: ["request-start"],
			docs: [docs.prerendering],
		},
		{
			title: "The shell arrives",
			text: "`Product` starts with `use cache`. That tells Next.js its output can be reused, so it was rendered once during `next build` and saved as HTML. When the request comes in, the server sends that HTML right away without running `Product` again. The browser can already show the product name and price.",
			notice: "The shell never waits for the stock count: nothing in it depends on the request.",
			anchor: "shell-received",
			lines: [15, 16, 17, 18],
			soFar: ["request-start", "shell-received"],
			docs: [docs.useCache, docs.staticShell],
		},
		{
			title: "A fallback holds the place",
			text: "`Stock` is wrapped in `<Suspense>`, React's way of marking a part of the page that may not be ready yet. Its `fallback`, here the text “Checking stock…”, is part of the shell. The visitor sees the whole layout at once, with a placeholder where the stock count will go.",
			anchor: "shell-received",
			lines: [8, 9, 10],
			soFar: ["request-start", "shell-received"],
			docs: [docs.suspense, docs.fallback],
		},
		{
			title: "The hole streams in",
			text: "`connection()` tells Next.js that `Stock` needs the real request, so it can't be rendered ahead of time. It runs on the server for this request only. Here it waits 600 ms to stand in for a slow database. When it finishes, its HTML is sent down the same response and replaces the fallback.",
			notice:
				"The browser makes no extra request: the stock count arrives on the same connection as the shell.",
			anchor: "hole-received",
			lines: [20, 21, 22, 23, 24, 25],
			soFar: ["request-start", "shell-received", "hole-received"],
			docs: [docs.connection, docs.requestTimeApis, docs.htmlStream],
		},
		{
			title: "One response, two speeds",
			text: "The response ends just after the hole is filled. Compare the two timings: the visitor saw the product almost immediately and the stock count once it was ready. Without the static shell, they would see a blank page until the slowest part finished.",
			anchor: "response-end",
			lines: [],
			soFar: ["request-start", "shell-received", "hole-received", "response-end"],
			docs: [docs.webVitals, docs.ppr],
		},
	],
};

export default experiment;
