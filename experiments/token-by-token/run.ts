import { GatewayAuthenticationError, GatewayError } from "@ai-sdk/gateway";
import { LiveUnavailable, type TraceEvent } from "@workspace/trace";
import { MODEL, PROMPT, tellStory } from "./demo.ts";

const round = (ms: number) => Math.round(ms * 10) / 10;

/** 402: the Gateway budget is used up. 429: too many requests for now. */
const REFUSED = new Set([402, 429]);

/**
 * When the Gateway refuses the call (no credentials, budget used up, rate limit), the Demo can't run
 * live now and the site plays a Replay. Anything else, a wrong model name included, is a real failure.
 */
function liveFailure(error: unknown) {
	const refused =
		GatewayAuthenticationError.isInstance(error) ||
		(GatewayError.isInstance(error) && REFUSED.has(error.statusCode));

	return refused ? new LiveUnavailable(error.message) : error;
}

/**
 * Runs the Demo: asks the model for a story through AI Gateway and yields a Trace event for every
 * chunk of text as it arrives: one token at first, often a few later. Used by `record`, and by the site's Run endpoint for a visitor's Run.
 * The URL and headers of a Run are unused: the Demo calls the model, not a page.
 */
export async function* run(): AsyncGenerator<TraceEvent> {
	const start = performance.now();
	const since = () => round(performance.now() - start);
	let chunks = 0;

	yield { type: "prompt-sent", t: 0, data: { model: MODEL, prompt: PROMPT } };

	try {
		for await (const part of tellStory()) {
			if (part.type === "error") {
				throw part.error;
			}

			if (part.type === "text-delta" && part.text) {
				chunks += 1;
				yield { type: "chunk", t: since(), data: { text: part.text } };
			}

			if (part.type === "text-end") {
				yield { type: "text-end", t: since(), data: { chunks } };
			}

			if (part.type === "finish") {
				const { inputTokens = 0, outputTokens = 0 } = part.totalUsage;
				yield { type: "finish", t: since(), data: { inputTokens, outputTokens } };
			}
		}
	} catch (error) {
		throw liveFailure(error);
	}
}
