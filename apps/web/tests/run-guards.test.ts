import { GatewayResponseError } from "@ai-sdk/gateway";
import { parseTrace, resolveSteps } from "@workspace/trace";
import { MockLanguageModelV4, MockProviderV4, simulateReadableStream } from "ai/test";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { getExperiment } from "@/lib/experiments";
import { createRunHandler } from "@/lib/run-handler";
import { type CountRun, memoryCounter, RUNS_PER_DAY } from "@/lib/run-quota";

// The Run endpoint's guards, on the AI Experiment: its Demo calls a model, which is the network here,
// so AI Gateway is swapped for a model that streams fixed tokens and counts its calls.
const slug = "token-by-token";
const entry = getExperiment(slug);
let modelCalls = 0;

const usage = {
	inputTokens: { total: 18, noCache: 18, cacheRead: 0, cacheWrite: 0 },
	outputTokens: { total: 2, text: 2, reasoning: 0 },
};

function serveModel(doStream: MockLanguageModelV4["doStream"]) {
	const model = new MockLanguageModelV4({
		doStream: async (options) => {
			modelCalls += 1;

			return doStream(options);
		},
	});
	const provider = new MockProviderV4({ languageModels: { "openai/gpt-4.1-nano": model } });
	Object.assign(globalThis, { AI_SDK_DEFAULT_PROVIDER: provider });
}

const story = () =>
	serveModel(async () => ({
		stream: simulateReadableStream({
			chunks: [
				{ type: "stream-start" as const, warnings: [] },
				{ type: "text-start" as const, id: "1" },
				{ type: "text-delta" as const, id: "1", delta: "The" },
				{ type: "text-delta" as const, id: "1", delta: " keeper" },
				{ type: "text-end" as const, id: "1" },
				{ type: "finish" as const, finishReason: { unified: "stop" as const, raw: "stop" }, usage },
			],
		}),
	}));

const budgetUsedUp = () =>
	serveModel(async () => {
		throw new GatewayResponseError({ message: "quota_for_entity_exceeded", statusCode: 402 });
	});

const human = async () => false;

async function runAs(handler: ReturnType<typeof createRunHandler>, ip: string) {
	const request = new Request(`http://localhost/api/run/${slug}`, {
		headers: { "x-forwarded-for": ip },
	});
	const res = await handler(request, { params: Promise.resolve({ experiment: slug }) });

	if (!res.ok) {
		return { status: res.status, lines: [] };
	}

	const lines: unknown[] = (await res.text())
		.split("\n")
		.filter(Boolean)
		.map((l) => JSON.parse(l));

	return { status: res.status, lines };
}

beforeEach(() => {
	modelCalls = 0;
});

afterEach(() => {
	Object.assign(globalThis, { AI_SDK_DEFAULT_PROVIDER: undefined });
});

describe("Run endpoint guards", () => {
	it("streams a valid Trace for a Run under the quota", async () => {
		story();
		const handler = createRunHandler({ countRun: memoryCounter(), isBot: human });

		const { status, lines } = await runAs(handler, "203.0.113.1");

		expect(status).toBe(200);
		const { steps, vocabulary } = entry?.experiment ?? { steps: [], vocabulary: {} };
		const trace = parseTrace({ events: lines }, vocabulary);
		expect(resolveSteps(steps, trace, vocabulary)).toHaveLength(steps.length);
	});

	it("answers the 11th Run of the day with a Replay, without calling the model", async () => {
		story();
		const handler = createRunHandler({ countRun: memoryCounter(), isBot: human });

		for (let i = 0; i < RUNS_PER_DAY; i++) {
			await runAs(handler, "203.0.113.2");
		}

		const eleventh = await runAs(handler, "203.0.113.2");

		expect(modelCalls).toBe(RUNS_PER_DAY);
		expect(eleventh).toEqual({ status: 200, lines: [{ replay: "quota" }] });
	});

	it("counts each visitor apart", async () => {
		story();
		const handler = createRunHandler({ countRun: memoryCounter(), isBot: human });

		for (let i = 0; i <= RUNS_PER_DAY; i++) {
			await runAs(handler, "203.0.113.3");
		}

		const other = await runAs(handler, "198.51.100.4");

		expect(other.lines).not.toContainEqual({ replay: "quota" });
		expect(modelCalls).toBe(RUNS_PER_DAY + 1);
	});

	it("gives every visitor a Replay once the AI budget is used up", async () => {
		budgetUsedUp();
		const handler = createRunHandler({ countRun: memoryCounter(), isBot: human });

		const first = await runAs(handler, "203.0.113.5");
		const second = await runAs(handler, "198.51.100.6");

		expect(first.status).toBe(200);
		expect(first.lines.at(-1)).toEqual({ replay: "unavailable" });
		expect(second.lines.at(-1)).toEqual({ replay: "unavailable" });
	});

	it("rejects a request BotID flags as a bot, before running or counting it", async () => {
		story();
		const counted: string[] = [];
		const countRun: CountRun = async (key) => counted.push(key);
		const handler = createRunHandler({ countRun, isBot: async () => true });

		const { status } = await runAs(handler, "203.0.113.7");

		expect(status).toBe(403);
		expect(counted).toEqual([]);
		expect(modelCalls).toBe(0);
	});
});
