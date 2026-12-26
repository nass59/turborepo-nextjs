import type { ExperimentBase } from "./index.ts";

/** The writing limits `check` enforces for every Experiment; the why is in .claude/skills/experiment-writing. */
export const LIMITS = {
	sentenceWords: 25,
	topicCharacters: 24,
};

/** Splits prose into sentences: a `.`, `!` or `?` followed by a space ends one. */
export function sentences(text: string): string[] {
	return text
		.split(/(?<=[.!?])\s+/)
		.map((s) => s.trim())
		.filter(Boolean);
}

/** Counts words; a backticked term such as `turbo run build` counts as one. */
export function words(text: string): number {
	return text
		.replace(/`[^`]*`/g, "term")
		.split(/\s+/)
		.filter(Boolean).length;
}

/** The backticked terms in `text`, in order of first appearance. */
export function terms(text: string): string[] {
	return [...new Set([...text.matchAll(/`([^`]+)`/g)].map((m) => m[1] as string))];
}

/** Every sentence in `text` over the sentence limit, as a problem for `where`. */
export function longSentences(where: string, text: string): string[] {
	return sentences(text)
		.map((sentence) => ({ sentence, count: words(sentence) }))
		.filter(({ count }) => count > LIMITS.sentenceWords)
		.map(
			({ sentence, count }) =>
				`${where}: a sentence has ${count} words, keep it to ${LIMITS.sentenceWords}: "${sentence}"`,
		);
}

/** A Topic is the label a visitor scans on every card: always there, and short enough for one line. */
function topicProblems(topic: string): string[] {
	if (!topic.trim()) {
		return ["Topic is empty: name the one feature or idea the Experiment teaches"];
	}

	return topic.length > LIMITS.topicCharacters
		? [`Topic has ${topic.length} characters, keep it to ${LIMITS.topicCharacters}`]
		: [];
}

/** The limits the words every Experiment has break, whatever its format: its Topic and its intro. */
export function sharedWritingProblems({ topic, intro }: Pick<ExperimentBase, "topic" | "intro">) {
	return [...topicProblems(topic), ...longSentences("Intro", intro)];
}
