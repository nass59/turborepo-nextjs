import type { StaticImageData } from "next/image";
import type { ChapterSlug } from "./addresses";
import type { Doc, Snippet } from "./docs";
import islandsAfter from "./pictures/islands-after.webp";
import islandsBefore from "./pictures/islands-before.webp";
import mapAfter from "./pictures/map-after.webp";
import mapBefore from "./pictures/map-before.webp";

type Moment = Snippet & {
	/** What the Passenger sees. */
	picture: StaticImageData;
	alt: string;
	text: string;
};

/** A choice we made. */
type Choice = {
	/** What we do, as a sentence that stands alone. */
	way: string;
	/** What we could have done. */
	instead: string;
	why: string;
};

export type Tool = {
	name: string;
	doc: Doc;
	/** What it does here, and why it rather than something simpler. */
	why: string;
	/** Only where a few lines say it better. */
	snippet?: Snippet;
};

/** Something we tried, and whether it was worth it. The numbers come from docs/performance.md. */
export type Lesson = {
	title: string;
	isKept: boolean;
	numbers: { label: string; value: string }[];
	text: string;
};

export type Chapter = {
	slug: ChapterSlug;
	title: string;
	/** What the airline needed. */
	need: string;
	before: Moment;
	after: Moment;
	choices: Choice[];
	tools: Tool[];
	learned: Lesson[];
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
			source: { commit: "c726ef3", path: "apps/web/app/page.tsx", lines: [7, 7] },
			code: `<Text size="title">
	Small planes between small islands
</Text>`,
		},
		after: {
			picture: islandsAfter,
			alt: "The page of Montalba: its name, a drawing of its volcano, and what to go for.",
			text: "Six pages: what the island is like, what to go for, and where its direct flights go.",
			source: {
				commit: "94f3c28",
				path: "apps/web/app/islands/[slug]/page.tsx",
				lines: [24, 59],
			},
			code: `export default async function IslandPage({ params }) {
	const island = findIsland((await params).slug);

	return <IslandHero title={island.name} />; // …
}`,
		},
		choices: [
			{
				way: "One file makes all six pages",
				instead: "a file for each island",
				why: "The six pages have the same shape, and only the words and the drawing change. A seventh island is one more entry in a list, and no new page to write.",
			},
			{
				way: "The islands are a list in the code",
				instead: "a database",
				why: "Islands don't move, so a list is enough, and the site runs with nothing to install. Flights will change while the site is running: that is when a database earns its place.",
			},
		],
		tools: [
			{
				name: "generateStaticParams",
				doc: "generateStaticParams",
				why: "Gives Next.js the six addresses, so it builds the six pages before anyone asks. Writing them at each visit would repeat the same work for the same answer.",
				snippet: {
					source: {
						commit: "94f3c28",
						path: "apps/web/app/islands/[slug]/page.tsx",
						lines: [16, 16],
					},
					code: `export const generateStaticParams = () =>
	ISLANDS.map(({ slug }) => ({ slug }));`,
				},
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
				snippet: {
					source: {
						commit: "94f3c28",
						path: "apps/web/app/islands/[slug]/page.tsx",
						lines: [27, 29],
					},
					code: `if (!island) {
	notFound();
}`,
				},
			},
		],
		learned: [
			{
				title: "Give each drawing a file of its own",
				isKept: true,
				numbers: [
					{ label: "Maravelle's page before", value: "326 kB" },
					{ label: "After", value: "99 kB" },
				],
				text: "A good choice: the page is three times lighter. At first the drawings were written into it, and each was sent twice, as HTML and again in the data React starts from. Now the browser downloads a drawing once, and keeps it for the next pages. Compressed, as it travels, the page went from 35 to 15 kB.",
			},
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
			source: { commit: "e49a9ad", path: "apps/web/app/page.tsx", lines: [17, 17] },
			code: `<IslandList islands={ISLANDS} />`,
		},
		after: {
			picture: mapAfter,
			alt: "The six islands in 3D on a blue sea, seen from above.",
			text: "The whole archipelago in 3D. Press an island to fly there, steer the plane, or change the time of day.",
			source: { commit: "94f3c28", path: "apps/web/app/page.tsx", lines: [11, 11] },
			code: `<Archipelago title="Fly between the six islands…" />`,
		},
		choices: [
			{
				way: "A flat map first, then the 3D one over it",
				instead: "an empty screen until the 3D is ready",
				why: "3D takes time to arrive, and some browsers can't draw it. The server sends a flat map that shows at once, and the 3D map takes its place when it is ready. If it never is, the flat map stays.",
			},
			{
				way: "Each island on the map is a real link",
				instead: "a shape that only a mouse can press",
				why: "It works with the keyboard, with a screen reader, in a new tab, and even without JavaScript. The 3D map only adds the flight to the island.",
			},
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
				snippet: {
					source: {
						commit: "94f3c28",
						path: "apps/web/components/archipelago/archipelago.tsx",
						lines: [181, 213],
					},
					code: `const context = canvas.getContext("webgl2");

if (!context) {
	return; // The flat map stays.
}

import("./scene/scene").then(({ createScene }) =>
	createScene({ canvas, context }),
);`,
				},
			},
			{
				name: "View transitions",
				doc: "viewTransitions",
				why: "The name on an island's card moves to the top of its page, so you see that you have arrived. It takes one component on each side, and no animation library.",
				snippet: {
					source: {
						commit: "94f3c28",
						path: "apps/web/components/island-hero.tsx",
						lines: [24, 30],
					},
					code: `// Around the title of the island's page. The card
// on the map has the same one, with the same name.
<ViewTransition name={\`island-\${island}\`} share="auto">
	<h1>…</h1>
</ViewTransition>`,
				},
			},
			{
				name: "three.js",
				doc: "three",
				why: "Draws the land, the sea and the light. We use it without a React layer on top: the scene has its own loop, and React has nothing to update inside it.",
			},
		],
		learned: [
			{
				title: "Join the parts that move together",
				isKept: true,
				numbers: [
					{ label: "Draw calls before", value: "326" },
					{ label: "After", value: "147" },
				],
				text: "A good choice: the map looks the same for less than half the work. A draw call is one order to the graphics card. Every part of a cloud, a boat or the plane used to need its own; now each of them is one shape. The code behind each image takes 1.9 ms instead of 2.4.",
			},
			{
				title: "Redraw the shadows every second image",
				isKept: false,
				numbers: [
					{ label: "Average image", value: "10% faster" },
					{ label: "Slowest image", value: "No gain" },
				],
				text: "Not worth it: the average looked better, but a map stutters because of its slowest images, and those didn't change. We went back to shadows in every image.",
			},
		],
	},
];
