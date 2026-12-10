import { streamText } from "ai";

export const MODEL = "openai/gpt-4.1-nano";
export const PROMPT = "Tell a three-sentence campfire story about a lighthouse keeper.";

export function tellStory() {
	const result = streamText({
		model: MODEL,
		prompt: PROMPT,
		maxOutputTokens: 120,
	});

	return result.stream;
}
