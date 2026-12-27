import type { HandsOnExperiment } from "@workspace/trace";

const experiment: HandsOnExperiment = {
	format: "hands-on",
	title: "Why do some like buttons feel instant?",
	topic: "useOptimistic",
	formerTitle: "Score first, check later",
	summary:
		"Press two like buttons: one waits for the server, one shows a guess first with React's useOptimistic. Then make the server refuse.",
	intro: "The server needs the same time for both hearts. Press them and compare.",
	published: "2026-12-14",
	shipped: { release: "React 19", date: "2024-12-05" },
	tags: ["react", "nextjs"],
	level: "Intermediate",
	prerequisite: { text: "Know Server Actions and React state." },
	sources: [
		{ title: "useOptimistic", url: "https://react.dev/reference/react/useOptimistic" },
		{
			title: "Server Actions in Next.js",
			url: "https://nextjs.org/docs/app/guides/server-actions",
		},
	],
	vocabulary: {
		pressed: "You pressed the heart",
		"guess-shown": "The heart showed the guess",
		confirmed: "The server said yes",
		refused: "The server said no",
		failed: "The request failed",
		settled: "The heart showed what the server decided",
	},
	code: { before: "try-it/waits.tsx", after: "try-it/guesses.tsx" },
};

export default experiment;
