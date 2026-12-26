import type { Experiment } from "@workspace/trace";

const docs = {
	useCache: {
		title: "use cache",
		url: "https://nextjs.org/docs/app/api-reference/directives/use-cache",
	},
	cacheTag: {
		title: "cacheTag",
		url: "https://nextjs.org/docs/app/getting-started/revalidating#cachetag",
	},
	serverActions: {
		title: "Server Functions in forms",
		url: "https://nextjs.org/docs/app/getting-started/mutating-data#forms",
	},
	revalidateTag: {
		title: "revalidateTag",
		url: "https://nextjs.org/docs/app/getting-started/revalidating#revalidatetag",
	},
	revalidationBehavior: {
		title: "Revalidation behavior",
		url: "https://nextjs.org/docs/app/api-reference/functions/revalidateTag#revalidation-behavior",
	},
	revalidateClient: {
		title: "revalidateTag and the client cache",
		url: "https://nextjs.org/docs/app/api-reference/functions/revalidateTag#client-cache-behavior",
	},
	updateTag: {
		title: "updateTag",
		url: "https://nextjs.org/docs/app/getting-started/revalidating#updatetag",
	},
	updateClient: {
		title: "updateTag and the client cache",
		url: "https://nextjs.org/docs/app/api-reference/functions/updateTag#client-cache-behavior",
	},
	differences: {
		title: "Differences from revalidateTag",
		url: "https://nextjs.org/docs/app/api-reference/functions/updateTag#differences-from-revalidatetag",
	},
	whenToUse: {
		title: "When to use updateTag",
		url: "https://nextjs.org/docs/app/api-reference/functions/updateTag#when-to-use-updatetag",
	},
};

const experiment: Experiment = {
	title: "Why do I still see the old version after saving?",
	topic: "updateTag",
	formerTitle: "Read your own writes",
	summary:
		"How updateTag in a Server Action lets a visitor see their own change at once, where revalidateTag serves the old copy first.",
	intro:
		"New in Next.js 16, `updateTag` shows visitors their own change the moment it's saved, where `revalidateTag` shows the old copy first. Step through two club sign-ups, or press Run live to sign up yourself.",
	published: "2026-12-16",
	shipped: { release: "Next.js 16", date: "2025-10-21" },
	tags: ["nextjs"],
	level: "Intermediate",
	prerequisite: { text: "Know caching with `use cache`.", experiment: "the-static-shell" },
	sources: [
		{ title: "updateTag", url: "https://nextjs.org/docs/app/api-reference/functions/updateTag" },
		{
			title: "revalidateTag",
			url: "https://nextjs.org/docs/app/api-reference/functions/revalidateTag",
		},
		{ title: "cacheTag", url: "https://nextjs.org/docs/app/api-reference/functions/cacheTag" },
		{
			title: "Upgrading to Next.js 16: updateTag",
			url: "https://nextjs.org/docs/app/guides/upgrading/version-16#updatetag",
		},
	],
	vocabulary: {
		"board-read": "Board read",
		"chess-sent": "Chess sign-up sent",
		"chess-answered": "Chess sign-up answered",
		"stale-read": "Old chess sheet read",
		refreshed: "New chess sheet read",
		"drama-sent": "Drama sign-up sent",
		"drama-answered": "Drama sign-up answered",
		"fresh-read": "Board read again",
	},
	code: "app/page.tsx",
	demo: ["app", "next.config.ts"],
	analogy: {
		place: "school noticeboard",
		cast: ["student", "school secretary"],
		mapping: {
			database: "the sign-up register on the office desk, slow to copy from",
			"use cache entry with a cacheTag":
				"a club's sheet pinned on the noticeboard, its club written on top",
			"reading the page": "the student looking at the noticeboard",
			"Server Action": "signing up at the office desk",
			"revalidateTag(tag, 'max')":
				"the secretary writing “old” on the chess sheet and leaving it up",
			"background revalidation":
				"the secretary copying a new chess sheet after someone reads the old one",
			"updateTag(tag)":
				"the secretary taking the drama sheet down and copying a new one before answering",
		},
	},
	steps: [
		{
			id: "board",
			title: "The club noticeboard",
			text: "Think of the page as a school noticeboard with two club sheets, copied from the office register. Reading the register takes 500 ms. `sheet()` starts with `use cache`, so each copy is kept and shown again without reading the register. `cacheTag` writes the club's name on its copy, so Next.js can find it later.",
			anchor: "board-read",
			lines: [6, 7, 8, 9, 10, 11],
			soFar: ["board-read"],
			docs: [docs.useCache, docs.cacheTag],
		},
		{
			id: "chess-signup",
			title: "Chess: marked old, left up",
			text: "You sign up for the chess club at the office desk. `joinChess` is a Server Action: a function that runs on the server when the form is sent. It adds your name to the register, then calls `revalidateTag` with the `max` profile. That marks the chess sheet as old, but leaves it pinned up.",
			notice:
				"The answer comes straight back: nothing is copied yet, and the page isn't drawn again.",
			anchor: "chess-answered",
			lines: [13, 14, 15, 16, 17, 28, 29, 30, 31],
			soFar: ["chess-sent", "chess-answered"],
			docs: [docs.serverActions, docs.revalidateTag, docs.revalidateClient],
		},
		{
			id: "stale",
			title: "Where's my name?",
			text: "Right after signing up, you look at the board. The chess sheet still shows the old names, without yours. Next.js served the old copy at once, and your look started a new copy in the background. This is called stale-while-revalidate: fast, but not yet yours.",
			notice:
				"A real secretary would start copying at once. Next.js copies only when someone reads the old sheet.",
			anchor: "stale-read",
			lines: [16],
			soFar: ["chess-answered", "stale-read"],
			docs: [docs.revalidationBehavior],
		},
		{
			id: "refreshed",
			title: "The new sheet goes up",
			text: "The background copy reads the register again and replaces the old sheet. You look once more, and your name is there. Anyone who looked in between saw the old sheet too, because every visitor shares the same copy.",
			notice:
				"`revalidateTag` suits changes that others may see a little late, like a blog post or a product list.",
			anchor: "refreshed",
			lines: [6, 7, 8, 9, 10, 11],
			soFar: ["stale-read", "refreshed"],
			docs: [docs.revalidationBehavior, docs.revalidateTag],
		},
		{
			id: "drama-signup",
			title: "Drama: taken down, copied now",
			text: "Now you sign up for the drama club. `joinDrama` calls `updateTag` instead. The drama sheet is taken down at once, so nobody gets the old copy. The action waits while the register is read again. Then it answers with the page drawn again, your name already on the sheet.",
			notice:
				"`updateTag` works only in a Server Action: it's made for the person who changed the data.",
			anchor: "drama-answered",
			lines: [19, 20, 21, 22, 23],
			soFar: ["drama-sent", "drama-answered"],
			docs: [docs.updateTag, docs.updateClient],
		},
		{
			id: "compare",
			title: "Fast, or yours",
			text: "Compare the two sign-ups. The chess answer came back fast, but your next look showed the old sheet. The drama answer waited for the register, and brought your name back with it. The next look at the board is fast again, for everyone.",
			notice:
				"Use `updateTag` when the person who made a change must see it at once, and `revalidateTag` when a short delay is fine.",
			anchor: "fresh-read",
			lines: [],
			soFar: ["chess-answered", "stale-read", "drama-answered", "fresh-read"],
			docs: [docs.differences, docs.whenToUse],
		},
	],
	takeaway: {
		useWhen: {
			text: "Use `updateTag` in a Server Action when the person who made a change must see it on their next look.",
			source: {
				title: "When to use updateTag",
				url: "https://nextjs.org/docs/app/api-reference/functions/updateTag#when-to-use-updatetag",
			},
		},
		notWhen: {
			text: "When a short delay is fine, or the change comes from a Route Handler, use `revalidateTag`. It serves the old copy while it fetches the new one.",
			source: {
				title: "Differences from revalidateTag",
				url: "https://nextjs.org/docs/app/api-reference/functions/updateTag#differences-from-revalidatetag",
			},
		},
	},
};

export default experiment;
