import type { Experiment } from "@workspace/trace";

const react = "https://react.dev/reference/react";
const next = "https://nextjs.org/docs/app/getting-started/mutating-data";
const docs = {
	useOptimistic: { title: "useOptimistic (React)", url: `${react}/useOptimistic` },
	adding: {
		title: "Adding optimistic state to a component",
		url: `${react}/useOptimistic#adding-optimistic-state-to-a-component`,
	},
	howItWorks: {
		title: "How optimistic state works",
		url: `${react}/useOptimistic#how-optimistic-state-works`,
	},
	temporary: {
		title: "Optimistic state is temporary",
		url: `${react}/useOptimistic#optimistic-state-is-temporary`,
	},
	errorRecovery: {
		title: "Optimistic delete with error recovery",
		url: `${react}/useOptimistic#optimistic-delete-with-error-recovery`,
	},
	startTransition: {
		title: "startTransition (React)",
		url: `${react}/startTransition#caveats`,
	},
	serverFunctions: {
		title: "What are Server Functions?",
		url: `${next}#what-are-server-functions`,
	},
	clientComponents: {
		title: "Calling a Server Function from a Client Component",
		url: `${next}#client-components`,
	},
	forms: { title: "Invoking Server Functions from forms", url: `${next}#forms` },
};

const experiment: Experiment = {
	title: "Score first, check later",
	topic: "useOptimistic",
	summary:
		"How React's useOptimistic shows a change at once while a Next.js Server Action checks it, and rolls it back if the server says no.",
	intro:
		"With `useOptimistic`, React shows a change at once while the server checks it, and takes it back if the server says no. Step through two real shots on goal.",
	published: "2026-12-14",
	shipped: { release: "React 19", date: "2024-12-05" },
	tags: ["react", "nextjs"],
	level: "Intermediate",
	prerequisite: { text: "Know Server Actions and React state." },
	sources: [
		{ title: "useOptimistic", url: `${react}/useOptimistic` },
		{ title: "Mutating data", url: next },
	],
	vocabulary: {
		shot: "Shot",
		"goal-shown": "Goal shown",
		"goal-confirmed": "Goal confirmed",
		"offside-shot": "Offside shot",
		"offside-shown": "Offside goal shown",
		"rolled-back": "Rolled back",
	},
	code: "demo/app/scoreboard.tsx",
	analogy: {
		place: "football stadium",
		cast: ["striker", "referee"],
		mapping: {
			"form submit": "the striker shooting at goal",
			"Server Action": "the referee watching the replay",
			"optimistic state": "the scoreboard putting the goal up before the referee decides",
			"real state": "the official score, kept apart from the board",
			"action resolves": "the referee giving the call",
			rollback: "the board going back to the official score",
		},
	},
	steps: [
		{
			id: "shot",
			title: "A shot on goal",
			text: "You press Shoot, like a striker kicking the ball. The form's action, `shoot`, calls `recordGoal`: a Server Action, a function that runs on the server and is called from the browser. It waits 600 ms, like a referee watching the replay, then gives the call.",
			anchor: "shot",
			lines: [11, 13, 24, 32],
			soFar: ["shot"],
			docs: [docs.serverFunctions, docs.clientComponents, docs.forms],
		},
		{
			id: "shown",
			title: "Up on the board",
			text: "The board doesn't wait for the referee. `useOptimistic` keeps two scores: `goals`, the official one, and `shown`, the official one plus the goals still being checked. The form adds a goal to `shown` before the server answers. The board reads `shown`, so it says 1 at once.",
			notice: "The visitor sees the goal at once: nobody waits for the replay.",
			anchor: "goal-shown",
			lines: [7, 8, 12, 25, 26],
			soFar: ["shot", "goal-shown"],
			docs: [docs.useOptimistic, docs.adding, docs.howItWorks],
		},
		{
			id: "confirmed",
			title: "The referee agrees",
			text: "`recordGoal` answers “Goal!”, so the code adds the goal to `goals` with `setGoals`. It wraps that in `startTransition`, so the new score lands as the action ends. Then React drops the guess and the board shows `goals`: still 1, so nothing on screen moves.",
			notice:
				"Unlike a real scoreboard, the guess is dropped whatever the call. Forget `setGoals`, and a good goal vanishes too.",
			anchor: "goal-confirmed",
			lines: [13, 14, 17, 18, 19, 20],
			soFar: ["shot", "goal-shown", "goal-confirmed"],
			docs: [docs.temporary, docs.startTransition],
		},
		{
			id: "offside",
			title: "Another goal… or is it?",
			text: "Now the striker shoots again, with “Make this one offside” ticked. The board jumps to 2 at once, exactly like the first time. The browser can't tell a good goal from an offside one: only the server knows, and it's still watching the replay.",
			anchor: "offside-shown",
			lines: [12, 30],
			soFar: ["goal-confirmed", "offside-shot", "offside-shown"],
			docs: [docs.howItWorks],
		},
		{
			id: "rolled-back",
			title: "Offside! Back to 1",
			text: "This time `recordGoal` answers “Offside: no goal”, so the code never calls `setGoals`. When the action ends, React drops the guess as before. The board shows `goals` again, still 1. Nobody wrote code to take the goal back.",
			notice:
				"Keep the official score apart from the guess, and a refusal puts the screen back by itself.",
			anchor: "rolled-back",
			lines: [13, 15, 17, 28],
			soFar: ["offside-shot", "offside-shown", "rolled-back"],
			docs: [docs.errorRecovery, docs.temporary],
		},
	],
	takeaway: {
		useWhen: {
			text: "Use `useOptimistic` when the screen should change at once while a Server Action checks the change.",
			source: { title: "useOptimistic", url: "https://react.dev/reference/react/useOptimistic" },
		},
		notWhen: {
			text: "When showing a change the server may refuse would mislead, like a payment, show a pending state with `useActionState` until it answers.",
			source: {
				title: "Showing a pending state",
				url: "https://nextjs.org/docs/app/getting-started/mutating-data#showing-a-pending-state",
			},
		},
	},
};

export default experiment;
