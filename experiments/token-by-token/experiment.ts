import type { Experiment } from "@workspace/trace";

const docs = {
	streamText: {
		title: "streamText",
		url: "https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text",
	},
	stream: {
		title: "stream",
		url: "https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text#stream",
	},
	usage: {
		title: "totalUsage",
		url: "https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text#total-usage",
	},
	streaming: { title: "Streaming", url: "https://ai-sdk.dev/docs/foundations/streaming" },
	generatingText: {
		title: "Generating and streaming text",
		url: "https://ai-sdk.dev/docs/ai-sdk-core/generating-text",
	},
	gateway: { title: "AI Gateway", url: "https://vercel.com/docs/ai-gateway" },
	models: {
		title: "Models and providers",
		url: "https://vercel.com/docs/ai-gateway/models-and-providers",
	},
	pricing: { title: "AI Gateway pricing", url: "https://vercel.com/docs/ai-gateway/pricing" },
	budgets: { title: "Budgets", url: "https://vercel.com/docs/ai-gateway/budgets" },
};

const experiment: Experiment = {
	title: "Why does an AI answer arrive piece by piece?",
	topic: "Token streaming",
	formerTitle: "Token by token",
	summary:
		"How the AI SDK streams a model's answer through AI Gateway, so the first words show long before the last one is written.",
	intro:
		"A language model writes its answer one small piece at a time. Streaming shows each piece as soon as it arrives. Step through one real story, or press Run live to ask for your own.",
	published: "2026-12-09",
	shipped: { release: "AI Gateway", date: "2025-08-21" },
	tags: ["ai", "vercel", "nextjs"],
	level: "Fundamentals",
	prerequisite: { text: "Know that a language model writes text from a prompt." },
	sources: [
		{ title: "Streaming (AI SDK)", url: "https://ai-sdk.dev/docs/foundations/streaming" },
		{
			title: "streamText reference",
			url: "https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text",
		},
		{ title: "AI Gateway", url: "https://vercel.com/docs/ai-gateway" },
		{ title: "AI Gateway budgets", url: "https://vercel.com/docs/ai-gateway/budgets" },
	],
	vocabulary: {
		"prompt-sent": "Prompt sent",
		"first-chunk": "First chunk",
		chunk: "Second chunk",
		"text-end": "Last chunk",
		finish: "Usage reported",
	},
	code: "demo.ts",
	analogy: {
		place: "campfire",
		cast: ["listener", "ranger"],
		mapping: {
			prompt: "a listener asking for a story about a lighthouse keeper",
			"your app's server":
				"the ranger at the fire, who asks for the story and tells it as it comes",
			"AI Gateway": "the tent full of stories behind the ranger, one door to every model",
			model: "one book in the tent, picked by its title",
			"time to first token": "the pause before the first words come out of the tent",
			token: "a word, or part of one",
			chunk: "what the ranger says in one breath: a word at first, later a few",
			"last chunk": "the ranger falling quiet",
			usage: "the ranger's tally of words asked for and words spoken",
		},
	},
	steps: [
		{
			id: "prompt",
			title: "A story, please",
			text: "The Demo asks a language model for a short campfire story. `streamText` sends the prompt and returns at once, before the model has written anything. The request goes through AI Gateway, one endpoint that forwards it to the model's provider. The model name says which one: here, OpenAI.",
			anchor: "prompt-sent",
			lines: [3, 4, 6, 7, 8, 9, 10, 11],
			soFar: ["prompt-sent"],
			docs: [docs.streamText, docs.gateway, docs.models],
		},
		{
			id: "first-token",
			title: "The first token",
			text: "The model reads the whole prompt before it writes anything, so the first piece of text takes the longest. That piece is a token: a word or part of one, like `storm` and `y` in `stormy`. The wait until it arrives is called the time to first token.",
			notice:
				"Until the first token arrives, the visitor sees nothing new. That wait is the one streaming can't remove.",
			anchor: "first-chunk",
			lines: [],
			soFar: ["prompt-sent", "first-chunk"],
			docs: [docs.streaming, docs.generatingText],
		},
		{
			id: "chunks",
			title: "Chunk after chunk",
			text: "The model keeps writing, and its text is sent on in chunks as it comes. At first a chunk holds one token, later a few. `stream` hands the chunks over one by one, as they arrive. Unlike a book in the tent, this story isn't written yet: the model writes it as the ranger speaks.",
			anchor: "chunk",
			lines: [13],
			soFar: ["prompt-sent", "first-chunk", "chunk"],
			docs: [docs.stream, docs.streaming],
		},
		{
			id: "ends",
			title: "The story ends",
			text: "The model stops when the story is told, or when it reaches `maxOutputTokens`, here 120. Compare the two timings. The first chunk came after the wait, and the rest followed close behind. Without streaming, the visitor would see nothing until the last chunk.",
			notice: "Streaming doesn't make the model faster. It shows each chunk as soon as it arrives.",
			anchor: "text-end",
			lines: [10],
			soFar: ["prompt-sent", "first-chunk", "text-end"],
			docs: [docs.generatingText, docs.streamText],
		},
		{
			id: "tally",
			title: "The ranger's tally",
			text: "When the stream ends, it reports its usage: the tokens that went in with the prompt and the tokens that came out. AI Gateway charges for those tokens, not for chunks. On this site, a monthly budget caps the total, and each visitor gets 10 live Runs a day.",
			notice:
				"Past the budget or your 10 Runs, Run live plays a labelled Replay of the Reference Trace instead.",
			anchor: "finish",
			lines: [],
			soFar: ["prompt-sent", "first-chunk", "text-end", "finish"],
			docs: [docs.usage, docs.pricing, docs.budgets],
		},
	],
	takeaway: {
		useWhen: {
			text: "Stream with `streamText` when a person reads the answer as it's written, like in a chat.",
			source: {
				title: "streamText",
				url: "https://ai-sdk.dev/docs/ai-sdk-core/generating-text#streamtext",
			},
		},
		notWhen: {
			text: "When your code needs the whole answer before using it, like a background job or an agent, use `generateText` instead.",
			source: {
				title: "generateText",
				url: "https://ai-sdk.dev/docs/ai-sdk-core/generating-text#generatetext",
			},
		},
	},
};

export default experiment;
