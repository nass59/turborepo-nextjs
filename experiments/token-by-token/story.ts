import type { Behind } from "@workspace/design-system/components/behind-the-scene";
import { stepIndex, type TraceEvent, type VisualizationProps } from "@workspace/trace";
import experiment from "./experiment";

/** The position of the Step with this id; throws on a typo. */
export const stepAt = (id: string) => stepIndex(experiment.steps, id);

export const ms = (t: number) => `${Math.round(t)} ms`;

/** Longest the "chunk after chunk" Step takes to play the chunks back; a slower Run is sped up to fit. */
const PLAYBACK_MS = 4000;

const num = (e: TraceEvent | undefined, key: string) => Number(e?.data[key] ?? 0);
const str = (e: TraceEvent | undefined, key: string) => String(e?.data[key] ?? "");

/** One chunk as the listener hears it, with when it arrived and when to show it in the playback. */
export type Heard = { text: string; t: number; delay: number; shown: boolean };

/**
 * The campfire story at one Step, read from the Trace: every drawing of the campfire tells this.
 * A listener asks for a story; the ranger (your app's server) asks the tent full of stories (AI Gateway
 * and its models), and after a pause tells the story in chunks (a word at first, later a few) until it
 * ends. Then the ranger tallies the tokens.
 */
export function story({ trace, step, vocabulary }: VisualizationProps) {
	const { events } = trace;
	const stage = step.index;
	const find = (type: string) => events.find((e) => e.type === type);
	// O(n) in events to build, then O(1) per lookup; n is about 50 per Trace.
	const indexOf = new Map(events.map((e, i) => [e, i]));
	const seen = (e?: TraceEvent) => e !== undefined && (indexOf.get(e) ?? Infinity) <= step.at;
	const prompt = find("prompt-sent");
	const end = find("text-end");
	const finish = find("finish");
	const chunks = events.filter((e) => e.type === "first-chunk" || e.type === "chunk");
	const firstT = chunks[0]?.t ?? 0;
	const lastT = end?.t ?? chunks.at(-1)?.t ?? firstT;
	// Chunks play back at their real pace, sped up only if the Run took longer than PLAYBACK_MS.
	const speed = Math.max(1, (lastT - firstT) / PLAYBACK_MS);
	// The "chunk after chunk" Step lands on the second chunk; it plays the rest of the story.
	const playing = stage === stepAt("chunks");

	const heard: Heard[] = chunks.map((e, i) => ({
		text: str(e, "text"),
		t: e.t,
		delay: playing && i > 0 ? Math.round((e.t - firstT) / speed) : 0,
		shown: seen(e) || stage >= stepAt("chunks"),
	}));

	const now = events[step.at]?.t ?? 0;
	const inputTokens = num(finish, "inputTokens");
	const outputTokens = num(finish, "outputTokens");
	const promptText = str(prompt, "prompt");

	return {
		stage,
		prompt: promptText,
		// What the listener asks for, read from the prompt so the bubble follows the Demo.
		subject: /about (.+?)\.?$/.exec(promptText)?.[1] ?? promptText,
		model: str(prompt, "model"),
		heard,
		count: chunks.length,
		firstChunk: heard[0]?.text.trim() ?? "",
		firstT,
		lastT,
		streamMs: lastT - firstT,
		speaking: stage === stepAt("first-token") || playing,
		// The pause before the first token: from the request until the first chunk is heard.
		waiting: stage <= stepAt("first-token"),
		quiet: seen(end),
		inputTokens,
		outputTokens,
		behind: behindOf(str(prompt, "model"), firstT, lastT, chunks.length, inputTokens, outputTokens),
		tallied: seen(finish),
		readout: playing
			? `${chunks.length} chunks · last at ${ms(lastT)}`
			: `${vocabulary[events[step.at]?.type ?? ""] ?? ""} · ${ms(now)}`,
	};
}

/** The Analogy, made visible: `from` is the Step where each part first matters. */
function behindOf(
	model: string,
	firstT: number,
	lastT: number,
	chunks: number,
	inputTokens: number,
	outputTokens: number,
): Behind[] {
	return [
		{ scene: "The listener's request", real: "the prompt", value: "", from: stepAt("prompt") },
		{ scene: "The ranger", real: "your app's server", value: "streamText", from: stepAt("prompt") },
		{ scene: "The tent of stories", real: "AI Gateway", value: "", from: stepAt("prompt") },
		{ scene: "The book's title", real: "the model", value: model, from: stepAt("prompt") },
		{
			scene: "The pause",
			real: "time to first token",
			value: ms(firstT),
			from: stepAt("first-token"),
		},
		{
			scene: "Each breath",
			real: "one chunk of text",
			value: `${chunks} chunks`,
			from: stepAt("chunks"),
		},
		{ scene: "Falling quiet", real: "the last chunk", value: ms(lastT), from: stepAt("ends") },
		{
			scene: "The tally",
			real: "usage, in tokens",
			value: `${inputTokens} in · ${outputTokens} out`,
			from: stepAt("tally"),
		},
	];
}
