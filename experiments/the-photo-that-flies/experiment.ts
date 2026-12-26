import type { Experiment } from "@workspace/trace";
import { code, vocabulary } from "./events.ts";

const react = "https://react.dev/reference/react";
const next = "https://nextjs.org/docs/app";
const guide = `${next}/guides/view-transitions`;
const docs = {
	morph: {
		title: "Morph a thumbnail into a hero image",
		url: `${guide}#step-1-morph-a-thumbnail-into-a-hero-image`,
	},
	sharedElement: {
		title: "Animating a shared element (React)",
		url: `${react}/ViewTransition#animating-a-shared-element`,
	},
	link: { title: "<Link>", url: `${next}/api-reference/components/link` },
	useTransition: { title: "useTransition (React)", url: `${react}/useTransition` },
	browserApi: {
		title: "View Transition API (MDN)",
		url: "https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API",
	},
	props: { title: "<ViewTransition> props (React)", url: `${react}/ViewTransition#props` },
	addTransitionType: { title: "addTransitionType (React)", url: `${react}/addTransitionType` },
	reducedMotion: { title: "Respecting reduced motion", url: `${guide}#respecting-reduced-motion` },
	history: { title: "Browser history navigation", url: `${guide}#browser-history-navigation` },
};
const viewTransitionsGuide = { title: "Designing view transitions", url: guide };
const viewTransitionReference = { title: "<ViewTransition>", url: `${react}/ViewTransition` };

const experiment: Experiment = {
	title: "How does a photo fly from one page to the next?",
	topic: "View Transitions",
	formerTitle: "The photo that flies",
	summary:
		"How React's <ViewTransition> pairs a small photo with the large one on the next page by name, so the browser animates one into the other when you follow a Next.js <Link>.",
	intro:
		"Click a small photo and it grows into the large one on the next page, because both carry the same name. Step through one real click, then the trip back.",
	published: "2026-12-23",
	shipped: { release: "React 19.3", date: "2026-09-09" },
	tags: ["react", "nextjs"],
	level: "Intermediate",
	prerequisite: { text: "Know `<Link>` navigation and what a React transition is." },
	sources: [
		viewTransitionsGuide,
		viewTransitionReference,
		{ title: "addTransitionType", url: `${react}/addTransitionType` },
	],
	vocabulary,
	code,
	analogy: {
		place: "cartoon studio",
		cast: ["lead animator", "assistant"],
		mapping: {
			"browser tab": "the animation board on the wall",
			"photo on the gallery": "the first key drawing, small",
			"photo on the photo page": "the last key drawing, large",
			"ViewTransition name": "the same label written under both drawings",
			"React and Next.js": "the lead animator, who puts up the key drawings",
			browser: "the assistant, who copies the first drawing and fills in what lies between",
			"snapshot of the old view": "the assistant's copy of the first drawing",
			"animation frames": "the in-between drawings",
			"browser Back": "the first drawing put back with no in-betweens ordered",
		},
	},
	steps: [
		{
			id: "shown",
			title: "Two drawings, one label",
			text: "The gallery shows a small photo. Another page, in its own file, shows the same photo large. Both are wrapped in `<ViewTransition>` with the same `name`: `photo-1`. Picture two drawings in a cartoon studio with one label. The label says they are the same photo, at two sizes.",
			anchor: "shown",
			lines: [9, 10],
			soFar: ["shown"],
			docs: [docs.morph, docs.sharedElement],
		},
		{
			id: "captured",
			title: "Copy the first drawing",
			text: "You click the small photo. `<Link>` changes page inside a Transition, a kind of update React can animate. Before anything changes, the browser takes a snapshot of the gallery, like an assistant copying the first drawing. The labelled photo gets a snapshot of its own, apart from the rest of the page.",
			notice:
				"You don't start the animation yourself. Following a `<Link>` is already a Transition, and that is what sets `<ViewTransition>` off.",
			anchor: "captured",
			lines: [8],
			soFar: ["shown", "captured"],
			docs: [docs.link, docs.useTransition, docs.browserApi],
		},
		{
			id: "rendered",
			title: "Pin up the last drawing",
			text: "With the snapshot safe, React swaps the gallery for the photo page. You can't see the swap yet, because the browser still shows its snapshot. React finds `photo-1` on both the old page and the new one. So it treats the two photos as one shared element.",
			notice:
				"The pair forms because the photo page was ready at once. If it had shown a loading fallback first, the photo would not fly.",
			anchor: "rendered",
			lines: [9],
			soFar: ["captured", "rendered"],
			docs: [docs.sharedElement, docs.morph],
		},
		{
			id: "started",
			title: "Fill in the in-betweens",
			text: "The browser now has a first and a last drawing, so it fills in the frames between them. The photo moves and grows from one to the other. Here the studio stops matching: an assistant draws every in-between by hand. The browser draws nothing new. It moves, stretches and fades its snapshots.",
			notice:
				"`<ViewTransition>` can also animate what appears (`enter`), leaves (`exit`) or updates in place. `addTransitionType` lets you pick a different animation for each kind of navigation.",
			anchor: "started",
			lines: [9],
			soFar: ["captured", "rendered", "started"],
			docs: [docs.props, docs.addTransitionType],
		},
		{
			id: "finished",
			title: "The photo lands",
			text: "After the last in-between, the browser throws its snapshots away and shows the real photo page. Look at the code again: it gives a name, but no position or duration. The browser measured both photos and worked out the flight from there.",
			notice:
				"Some visitors ask their device for less motion. This Demo turns the animation off for them in its CSS, and the large photo appears at once.",
			anchor: "finished",
			lines: [9, 10, 11],
			soFar: ["started", "finished"],
			docs: [docs.morph, docs.reducedMotion],
			predict: {
				question: "Press the browser's Back button. Does the photo shrink back?",
				choices: ["Yes, it shrinks back", "No, it jumps straight back"],
				answer: "No, it jumps straight back",
				why: "The browser's Back shows the gallery at once, with no view transition. A `<Link>` back to the gallery does animate.",
			},
		},
		{
			id: "back",
			title: "The way back",
			text: "You press Back and the small photo is there, with its label unchanged. A matching name isn't enough: nobody ordered in-betweens this time. React skips view transitions when you move through the browser's history. That way, your scroll position and what you typed in forms can be restored.",
			notice:
				'To fly the photo home, put a `<Link href="/">` on the photo page. It starts a new navigation instead of going back in history.',
			anchor: "back",
			lines: [8],
			soFar: ["finished", "back"],
			docs: [docs.history],
		},
	],
	takeaway: {
		useWhen: {
			text: "The same thing appears on both pages, such as a thumbnail and its full photo, so motion shows where it went.",
			source: viewTransitionsGuide,
		},
		notWhen: {
			text: "Nothing is shared between the pages. Let the new page appear at once instead of animating the whole page.",
			source: viewTransitionReference,
		},
	},
};

export default experiment;
