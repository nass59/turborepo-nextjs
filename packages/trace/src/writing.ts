import type { Experiment } from "./index.ts";

/** The writing limits `check` enforces; the why is in .claude/skills/experiment-writing. */
export const LIMITS = {
	stepWords: 60,
	sentenceWords: 25,
	noticeSentences: 2,
	titleWords: 6,
	topicCharacters: 24,
	captionWords: 60,
	newTerms: 3,
	takeawayWords: 30,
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
function longSentences(where: string, text: string): string[] {
	return sentences(text)
		.map((sentence) => ({ sentence, count: words(sentence) }))
		.filter(({ count }) => count > LIMITS.sentenceWords)
		.map(
			({ sentence, count }) =>
				`${where}: a sentence has ${count} words, keep it to ${LIMITS.sentenceWords}: "${sentence}"`,
		);
}

/** The limits a Visualization's caption (the legend under the scene) breaks. Checked by the smoke test. */
export function captionProblems(caption: string): string[] {
	const problems = longSentences("Caption", caption);
	const count = words(caption);

	if (count > LIMITS.captionWords) {
		problems.push(`Caption has ${count} words, keep it to ${LIMITS.captionWords}`);
	}

	return problems;
}

/**
 * Every writing limit the Experiment breaks, naming the Step and the count. Empty means it passes.
 * O(total words): each Step's text is scanned a constant number of times.
 */
export function writingProblems(experiment: Experiment): string[] {
	const problems = topicProblems(experiment.topic);
	problems.push(...longSentences("Intro", experiment.intro));
	const seen = new Set<string>();

	experiment.steps.forEach((step, n) => {
		const where = `Step ${n + 1}`;
		const textWords = words(step.text);

		if (textWords > LIMITS.stepWords) {
			problems.push(`${where}: text has ${textWords} words, keep it to ${LIMITS.stepWords}`);
		}

		const titleWords = words(step.title);

		if (titleWords > LIMITS.titleWords) {
			problems.push(`${where}: title has ${titleWords} words, keep it to ${LIMITS.titleWords}`);
		}

		problems.push(...longSentences(where, step.text));

		if (step.notice !== undefined) {
			const count = sentences(step.notice).length;

			if (count > LIMITS.noticeSentences) {
				problems.push(
					`${where}: notice has ${count} sentences, keep it to ${LIMITS.noticeSentences}`,
				);
			}

			problems.push(...longSentences(`${where} notice`, step.notice));
		}

		const fresh = terms(`${step.text} ${step.notice ?? ""}`).filter((t) => !seen.has(t));

		if (fresh.length > LIMITS.newTerms) {
			problems.push(
				`${where}: introduces ${fresh.length} new terms (${fresh.join(", ")}), keep it to ${LIMITS.newTerms}`,
			);
		}

		for (const term of fresh) {
			seen.add(term);
		}
	});

	problems.push(...predictionProblems(experiment.steps));
	problems.push(...takeawayProblems(experiment.takeaway));

	return problems;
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

/** A Takeaway needs both lines, each with words and a Source, and each short enough to read in one go. */
export function takeawayProblems(takeaway: Experiment["takeaway"] | undefined): string[] {
	if (!takeaway) {
		return ["Takeaway is missing: add `takeaway: { useWhen, notWhen }` under the last Step"];
	}

	return (["useWhen", "notWhen"] as const).flatMap((key) => {
		const line = takeaway[key];
		const where = `Takeaway ${key}`;

		if (!line?.text.trim() || !line.source?.url) {
			return [`${where}: needs text and a Source`];
		}

		const count = words(line.text);

		return [
			...(count > LIMITS.takeawayWords
				? [`${where}: has ${count} words, keep it to ${LIMITS.takeawayWords}`]
				: []),
			...longSentences(where, line.text),
		];
	});
}

/**
 * CONTEXT.md: Prediction. At most one, never on the last Step (the next Step reveals the answer),
 * 2 or 3 choices, an answer that is one of them, and why. O(Steps).
 */
export function predictionProblems(steps: Experiment["steps"]): string[] {
	const asked = steps.flatMap((step, n) => (step.predict ? [{ predict: step.predict, n }] : []));

	if (asked.length > 1) {
		return [`Prediction: ${asked.length} Steps ask one, keep it to 1 per Experiment`];
	}

	return asked.flatMap(({ predict, n }) => {
		const where = `Step ${n + 1} prediction`;
		const { question, choices, answer, why } = predict;

		return [
			...(n === steps.length - 1 ? [`${where}: the last Step can't ask, no Step reveals it`] : []),
			...(choices.length < 2 || choices.length > 3
				? [`${where}: has ${choices.length} choices, give 2 or 3`]
				: []),
			...(new Set(choices).size === choices.length ? [] : [`${where}: choices must differ`]),
			...(choices.includes(answer) ? [] : [`${where}: the answer must be one of the choices`]),
			...longSentences(where, question),
			...(why?.trim()
				? longSentences(`${where} why`, why)
				: [`${where}: say why the answer is right`]),
		];
	});
}
