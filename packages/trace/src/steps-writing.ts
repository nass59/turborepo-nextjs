import type { Experiment } from "./steps.ts";
import { longSentences, sentences, sharedWritingProblems, terms, words } from "./writing.ts";

// The writing rules of the Steps format only: this file goes with it (ADR 0019).
const STEPS_LIMITS = {
	stepWords: 60,
	noticeSentences: 2,
	titleWords: 6,
	captionWords: 60,
	newTerms: 3,
	takeawayWords: 30,
};

/** The limits a Visualization's caption (the legend under the scene) breaks. Checked by the smoke test. */
export function captionProblems(caption: string): string[] {
	const problems = longSentences("Caption", caption);
	const count = words(caption);

	if (count > STEPS_LIMITS.captionWords) {
		problems.push(`Caption has ${count} words, keep it to ${STEPS_LIMITS.captionWords}`);
	}

	return problems;
}

/**
 * Every writing limit the Experiment breaks, naming the Step and the count. Empty means it passes.
 * O(total words): each Step's text is scanned a constant number of times.
 */
export function writingProblems(experiment: Experiment): string[] {
	const problems = sharedWritingProblems(experiment);
	const seen = new Set<string>();

	experiment.steps.forEach((step, n) => {
		const where = `Step ${n + 1}`;
		const textWords = words(step.text);

		if (textWords > STEPS_LIMITS.stepWords) {
			problems.push(`${where}: text has ${textWords} words, keep it to ${STEPS_LIMITS.stepWords}`);
		}

		const titleWords = words(step.title);

		if (titleWords > STEPS_LIMITS.titleWords) {
			problems.push(
				`${where}: title has ${titleWords} words, keep it to ${STEPS_LIMITS.titleWords}`,
			);
		}

		problems.push(...longSentences(where, step.text));

		if (step.notice !== undefined) {
			const count = sentences(step.notice).length;

			if (count > STEPS_LIMITS.noticeSentences) {
				problems.push(
					`${where}: notice has ${count} sentences, keep it to ${STEPS_LIMITS.noticeSentences}`,
				);
			}

			problems.push(...longSentences(`${where} notice`, step.notice));
		}

		const fresh = terms(`${step.text} ${step.notice ?? ""}`).filter((t) => !seen.has(t));

		if (fresh.length > STEPS_LIMITS.newTerms) {
			problems.push(
				`${where}: introduces ${fresh.length} new terms (${fresh.join(", ")}), keep it to ${STEPS_LIMITS.newTerms}`,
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
			...(count > STEPS_LIMITS.takeawayWords
				? [`${where}: has ${count} words, keep it to ${STEPS_LIMITS.takeawayWords}`]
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
