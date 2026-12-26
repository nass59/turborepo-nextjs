import { basename } from "node:path";
import type { Experiment, Step, Trace } from "./index.ts";
import { resolveSteps } from "./steps.ts";
import { writingProblems } from "./steps-writing.ts";

// The rules of the Steps format only: this file goes with it (ADR 0019).

/** The Experiment that already uses `place`, compared case-insensitively. O(n) in Experiments. */
export function placeTakenBy(
	place: string,
	others: { slug: string; place: string }[],
): string | undefined {
	const key = place.trim().toLowerCase();

	return others.find((other) => other.place.trim().toLowerCase() === key)?.slug;
}

/** Every id more than one Step uses. O(n) in Steps. */
export function duplicateStepIds(steps: Pick<Step, "id">[]): string[] {
	const seen = new Set<string>();
	const repeated = new Set<string>();

	for (const { id } of steps) {
		(seen.has(id) ? repeated : seen).add(id);
	}

	return [...repeated];
}

/** Every rule only a Steps Experiment has: its Steps, its Analogy and its words. */
export function stepsProblems(
	dir: string,
	{ experiment, trace, code }: { experiment: Experiment; trace: Trace; code: string },
	others: { slug: string; place: string }[],
): string[] {
	const problems: string[] = [];

	try {
		resolveSteps(experiment.steps, trace, experiment.vocabulary, experiment.runStart);
	} catch (error) {
		problems.push(`Reference Trace: ${error instanceof Error ? error.message : String(error)}`);
	}

	for (const id of duplicateStepIds(experiment.steps)) {
		problems.push(`Steps: more than one Step has the id "${id}"`);
	}

	problems.push(...writingProblems(experiment));

	const takenBy = placeTakenBy(experiment.analogy.place, others);

	if (takenBy) {
		problems.push(
			`Analogy: "${experiment.analogy.place}" is the place of both ${basename(dir)} and ${takenBy}, pick another`,
		);
	}

	const lineCount = code.split("\n").length;

	experiment.steps.forEach((step, n) => {
		const outside = step.lines.filter((l) => l < 1 || l > lineCount);

		if (outside.length) {
			problems.push(`Step ${n + 1}: lines ${outside.join(", ")} are outside ${experiment.code}`);
		}
	});

	return problems;
}

/** Every link a Steps Experiment has besides its Sources. */
export const stepsLinks = ({ steps, takeaway }: Experiment): string[] =>
	[
		...steps.flatMap((step) => step.docs ?? []),
		...(takeaway ? [takeaway.useWhen.source, takeaway.notWhen.source] : []),
	].map((source) => source.url);
