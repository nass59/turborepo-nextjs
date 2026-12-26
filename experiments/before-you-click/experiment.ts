import type { Experiment } from "@workspace/trace";
import { code, vocabulary } from "./events.ts";

const next = "https://nextjs.org";
const api = `${next}/docs/app/api-reference`;
const link = { title: "<Link>", url: `${api}/components/link` };
const prefetch = { title: "prefetch", url: `${api}/functions/prefetch` };
const navigation = { title: "navigation", url: `${api}/functions/navigation` };

const experiment: Experiment = {
	title: "What loads before I click a link?",
	topic: "Prefetching",
	formerTitle: "Before you click",
	summary:
		"How the prefetch value of a Next.js <Link> decides which parts of the next page are already in the browser when you click, and what that costs the server.",
	intro:
		"A link can load part of the next page before you click it. Step through three links to one kind of page, and see what is already here at each click.",
	published: "2026-12-23",
	shipped: { release: "Next.js 16.5", date: "2026-12-02" },
	tags: ["nextjs"],
	level: "Intermediate",
	prerequisite: {
		text: "Know the static shell and `use cache`.",
		experiment: "the-static-shell",
	},
	sources: [
		link,
		prefetch,
		navigation,
		{ title: "Next.js 16.5", url: `${next}/blog/next-16-5` },
		{ title: "Next.js 16.4", url: `${next}/blog/next-16-4` },
	],
	vocabulary,
	code,
	analogy: {
		place: "hotel room",
		cast: ["guest", "housekeeper"],
		mapping: {
			"link comes into view": "a room put on hold for a guest who may or may not come",
			"prefetch value": "the note on the door: how much to prepare",
			shell: "the room itself, the same for every guest",
			"below prefetch()": "the welcome card and pillows set out for this guest",
			"below navigation()": "dinner, cooked and on the table",
			"Suspense fallback": "a small sign where the missing thing will go: “on its way”",
			click: "the guest walks in",
			"prefetched but never clicked": "dinner cooked for a guest who never arrives",
		},
	},
	steps: [
		{
			id: "parts",
			title: "One page, three parts",
			text: "Picture a hotel room prepared in three stages: the room, a welcome card, then dinner. This page has three parts too. The shell is the same for every trip. The route map sits below `prefetch()`, and the reviews sit below `navigation()`. Both functions came first, in Next.js 16.4.",
			notice:
				"This needs `partialPrefetching: true` in your Next.js config. Without it, a link can load more of the page before the click.",
			anchor: "shown",
			lines: [9, 21, 28],
			soFar: [],
			docs: [prefetch, navigation],
		},
		{
			id: "shell",
			title: 'The "shell" link',
			text: 'Three links lead to this kind of page, each with its own note on the door. The first note says `"shell"`. When the link comes into view, only the room itself is prepared. Where the map and the reviews will go, the shell holds a fallback, like a sign saying “on its way”.',
			notice:
				'`"shell"` is the default, and `"prefetch"` is the same as passing true. Only `"navigation"` does something new.',
			anchor: "arrived",
			lines: [9, 10, 13],
			soFar: [],
			docs: [link],
		},
		{
			id: "click",
			title: "The click",
			text: "Now you click, and the guest walks in. The shell is on screen without waiting for the server. The other two parts were never prepared, so the server starts on them now. The map and the reviews replace their signs once they are ready.",
			notice:
				"The 600 ms each part takes is a Stand-in for a slow service, chosen for the Demo and not measured.",
			anchor: "clicked",
			lines: [38, 47],
			soFar: [],
			docs: [link, prefetch],
		},
		{
			id: "prefetch",
			title: 'The "prefetch" link',
			text: 'The second note asks for more. With `"prefetch"`, the server also prepares what sits below `prefetch()`, before anyone clicks. So when the guest walks in, the welcome card is already on the bed. Dinner isn\'t: the reviews wait at `navigation()` until the click.',
			anchor: "arrived",
			lines: [21, 28],
			soFar: [],
			docs: [link, prefetch],
			predict: {
				question: 'With `prefetch="navigation"`, what is left to load after the click?',
				choices: ["Nothing", "Only the part below navigation()", "Both lower parts"],
				answer: "Nothing",
				why: "All three parts of this page can be cached, so all of them arrive before the click.",
			},
		},
		{
			id: "navigation",
			title: 'The "navigation" link',
			text: 'The third note asks for everything. With `"navigation"`, the link goes past `navigation()` too, as if the click had already happened. The guest walks in and dinner is on the table. No sign is left to replace, so the whole page is there at once.',
			notice:
				'Content that isn\'t cached always waits for the click, even with `"navigation"`. Without Partial Prefetching, `"navigation"` works like `"prefetch"`.',
			anchor: "arrived",
			lines: [28],
			soFar: [],
			docs: [link, navigation],
		},
		{
			id: "cost",
			title: "The cost",
			text: "Go back to before each click. Below the two functions, the server had rendered no part for the first link, one for the second and two for the third. It does that work even if you never click, like dinner cooked for nobody. Unlike a dinner, though, cached content can be reused until it expires.",
			anchor: "rendered",
			lines: [35, 44],
			soFar: [],
			docs: [link, navigation],
		},
	],
	takeaway: {
		useWhen: {
			text: 'One link is a likely next click, such as "Next post", so `prefetch="navigation"` is worth its server cost.',
			source: navigation,
		},
		notWhen: {
			text: "For long lists of links, keep the default. With Partial Prefetching on, it loads only the shell.",
			source: link,
		},
	},
};

export default experiment;
