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
		{ title: "useActionState", url: "https://react.dev/reference/react/useActionState" },
		{
			title: "Async actions can finish out of order",
			url: "https://react.dev/reference/react/useTransition#my-state-updates-in-transitions-are-out-of-order",
		},
	],
	vocabulary: {
		pressed: "You pressed the heart",
		waited: "The request waited behind another one",
		left: "The request left",
		"guess-shown": "The heart showed the guess",
		worked: "The server worked",
		confirmed: "The server said yes",
		refused: "The server said no",
		failed: "The request failed",
		ignored: "You pressed again, and the heart did nothing",
		settled: "The heart showed what the server decided",
	},
	code: { before: "try-it/waits.tsx", after: "try-it/guesses.tsx" },
	quotes: {
		pressed: "onStart(liked);",
		"guess-shown": "showGuess(!liked);",
		asked: "const { answer, worked } = await saveLike(slower, refuse).then(",
		worked: "await new Promise((resolve) => setTimeout(resolve, SERVER_WAIT * slower));",
		answered: '({ ok, worked }) => ({ answer: ok ? "confirmed" : "refused", worked }) as const,',
		failed: '() => ({ answer: "failed", worked: undefined }) as const,',
		ignored: "onIgnored();",
		"settled-waits": "return <Heart {...heart} liked={liked} onPress={press} />;",
		"settled-guesses": "const [shown, showGuess] = useOptimistic(liked);",
	},
	formerSteps: 5,
};

export default experiment;
