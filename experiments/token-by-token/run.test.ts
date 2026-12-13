import {
	GatewayAuthenticationError,
	GatewayModelNotFoundError,
	GatewayResponseError,
} from "@ai-sdk/gateway";
import { LiveUnavailable, type TraceEvent } from "@workspace/trace";
import { MockLanguageModelV4, MockProviderV4, simulateReadableStream } from "ai/test";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { MODEL } from "./demo.ts";
import { run } from "./run.ts";

// The model is the network here: AI Gateway is swapped for a model that streams fixed tokens.
const usage = {
	inputTokens: { total: 18, noCache: 18, cacheRead: 0, cacheWrite: 0 },
	outputTokens: { total: 3, text: 3, reasoning: 0 },
};

function serveModel(doStream: MockLanguageModelV4["doStream"]) {
	const provider = new MockProviderV4({
		languageModels: { [MODEL]: new MockLanguageModelV4({ doStream }) },
	});
	Object.assign(globalThis, { AI_SDK_DEFAULT_PROVIDER: provider });
}

const tokens = (...texts: string[]) =>
	serveModel(async () => ({
		stream: simulateReadableStream({
			chunks: [
				{ type: "stream-start" as const, warnings: [] },
				{ type: "text-start" as const, id: "1" },
				...texts.map((delta) => ({ type: "text-delta" as const, id: "1", delta })),
				{ type: "text-end" as const, id: "1" },
				{ type: "finish" as const, finishReason: { unified: "stop" as const, raw: "stop" }, usage },
			],
		}),
	}));

const refuse = (error: Error) =>
	serveModel(async () => {
		throw error;
	});

async function collect() {
	const events: TraceEvent[] = [];

	for await (const event of run()) {
		events.push(event);
	}

	return events;
}

afterEach(() => {
	Object.assign(globalThis, { AI_SDK_DEFAULT_PROVIDER: undefined });
});

describe("run", () => {
	it("records the prompt, the first chunk apart from the rest, the last chunk and the usage", async () => {
		tokens("Once", " upon", " a time");

		const events = await collect();

		expect(events.map((e) => e.type)).toEqual([
			"prompt-sent",
			"first-chunk",
			"chunk",
			"chunk",
			"text-end",
			"finish",
		]);
		expect(events.filter((e) => e.type.endsWith("chunk")).map((e) => e.data.text)).toEqual([
			"Once",
			" upon",
			" a time",
		]);
		expect(events.at(-2)?.data).toEqual({ chunks: 3 });
		expect(events.at(-1)?.data).toEqual({ inputTokens: 18, outputTokens: 3 });
	});

	it("gives way to a Replay when the Gateway has no credentials", async () => {
		refuse(new GatewayAuthenticationError({ message: "No authentication provided." }));

		await expect(collect()).rejects.toThrow(LiveUnavailable);
	});

	it("gives way to a Replay when the Gateway budget is used up", async () => {
		refuse(new GatewayResponseError({ message: "quota_for_entity_exceeded", statusCode: 402 }));

		await expect(collect()).rejects.toThrow(LiveUnavailable);
	});

	// The AI SDK retries a 429 twice with backoff before giving up, so this test waits about 6 s.
	it("gives way to a Replay when the Gateway still rate-limits the call after retrying", async () => {
		refuse(new GatewayResponseError({ message: "rate_limit_exceeded", statusCode: 429 }));

		await expect(collect()).rejects.toThrow(LiveUnavailable);
	}, 15_000);

	it("fails for real on any other error, such as a wrong model name", async () => {
		refuse(new GatewayModelNotFoundError({ message: "Model not found", modelId: MODEL }));

		const failure = collect();

		await expect(failure).rejects.toThrow("Model not found");
		await expect(failure).rejects.not.toThrow(LiveUnavailable);
	});
});
