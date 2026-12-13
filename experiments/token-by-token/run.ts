import { GatewayAuthenticationError, GatewayError } from "@ai-sdk/gateway";
import { LiveUnavailable, type TraceEvent } from "@workspace/trace";
import { RetryError } from "ai";
import { MODEL, PROMPT, tellStory } from "./demo.ts";

const round = (ms: number) => Math.round(ms * 10) / 10;

/** 402: the Gateway budget is used up. 429: too many requests for now. */
const REFUSED = new Set([402, 429]);

/**
 * When the Gateway refuses the call (no credentials, budget used up, rate limit), the Demo can't run
 * live now and the site plays a Replay. Anything else, a wrong model name included, is a real failure.
 */
function liveFailure(error: unknown) {
	// A 429 is retried by the AI SDK first, then thrown wrapped in a RetryError.
	const cause = RetryError.isInstance(error) ? error.lastError : error;
	const refused =
		GatewayAuthenticationError.isInstance(cause) ||
		(GatewayError.isInstance(cause) && REFUSED.has(cause.statusCode));

	return refused ? new LiveUnavailable(cause.message) : error;
}

/**
 * Runs the Demo: asks the model for a story through AI Gateway and yields a Trace event for every
 * chunk of text as it arrives: one token at first, often a few later. Used by `record`, and by the site's Run endpoint for a visitor's Run.
 * The URL and headers of a Run are unused: the Demo calls the model, not a page.
 */
export async function* run(): AsyncGenerator<TraceEvent> {
	yield { type: "prompt-sent", t: 0, data: { model: MODEL, prompt: PROMPT } };

	try {
		yield* streamed();
	} catch (error) {
		throw liveFailure(error);
	}
}

type Part = ReturnType<typeof tellStory> extends AsyncIterable<infer P> ? P : never;

/**
 * The Trace event one stream part becomes, if any; `chunks` counts the chunks so far. The first chunk
 * has its own type, so a Step can anchor on it and another on the chunks that follow.
 */
function eventOf(part: Part, t: number, chunks: number): TraceEvent | undefined {
	if (part.type === "error") {
		throw part.error;
	}

	if (part.type === "text-delta" && part.text) {
		return { type: chunks === 0 ? "first-chunk" : "chunk", t, data: { text: part.text } };
	}

	if (part.type === "text-end") {
		return { type: "text-end", t, data: { chunks } };
	}

	if (part.type === "finish") {
		const { inputTokens = 0, outputTokens = 0 } = part.totalUsage;

		return { type: "finish", t, data: { inputTokens, outputTokens } };
	}

	return undefined;
}

async function* streamed(): AsyncGenerator<TraceEvent> {
	const start = performance.now();
	let chunks = 0;

	for await (const part of tellStory()) {
		const event = eventOf(part, round(performance.now() - start), chunks);

		if (event?.type === "first-chunk" || event?.type === "chunk") {
			chunks += 1;
		}

		if (event) {
			yield event;
		}
	}
}
