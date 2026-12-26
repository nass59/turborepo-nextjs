import type { Experiment } from "@workspace/trace";

const react = "https://react.dev/reference/react";
const next = "https://nextjs.org/docs/app";
const preserving = `${next}/guides/preserving-ui-state`;
const docs = {
	useEffect: { title: "useEffect (React)", url: `${react}/useEffect` },
	externalSystem: {
		title: "Connecting to an external system",
		url: `${react}/useEffect#connecting-to-an-external-system`,
	},
	useState: { title: "useState (React)", url: `${react}/useState` },
	forms: { title: "Forms, inputs, and state", url: `${preserving}#forms-inputs-and-state` },
	withActivity: {
		title: "Navigation with Activity",
		url: `${next}/api-reference/config/next-config-js/cacheComponents#navigation-with-activity`,
	},
	activity: { title: "<Activity> (React)", url: `${react}/Activity` },
	link: { title: "<Link>", url: `${next}/api-reference/components/link` },
	cleanup: { title: "Effect and media cleanup", url: `${preserving}#effect-and-media-cleanup` },
	hiddenEffects: {
		title: "My hidden components have unwanted side effects",
		url: `${react}/Activity#my-hidden-components-have-unwanted-side-effects`,
	},
	restoringState: {
		title: "Restoring the state of hidden components",
		url: `${react}/Activity#restoring-the-state-of-hidden-components`,
	},
	restoringDom: {
		title: "Restoring the DOM of hidden components",
		url: `${react}/Activity#restoring-the-dom-of-hidden-components`,
	},
	effectRunBefore: {
		title: "Tracking whether an Effect has run before",
		url: `${preserving}#tracking-whether-an-effect-has-run-before`,
	},
	preserving: { title: "How Next.js preserves UI state", url: preserving },
};

const experiment: Experiment = {
	title: "Why is my draft still there when I come back?",
	topic: "Activity",
	formerTitle: "Hidden, not gone",
	summary:
		"How Next.js, with cacheComponents, hides the page you leave in React's <Activity> instead of removing it, so its state survives the trip while its Effects pause.",
	intro:
		"With `cacheComponents`, Next.js hides the page you leave instead of throwing it away, so what you typed is still there when you come back. Step through one real round trip.",
	published: "2026-12-15",
	shipped: { release: "Next.js 16", date: "2025-10-21" },
	tags: ["nextjs", "react"],
	level: "Advanced",
	prerequisite: { text: "Know Effects and Suspense.", experiment: "the-static-shell" },
	sources: [
		{
			title: "cacheComponents",
			url: `${next}/api-reference/config/next-config-js/cacheComponents`,
		},
		{ title: "<Activity>", url: `${react}/Activity` },
		{ title: "Preserving UI state", url: preserving },
	],
	vocabulary: {
		shown: "Notes shown",
		typed: "Note typed",
		hidden: "Notes hidden",
		restored: "Notes shown again",
		ticked: "Timer ticked",
	},
	code: "demo/app/page.tsx",
	analogy: {
		place: "theatre",
		cast: ["stage manager", "fly operator"],
		mapping: {
			route: "a backdrop hanging from a bar above the stage",
			"page on screen": "the backdrop lowered onto the stage",
			"client-side navigation": "the stage manager calling a scene change",
			"Activity hidden (display: none)": "the backdrop flown up into the fly tower, out of sight",
			"note state": "a note chalked on the backdrop",
			"seconds state": "the reading on the backdrop's solar clock",
			"Effect setup": "the backdrop's spotlight switching on, so the clock runs",
			"Effect cleanup": "the spotlight switching off as it flies out, so the clock stops",
			"up to 3 routes kept":
				"the fly tower's three bars; a fourth backdrop sends the oldest to the store",
		},
	},
	steps: [
		{
			id: "shown",
			title: "Curtain up on the notes",
			text: "The browser opens a page of rehearsal notes, like a backdrop lowered onto the stage. Its `useEffect` starts a timer that adds a second every second. An Effect is code React runs once the page is on screen. Think of it as the backdrop's spotlight: the clock on the backdrop only runs in its light.",
			anchor: "shown",
			lines: [8, 10, 11, 12, 18, 24],
			soFar: ["shown"],
			docs: [docs.useEffect, docs.externalSystem],
		},
		{
			id: "typed",
			title: "A note in chalk",
			text: "With the notes on stage, you type “Juliet enters from the left” in the note box. `useState` keeps the text in React's memory for this page, like a note chalked on the backdrop. Meanwhile the spotlight stays on and the clock keeps counting.",
			anchor: "typed",
			lines: [7, 23],
			soFar: ["shown", "typed"],
			docs: [docs.useState, docs.forms],
		},
		{
			id: "hidden",
			title: "Fly it out",
			text: "Now you click Cast list, and the cast list takes the stage. With `cacheComponents` on, Next.js doesn't throw the notes page away. It wraps it in React's `<Activity>` and sets it to hidden. The page stays in the document with `display: none`, like a backdrop flown up out of sight.",
			notice: "Hidden is not gone: the note box still holds your note, out of sight.",
			anchor: "hidden",
			lines: [25],
			soFar: ["shown", "typed", "hidden"],
			docs: [docs.withActivity, docs.activity, docs.link],
		},
		{
			id: "lights-out",
			title: "Lights out, clock stopped",
			text: "As the backdrop flies out, its spotlight goes off. React runs the function your Effect returned, its cleanup, exactly as if the page were removed. `clearInterval` stops the timer, so the clock stops where it was. The state stays: `seconds` keeps its count, and the note stays chalked on.",
			notice:
				"Unlike stage lights, nothing switches off by itself. React only runs the cleanup your Effect returns, so a timer without one keeps going while hidden.",
			anchor: "hidden",
			lines: [14, 15, 16, 17],
			soFar: ["shown", "typed", "hidden"],
			docs: [docs.cleanup, docs.hiddenEffects],
		},
		{
			id: "restored",
			title: "Back down, note intact",
			text: "You click Rehearsal notes to go back. Next.js sets the hidden page to visible again instead of building a fresh one. The backdrop comes down with the chalk still on it: the note box still says “Juliet enters from the left”. React runs the Effect's setup again, so the spotlight comes back on.",
			notice: "You typed nothing twice: the page you left is the page you get back.",
			anchor: "restored",
			lines: [7, 10, 11, 12, 23],
			soFar: ["shown", "hidden", "restored"],
			docs: [docs.restoringState, docs.restoringDom, docs.effectRunBefore],
		},
		{
			id: "ticked",
			title: "The clock picks up",
			text: "A second after the spotlight comes back, the timer ticks. The clock goes on from where it stopped, not from 0, because `seconds` was kept while the page was hidden. The time you spent on the cast list was never counted.",
			notice:
				"The fly tower has three bars. Next.js keeps up to 3 routes this way, and a fourth sends the oldest back to start fresh.",
			anchor: "ticked",
			lines: [8, 12, 24],
			soFar: ["hidden", "restored", "ticked"],
			docs: [docs.preserving],
		},
	],
	takeaway: {
		useWhen: {
			text: "Keep it for pages a visitor comes back to mid-task, like a multi-step form or a settings panel.",
			source: {
				title: "Preserving UI state",
				url: "https://nextjs.org/docs/app/guides/preserving-ui-state",
			},
		},
		notWhen: {
			text: "When each visit should start fresh, like a new transaction, reset that state in a `useLayoutEffect` cleanup.",
			source: {
				title: "Preserving UI state",
				url: "https://nextjs.org/docs/app/guides/preserving-ui-state",
			},
		},
	},
};

export default experiment;
