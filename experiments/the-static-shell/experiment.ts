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
	title: "Why does part of the page appear first?",
	topic: "Partial Prerendering",
	formerTitle: "The static shell",
	summary:
		"How Next.js sends the unchanging part of a page instantly and streams the fresh part into the same response.",
	intro:
		"Next.js sends the parts of a page that never change right away, and streams the fresh parts in when they're ready. Step through one real request, or press Run live to send your own.",
	published: "2026-12-05",
	shipped: { release: "Next.js 16", date: "2025-10-21" },
	tags: ["nextjs"],
	level: "Intermediate",
	prerequisite: { text: "Know Suspense, and static versus dynamic rendering." },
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
	demo: ["app", "next.config.ts"],
	analogy: {
		place: "computer store",
		cast: ["visitor", "clerk"],
		mapping: {
			"static shell": "the keyboard on show, with its price, ready before anyone asks",
			"Suspense fallback": "the clerk saying “one moment, checking stock”",
			"dynamic hole": "the clerk counting stock in the stockroom for this visitor",
			"same response": "the clerk coming back to the same counter, not a second queue",
		},
	},
	steps: [
		{
			id: "request",
			title: "One request",
			text: "The browser asks for the page, like a visitor asking at a shop counter. The page has two components. `Product` shows the product name and price, the same for everyone, like the keyboard on show. `Stock` shows how many are left, which a clerk must count fresh on every request.",
			anchor: "request-start",
			lines: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
			soFar: ["request-start"],
			docs: [docs.staticShell, docs.ppr, docs.prerendering],
		},
		{
			id: "shell",
			title: "The shell arrives",
			text: "`Product` starts with `use cache`. That tells Next.js its output can be reused, so it was rendered once during `next build` and saved as HTML. When the request comes in, the server sends that HTML right away without running `Product` again. The browser can already show the product name and price.",
			notice: "The shell never waits for the stock count: nothing in it depends on the request.",
			anchor: "shell-received",
			lines: [15, 16, 17, 18],
			soFar: ["request-start", "shell-received"],
			docs: [docs.useCache, docs.staticShell],
		},
		{
			id: "fallback",
			title: "A fallback holds the place",
			text: "`Stock` is wrapped in `<Suspense>`, React's way of marking a part of the page that may not be ready yet. Its `fallback`, here the text “Checking stock…”, is part of the shell. The visitor sees the whole layout at once, with a placeholder where the stock count will go.",
			notice:
				"Like a clerk saying “one moment”, the fallback answers at once, before the real count is ready.",
			anchor: "shell-received",
			lines: [8, 9, 10],
			soFar: ["request-start", "shell-received"],
			docs: [docs.suspense, docs.fallback],
		},
		{
			id: "hole",
			title: "The hole streams in",
			text: "`connection()` tells Next.js that `Stock` needs the real request, so it can't be rendered ahead of time. It runs on the server for this request only. Here it waits 600 ms to stand in for a slow database. When it finishes, its HTML is sent down the same response and replaces the fallback.",
			notice:
				"The browser makes no extra request: the stock count arrives on the same connection as the shell.",
			anchor: "hole-received",
			lines: [21, 22, 23, 24, 25, 26],
			soFar: ["request-start", "shell-received", "hole-received"],
			docs: [docs.connection, docs.requestTimeApis, docs.htmlStream],
		},
		{
			id: "response",
			title: "One response, two speeds",
			text: "The response ends right after the hole is filled. Compare the two timings: the visitor saw the product almost immediately and the stock count once it was ready. Without the static shell, they would see a blank page until the slowest part finished.",
			notice:
				"Unlike the one keyboard on show, the shell is a copy: every visitor gets the same HTML at once, without queueing.",
			anchor: "response-end",
			lines: [],
			soFar: ["request-start", "shell-received", "hole-received", "response-end"],
			docs: [docs.webVitals, docs.ppr],
		},
	],
	takeaway: {
		useWhen: {
			text: "Use it when most of a page is the same for everyone and a small part needs fresh or per-visitor data.",
			source: {
				title: "Caching (Cache Components)",
				url: "https://nextjs.org/docs/app/getting-started/caching",
			},
		},
		notWhen: {
			text: "When there's nothing meaningful to show until the data arrives, use `loading.js` for one page-level fallback instead.",
			source: {
				title: "Page-level streaming with loading.js",
				url: "https://nextjs.org/docs/app/guides/streaming",
			},
		},
	},
};

export default experiment;
