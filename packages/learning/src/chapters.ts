import type { StaticImageData } from "next/image";
import type { ChapterSlug } from "./addresses";
import type { Doc, Source } from "./docs";
import islandsAfter from "./pictures/islands-after.webp";
import islandsBefore from "./pictures/islands-before.webp";
import mapAfter from "./pictures/map-after.webp";
import mapBefore from "./pictures/map-before.webp";

type Moment = {
	/** What the Passenger sees. */
	picture: StaticImageData;
	alt: string;
	text: string;
	/** A few lines, shortened, and the file they come from. */
	code: string;
	source: Source;
};

type Tool = {
	name: string;
	doc: Doc;
	/** What it does here, and why it rather than something simpler. */
	why: string;
};

export type Chapter = {
	slug: ChapterSlug;
	title: string;
	/** What the airline needed. */
	need: string;
	before: Moment;
	after: Moment;
	why: string[];
	tools: Tool[];
	/** What went wrong or was dropped, with its numbers. They come from docs/performance.md. */
	learned: string[];
};

/** The Story, from the first page to the latest feature. */
export const CHAPTERS: Chapter[] = [
	{
		slug: "island-pages",
		title: "A page for each island",
		need: "Someone who dreams of hot springs shouldn't have to guess which island has them. Each island needed a page of its own, with an address to send to a friend.",
		before: {
			picture: islandsBefore,
			alt: "An almost empty page: a title and one sentence about the airline.",
			text: "One page, and one sentence on it.",
			source: { commit: "c726ef3", path: "apps/web/app/page.tsx" },
			code: `<Text size="title">
	Small planes between small islands
</Text>`,
		},
		after: {
			picture: islandsAfter,
			alt: "The page of Montalba: its name, a drawing of its volcano, and what to go for.",
			text: "Six pages: what the island is like, what to go for, and where its direct flights go.",
			source: { commit: "94f3c28", path: "apps/web/app/islands/[slug]/page.tsx" },
			code: `export const generateStaticParams = () =>
	ISLANDS.map(({ slug }) => ({ slug }));

export default async function IslandPage({ params }) {
	const island = findIsland((await params).slug);

	if (!island) {
		notFound();
	}
	// …
}`,
		},
		why: [
			"One file makes all six pages. A seventh island is one more entry in a list, and no new page to write.",
			"There is no database yet, on purpose. Islands don't move. Flights will: they change while the site is running, and that is when a database earns its place.",
		],
		tools: [
			{
				name: "generateStaticParams",
				doc: "generateStaticParams",
				why: "Gives Next.js the six addresses, so it builds the six pages before anyone asks. Writing them at each visit would repeat the same work for the same answer.",
			},
			{
				name: "Server Components",
				doc: "serverAndClient",
				why: "The page only shows things, so it stays on the server, and its own code is never sent to the browser. That is the default in Next.js: there is nothing to turn on.",
			},
			{
				name: "notFound",
				doc: "notFound",
				why: "An address with a typo shows the missing page, and tells search engines not to list it. Otherwise the code after it would have to work without an island.",
			},
		],
		learned: [
			"At first the drawings were written into the page, and each was sent twice: as HTML, and again in the data React starts from. Maravelle's page weighed 326 kB. With the drawings in files of their own it weighed 99 kB, and the browser keeps those files from page to page.",
		],
	},
	{
		slug: "map",
		title: "A map to fly over",
		need: "A list of names doesn't say that Isla Perdida is far out in the north, or that Brisa Cay is a short hop from Soleya. The airline sells the view, so the home page had to show it.",
		before: {
			picture: mapBefore,
			alt: "The islands as a list of small drawings, each with its name.",
			text: "Six drawings in a list.",
			source: { commit: "e49a9ad", path: "apps/web/app/page.tsx" },
			code: `<IslandList islands={ISLANDS} />`,
		},
		after: {
			picture: mapAfter,
			alt: "The six islands in 3D on a blue sea, seen from above.",
			text: "The whole archipelago in 3D. Press an island to fly there, steer the plane, or change the time of day.",
			source: {
				commit: "94f3c28",
				path: "apps/web/components/archipelago/archipelago.tsx",
			},
			code: `const context = canvas.getContext("webgl2");

if (!context) {
	return; // The flat map stays.
}

import("./scene/scene").then(({ createScene }) =>
	createScene({ canvas, context }),
);`,
		},
		why: [
			"3D is heavy, and some browsers can't draw it. So the server first sends a flat map, with a real link on each island.",
			"The 3D map then takes its place. If anything fails on the way, the flat map stays and every link still works.",
		],
		tools: [
			{
				name: "Client Components",
				doc: "serverAndClient",
				why: "The map answers to the pointer and the keyboard, so its code has to run in the browser. Next.js still draws it once on the server: that is where the flat map comes from.",
			},
			{
				name: "import(), for loading later",
				doc: "lazyLoading",
				why: "three.js is about 150 kB, compressed. Imported at the top of the file, everyone would download it, even with a browser that can't draw it. This way it comes after the page, and only if it is of use.",
			},
			{
				name: "View transitions",
				doc: "viewTransitions",
				why: "The name on an island's card moves to the top of its page, so you see that you have arrived. It takes one component on each side, and no animation library.",
			},
			{
				name: "three.js",
				doc: "three",
				why: "Draws the land, the sea and the light. We use it without a React layer on top: the scene has its own loop, and React has nothing to update inside it.",
			},
		],
		learned: [
			"At first every part of a cloud, a boat or the plane was drawn on its own: 326 calls to the graphics card for one image of the map. Joining the parts that always move together left 147.",
			"We also tried to redraw the shadows only every second image. It was 10% faster on average, but the slowest images were as slow as before, and those are the ones you notice. We dropped it.",
		],
	},
];
